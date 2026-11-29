// components/layouts/MarketplacePreviewModal.js
// Vista previa visual de un componente publicado. Un solo modal para todas las
// tarjetas: se le cambia el contenido con updateContent en vez de apilar uno
// por componente.
import {
    Column,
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

    return Column({
        gap: 12,
        children: [
            Text({
                text: `${item?.name || 'Componente'} · @${item?.author || 'Anónimo'}`,
                size: 14,
                color: colors.textSecondary
            }),
            Container({
                backgroundColor: colors.background,
                border: `1px solid ${colors.border}`,
                borderRadius: 12,
                padding: 24,
                minHeight: 220,
                maxHeight: 420,
                overflow: 'auto',
                child: preview
            })
        ]
    });
};

const getModal = () => {
    if (!previewModal) {
        previewModal = Modal({
            title: 'Vista previa del componente',
            content: build(null),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 560,
            maxHeight: '80vh',
            borderRadius: 16,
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
    return modal;
};

export default showComponentPreview;
