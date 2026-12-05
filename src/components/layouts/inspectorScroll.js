// components/layouts/inspectorScroll.js
// El shell se repinta entero en cada edicion: el lienzo tiene que mostrar el
// cambio y eso rehace el panel del inspector, asi que el contenedor de scroll
// es nuevo y vuelve a 0. Guardar la posicion (y el foco, con su cursor) antes
// de escribir y devolverla despues es lo que evita que el panel salte arriba a
// media edicion.

let savedTop = 0;
let savedFocus = null;

// El scroller es el ancestro del inspector que de verdad desborda: el panel
// cambia entre SidePanel (escritorio) y Drawer (movil), asi que buscarlo por
// comportamiento y no por clase sobrevive a los dos.
const findScroller = () => {
    const root = document.getElementById('inspector-root');
    let element = root ? root.parentElement : null;
    while (element && element !== document.body) {
        const overflow = getComputedStyle(element).overflowY;
        if ((overflow === 'auto' || overflow === 'scroll') && element.scrollHeight > element.clientHeight) {
            return element;
        }
        element = element.parentElement;
    }
    return null;
};

export const rememberInspector = () => {
    const scroller = findScroller();
    savedTop = scroller ? scroller.scrollTop : 0;
    const active = document.activeElement;
    const isField = active instanceof HTMLInputElement && scroller && scroller.contains(active);
    savedFocus = isField
        ? {
            // The id is the only unique identity: two JSON fields can share the
            // same aria-label ("[]") and the key alone focused the first one,
            // which is the input above the one being edited.
            id : active.id || '',
            key: active.getAttribute('aria-label') || active.getAttribute('placeholder') || '',
            start: active.selectionStart,
            end: active.selectionEnd
        }
        : null;
};

const apply = () => {
    const scroller = findScroller();
    if (!scroller) return false;
    if (savedTop && scroller.scrollTop !== savedTop) scroller.scrollTop = savedTop;
    if (!savedFocus) return true;
    /** @type {HTMLInputElement|null} */
    const byId = savedFocus.id
        ? /** @type {HTMLInputElement|null} */ (scroller.querySelector(`#${CSS.escape(savedFocus.id)}`))
        : null;
    const byKey = [...scroller.querySelectorAll('input')].filter((input) =>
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
