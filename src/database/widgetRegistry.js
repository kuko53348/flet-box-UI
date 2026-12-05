// database/widgetRegistry.js
// ===========================================================================
// FASE 1 — Single Source of Truth.
// Un único acceso al registry declarativo de widgets + JSON canonical.
//
// `WIDGET_PROPS` es GENERADO (scripts/generate-widget-props.mjs desde
// .fletbox/api/api.json); aquí NO se edita, se re-exporta. El motor flet-box
// renderiza; el inspector lee `WIDGET_PROPS`; el serializador exporta. Este
// módulo es el frontal único para no reinventar lookups/aliases/defaults.
// ===========================================================================
import { WIDGET_PROPS } from './widgetProps.js';
import { resolveWidgetName } from './widgetPreview.js';

/** Registry declarativo completo. */
export const WidgetRegistry = WIDGET_PROPS;

/** Tipos con schema declarado (no significa cobertura transpilable, ver serialize.js). */
export const listWidgetTypes = () => Object.keys(WIDGET_PROPS).sort();

/** Resuelve alias de nombre de widget -> tipo canónico. */
export const canonicalType = (name) => resolveWidgetName(String(name || 'Container'));

/** Schema (array de prop descriptors) del widget canónico. */
export const getWidgetSchema = (name) => WIDGET_PROPS[canonicalType(name)] || [];

/** Busca un descriptor de prop por nombre o alias. */
export const getPropDescriptor = (name, propName) => {
    const schema = getWidgetSchema(name);
    return schema.find((p) => p.name === propName || (p.aliases || []).includes(propName)) || null;
};

/** Valor por defecto del widget (solo props con `value` declarado). */
export const defaultPropsFor = (name) => {
    const out = {};
    for (const p of getWidgetSchema(name)) {
        if (p.value !== undefined) out[p.name] = p.value;
    }
    return out;
};

/** Lee una prop respetando aliases + valor por defecto del descriptor. */
export const readRegisteredProp = (name, props = {}, propName, fallback = undefined) => {
    const descriptor = getPropDescriptor(name, propName);
    const names = descriptor ? [descriptor.name, ...(descriptor.aliases || [])] : [propName];
    for (const key of names) {
        if (props && props[key] !== undefined && props[key] !== null) return props[key];
    }
    if (descriptor && descriptor.value !== undefined) return descriptor.value;
    return fallback;
};

// ---------------------------------------------------------------------------
// JSON canonical de un proyecto/pantalla.
// Nodo canónico: { id, type, props, children }. `props` SOLO lo modificado
// (se omiten `child`,`children`, claves `_*`, funciones, no serializables);
// `children` recursivo. Estado/eventos canónicos = `_action`,`_navigationTarget`
// (navegación) + `events` opcional. NO añade un segundo engine.
// ---------------------------------------------------------------------------

const isSerializable = (value) => {
    if (value === undefined || typeof value === 'function') return false;
    try { return JSON.stringify(value) !== undefined; } catch { return false; }
};

const cleanProps = (props = {}) => {
    const out = {};
    for (const [key, value] of Object.entries(props)) {
        if (key === 'child' || key === 'children' || key.startsWith('_')) continue;
        if (!isSerializable(value)) continue;
        // Omitir defaults: solo props que difieren del valor por defecto.
        out[key] = value;
    }
    return out;
};

/** Normaliza un nodo a JSON canonical. */
export const canonicalizeNode = (node) => {
    if (!node || typeof node !== 'object') return null;
    const type = canonicalType(node.type || node.name || 'Container');
    const props = cleanProps(node.props || {});
    const children = (Array.isArray(node.children) ? node.children : [])
        .map(canonicalizeNode)
        .filter(Boolean);
    const canonical = {
        id: String(node.id || ''),
        type,
        props,
        children
    };
    // Navegación/acción canónica (flet-box-UI).
    const action = node.props?._action ?? node._action;
    const target = node.props?._navigationTarget ?? node._navigationTarget;
    if (action !== undefined && isSerializable(action)) canonical.action = action;
    if (target !== undefined && isSerializable(target)) canonical.navigationTarget = target;
    return canonical;
};

/** Árbol de pantalla canónico. */
export const canonicalizeScreen = (screen) => {
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    return {
        id: String(screen?.id || ''),
        name: String(screen?.name || 'Screen'),
        canvas: canvas.map(canonicalizeNode).filter(Boolean)
    };
};

/** Serializa JSON canonical estable. */
export const screenToCanonicalJSON = (screen, pretty = 2) =>
    JSON.stringify(canonicalizeScreen(screen), null, pretty);

/** Diff honesto: props modificadas vs defaults del widget. */
export const diffPropsFromDefaults = (name, props = {}) => {
    const defaults = defaultPropsFor(name);
    const out = {};
    for (const [key, value] of Object.entries(cleanProps(props))) {
        if (JSON.stringify(defaults[key]) !== JSON.stringify(value)) out[key] = value;
    }
    return out;
};
