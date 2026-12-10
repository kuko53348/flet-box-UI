// components/layouts/inspectorScroll.js
// El shell se repinta entero en cada edicion: el lienzo tiene que mostrar el
// cambio y eso rehace los paneles, asi que sus contenedores de scroll son
// nuevos y vuelven a 0. Guardar la posicion (y el foco, con su cursor) antes
// de escribir y devolverla despues es lo que evita que el panel salte arriba
// a media edicion — en el inspector derecho, en el drawer izquierdo y en las
// pantallas con inputs propios (Datasets, Eventos).
//
// Cada superficie se identifica por el id de su raiz; el scroller es el
// ancestro (o la propia raiz) que de verdad desborda: el panel cambia entre
// SidePanel (escritorio) y Drawer (movil), asi que buscarlo por comportamiento
// y no por clase sobrevive a los dos.

const ROOT_IDS = ['inspector-root', 'studio-left-root', 'dataset-screen-root', 'events-screen-root'];

const savedTops = new Map();
let savedFocus = null;

const findScroller = (root) => {
    let element = root || null;
    while (element && element !== document.body) {
        const overflow = getComputedStyle(element).overflowY;
        if ((overflow === 'auto' || overflow === 'scroll') && element.scrollHeight > element.clientHeight) {
            return element;
        }
        element = element.parentElement;
    }
    // El scroller puede vivir DENTRO de la raíz (el host del catálogo en el
    // panel izquierdo): el descendiente con más contenido que desborda manda.
    if (root) {
        const candidates = [...root.querySelectorAll('*')].filter((node) => {
            const overflow = getComputedStyle(node).overflowY;
            return (overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight + 4;
        });
        candidates.sort((a, b) => b.scrollHeight - a.scrollHeight);
        return candidates[0] || null;
    }
    return null;
};

const rootOf = ( /** @type {string} */rootId) => document.getElementById(rootId);

export const rememberInspector = () => {
    savedTops.clear();
    for (const rootId of ROOT_IDS) {
        const scroller = findScroller(rootOf(rootId));
        if (scroller) savedTops.set(rootId, scroller.scrollTop);
    }
    const active = document.activeElement;
    savedFocus = null;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
        for (const rootId of ROOT_IDS) {
            const scroller = findScroller(rootOf(rootId));
            if (scroller && scroller.contains(active)) {
                savedFocus = {
                    rootId,
                    // The id is the only unique identity: two JSON fields can share the
                    // same aria-label ("[]") and the key alone focused the first one,
                    // which is the input above the one being edited.
                    id: active.id || '',
                    key: active.getAttribute('aria-label') || active.getAttribute('placeholder') || '',
                    start: active.selectionStart,
                    end: active.selectionEnd
                };
                break;
            }
        }
    }
};

const apply = () => {
    let restoredAny = false;
    for (const [rootId, top] of savedTops) {
        const scroller = findScroller(rootOf(rootId));
        if (!scroller) continue;
        restoredAny = true;
        if (top && scroller.scrollTop !== top) scroller.scrollTop = top;
    }
    if (!savedFocus) return restoredAny;
    const scroller = findScroller(rootOf(savedFocus.rootId));
    if (!scroller) return restoredAny;
    /** @type {HTMLInputElement|null} */
    const byId = savedFocus.id
        ? /** @type {HTMLInputElement|null} */ (scroller.querySelector(`#${CSS.escape(savedFocus.id)}`))
        : null;
    const byKey = [...scroller.querySelectorAll('input, textarea')].filter((input) =>
        (input.getAttribute('aria-label') || input.getAttribute('placeholder') || '') === savedFocus.key);
    // An ambiguous key is worse than no restore: it moves the caret to a
    // different field. Only a unique match is trusted.
    const target = byId || (byKey.length === 1 ? byKey[0] : null);
    if (!target) return true;
    target.focus({ preventScroll: true });
    if (savedFocus.start !== null && savedFocus.start !== undefined) {
        try {
            target.setSelectionRange(savedFocus.start, savedFocus.end);
        } catch {
            // Los inputs sin seleccion de texto no aceptan rango.
        }
    }
    return true;
};

export const restoreInspector = () => {
    // El render del app va en un timeout de 0, asi que el nodo nuevo ya existe
    // en el primer frame. Se repite una vez por si ese frame llego antes que el
    // render: sin la segunda pasada el panel se quedaba arriba en equipos lentos.
    requestAnimationFrame(() => {
        if (!apply()) requestAnimationFrame(apply);
    });
};
