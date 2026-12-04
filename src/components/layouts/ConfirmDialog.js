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
    pending.set(dialogKey, onConfirm);
    let dialog = dialogs.get(dialogKey);
    if (!dialog) {
        dialog = AlertDialog({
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
        dialogs.set(dialogKey, dialog);
    }
    dialog.open();
};
