// components/layouts/ConfirmDialog.js
// Un solo AlertDialog por tipo de acción destructiva. El callback se guarda
// fuera del diálogo para que el texto y el botón se creen una vez y cada
// confirmación ejecute la acción vigente (la selección puede cambiar mientras
// el modal está abierto).
import { AlertDialog } from 'flet-box';

const dialogs = new Map();
const pending = new Map();

/** @typedef {'danger'|'normal'|'success'|'warning'} ConfirmVariant */

export const confirmAction = ({
    key,
    title,
    message,
    confirmText = 'Continuar',
    cancelText = 'Cancelar',
    variant = /** @type {ConfirmVariant} */ ('danger'),
    onConfirm
}) => {
    const dialogKey = String(key || 'default');
    // Los textos son parte de la identidad del diálogo cacheado: sin esto,
    // la segunda llamada con la misma clave (otro idioma tras cambiarlo en
    // Ajustes, u otro mensaje para la misma acción) mostraba el texto de la
    // primera, porque AlertDialog no tiene update de título/mensaje.
    const signature = [title, message, confirmText, cancelText, variant].join('\u0000');
    pending.set(dialogKey, onConfirm);
    let entry = dialogs.get(dialogKey);
    if (entry && entry.signature !== signature) {
        try {
            const oldModal = /** @type {any} */ (entry.dialog.modal);
            oldModal?.destroy?. ();
            entry.dialog.close?. ();
        } catch { /* el diálogo viejo ya no está */ }
        dialogs.delete (dialogKey);
        entry = null;
    }
    if (!entry) {
        const dialog = AlertDialog({
            title,
            message,
            confirmText,
            cancelText,
            variant,
            onConfirm: () => {
                const action = pending.get(dialogKey);
                pending.delete (dialogKey);
                action?. ();
            },
            onCancel: () => pending.delete (dialogKey)
        });
        entry = { signature, dialog };
        dialogs.set(dialogKey, entry);
    }
    entry.dialog.open();
};
