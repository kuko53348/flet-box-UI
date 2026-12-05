// database/projects/history.js
// ===========================================================================
// FASE 2 — Undo/Redo (historial) sobre snapshots JSON del canvas `builder.canvas`.
// No toca el store reactivo; expone undo/redo que devuelven el estado a aplicar
// con `setItems`. Honesto: historial en memoria de la sesión, no persistente.
// ===========================================================================

let undoStack = [];
let redoStack = [];

const clone = (value) => {
    try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};

export const canUndo = () => undoStack.length > 0;
export const canRedo = () => redoStack.length > 0;

/** Registra `current` antes de mutar; limpia redo. */
export const recordUndo = (current) => {
    undoStack.push(clone(current));
    // límite razonable
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    return current;
};

/** Devuelve { value } a aplicar; mueve `current` a redo. null si no hay undo. */
export const undo = (current) => {
    if (!undoStack.length) return null;
    redoStack.push(clone(current));
    return { value: undoStack.pop() };
};

/** Devuelve { value } a aplicar; mueve `current` a undo. null si no hay redo. */
export const redo = (current) => {
    if (!redoStack.length) return null;
    undoStack.push(clone(current));
    return { value: redoStack.pop() };
};

export const clearHistory = () => { undoStack = []; redoStack = []; };
