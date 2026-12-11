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
const savedScrollers = new Map();
const lastHeights = new Map();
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
    focusDone = false;
    // A mitad de una restauración, un remember nuevo NO borra el objetivo:
    // el repintado desconecta los paneles por unos frames y capturaría
    // vacío (sin scroller), perdiendo la posición que se está restaurando.
    // Se conservan los objetivos previos de las raíces no encontradas y el
    // mayor entre el guardado y el actual cuando el scroller sí aparece.
    const previousTops = new Map(savedTops);
    const previousFocus = savedFocus;
    savedTops.clear();
    savedScrollers.clear();
    lastHeights.clear();
    for (const rootId of ROOT_IDS) {
        const scroller = findScroller(rootOf(rootId));
        if (scroller) {
            const previous = previousTops.get(rootId);
            savedTops.set(rootId, restoring && previous !== undefined ? Math.max(previous, scroller.scrollTop) : scroller.scrollTop);
            savedScrollers.set(rootId, scroller);
        } else if (restoring && previousTops.has(rootId)) {
            savedTops.set(rootId, previousTops.get(rootId));
        }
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
    if (!savedFocus && restoring) savedFocus = previousFocus;
};

let focusDone = false;
let restoring = false;

const apply = ( /** @type {boolean} */force = false) => {
    // Devuelve true solo cuando cada superficie guardada quedó en su sitio
    // (o no hay scroller que restaurar). OJO: tras un repintado multi-frame,
    // la altura final del contenido tarda unos frames en llegar; fijar el
    // scroll antes clampa contra el máximo de ese instante (a menudo 0) y
    // se queda ahí — de ahí los reintentos de restoreInspector.
    let settled = true;
    for (const [rootId, top] of savedTops) {
        const root = rootOf(rootId);
        const scroller = findScroller(root);
        if (!scroller) {
            if (root) settled = false;
            continue;
        }
        // Sin force, solo se restaura cuando el scroller es OTRO (el repintado
        // lo recreó): si es el mismo elemento, el observer no debe pelear con
        // lo que el usuario haga en los siguientes milisegundos.
        if (!force && savedScrollers.get(rootId) === scroller) continue;
        const wanted = Math.min(top, Math.max(0, scroller.scrollHeight - scroller.clientHeight));
        if (scroller.scrollTop !== wanted) scroller.scrollTop = wanted;
        if (Math.abs(scroller.scrollTop - wanted) > 2) settled = false;
        // La altura aún puede estar creciendo entre frames: no dar por
        // asentado hasta ver la misma altura dos veces seguidas.
        if (top > 0) {
            if (lastHeights.get(rootId) !== scroller.scrollHeight) settled = false;
            lastHeights.set(rootId, scroller.scrollHeight);
        }
    }
    if (!savedFocus || focusDone) return settled;
    const focusScroller = findScroller(rootOf(savedFocus.rootId));
    if (!focusScroller) return settled;
    if (!force && savedScrollers.get(savedFocus.rootId) === focusScroller) return settled;
    /** @type {HTMLInputElement|null} */
    const byId = savedFocus.id
        ? /** @type {HTMLInputElement|null} */ (focusScroller.querySelector(`#${CSS.escape(savedFocus.id)}`))
        : null;
    const byKey = [...focusScroller.querySelectorAll('input, textarea')].filter((input) =>
        (input.getAttribute('aria-label') || input.getAttribute('placeholder') || '') === savedFocus.key);
    // An ambiguous key is worse than no restore: it moves the caret to a
    // different field. Only a unique match is trusted.
    const target = byId || (byKey.length === 1 ? byKey[0] : null);
    if (!target) return settled;
    focusDone = true;
    target.focus({ preventScroll: true });
    if (savedFocus.start !== null && savedFocus.start !== undefined) {
        try {
            target.setSelectionRange(savedFocus.start, savedFocus.end);
        } catch {
            // Los inputs sin seleccion de texto no aceptan rango.
        }
    }
    return settled;
};

// Cada restore lleva una generación: teclear dispara un remember/restore por
// tecla y los bucles de frames anteriores seguían aplicando objetivos viejos
// (y su timeout apagaba `restoring` a mitad del restore vigente). Solo la
// generación actual manda; las anteriores se retiran en silencio.
let restoreGeneration = 0;

export const restoreInspector = () => {
    const generation = ++restoreGeneration;
    restoring = true;
    // El repintado llega en un timeout y tarda varios frames en tener su
    // altura final: si restauramos en el primero, el scroll se clampa contra
    // el máximo de ese instante (a menudo 0) y el panel salta arriba con
    // tembleque. Se reintenta por frame hasta quedar en su sitio (o agotar
    // ~600ms), y un MutationObserver aplica en microtarea tras cada cambio
    // del DOM — antes del paint — para que el salto ni siquiera se vea.
    apply();
    let observer = null;
    if (typeof MutationObserver !== 'undefined' && document.body) {
        observer = new MutationObserver(() => {
            if (generation === restoreGeneration) apply();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }
    const deadline = Date.now() + 700;
    const attempt = () => {
        if (generation !== restoreGeneration) return;
        const settled = apply(true);
        if (settled || Date.now() > deadline) {
            restoring = false;
            observer?.disconnect();
            return;
        }
        requestAnimationFrame(attempt);
    };
    requestAnimationFrame(attempt);
    setTimeout(() => {
        if (generation !== restoreGeneration) return;
        observer?.disconnect();
        restoring = false;
    }, 750);
};
