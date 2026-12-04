// components/layouts/MarketplacePreviewModal.js
// Vista previa visual de un componente publicado. Un solo modal para todas las
// tarjetas: se le cambia el contenido con updateContent en vez de apilar uno
// por componente.
import {
    Container,
    Modal,
    Text,
    colors,
    getCurrentPath,
    subscribe
} from 'flet-box';
import { renderNodeWidget } from '../../database/widgetPreview.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let previewModal = null;
let openPath = '';

const build = (item) => {
    const tree = item?.tree;
    const preview = tree
        ? renderNodeWidget(tree)
        : Text({ text: 'Este componente no trae una vista previa guardada.', size: 14, color: colors.textSecondary });

    return Container({
        width: '100%',
        height: '100%',
        minHeight: '100dvh',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        boxSizing: 'border-box',
        overflow: 'auto',
        child: preview
    });
};

const getModal = () => {
    if (!previewModal) {
        previewModal = Modal({
            ariaLabel: 'Vista previa del componente',
            showCloseButton: false,
            content: build(null),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: '100vw',
            minWidth: 0,
            maxWidth: '100vw',
            maxHeight: '100dvh',
            borderRadius: 0,
            border: 'none',
            elevation: 0,
            padding: 0,
            backgroundColor: 'transparent',
            contentBgColor: 'transparent',
            onOpen: () => { openPath = getCurrentPath(); }
        });
        registerStudioModal('marketPreview', previewModal);

        subscribe(() => {
            if (!previewModal || !previewModal.isOpen) return;
            if (getCurrentPath() !== openPath) previewModal.close();
        });
    }
    return previewModal;
};

export const showComponentPreview = (item) => {
    const modal = getModal();
    modal.updateContent(build(item));
    openStudioModal('marketPreview');
    requestAnimationFrame(() => {
        const dialogs = [...document.querySelectorAll('[role="dialog"][aria-label="Vista previa del componente"]')];
        const dialog = /** @type {any} */ (dialogs.find(item => item.parentElement?.style.visibility === 'visible') || dialogs[dialogs.length - 1]);
        const overlay = /** @type {HTMLElement | null} */ (dialog?.parentElement);
        if (dialog) {
            if (dialog.__marketPreviewDismiss) {
                dialog.removeEventListener('click', dialog.__marketPreviewDismiss);
            }
            const contentSurface = dialog.firstElementChild?.firstElementChild;
            dialog.__marketPreviewDismiss = (event) => {
                if (event.target === dialog || event.target === dialog.firstElementChild || event.target === contentSurface) {
                    modal.close();
                }
            };
            dialog.addEventListener('click', dialog.__marketPreviewDismiss);
            Object.assign(dialog.style, {
                width: '100vw',
                minWidth: '0',
                maxWidth: '100vw',
                height: '100dvh',
                minHeight: '100dvh',
                maxHeight: '100dvh',
                borderRadius: '0',
                border: '0',
                boxShadow: 'none',
                backgroundColor: 'transparent'
            });
            const content = /** @type {HTMLElement | null} */ (dialog.firstElementChild);
            if (content) {
                content.style.backgroundColor = 'transparent';
                content.style.height = '100%';
                content.style.minHeight = '100%';
                content.style.padding = '0';
            }
        }
        if (overlay) {
            overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.34)';
            overlay.style.backdropFilter = 'blur(12px)';
            /** @type {any} */ (overlay.style).webkitBackdropFilter = 'blur(12px)';
        }
    });
    return modal;
};

export default showComponentPreview;
