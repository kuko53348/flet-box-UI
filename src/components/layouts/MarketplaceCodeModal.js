// components/layouts/MarketplaceCodeModal.js
// Un solo CodeViewer para todo el marketplace: cambia de contenido según el
// componente que se abra en vez de apilar un modal por tarjeta.
import { CodeViewer, Modal, colors, getCurrentPath, subscribe } from 'flet-box';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let codeModal = null;
let openPath = '';

const build = (item) => CodeViewer({
    code: String(item?.code || '// Sin código generado\n'),
    title: `${item?.name || 'Componente'}.js`,
    showHeader: true,
    showLineNumbers: true,
    fontSize: 12,
    maxHeight: 520,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12
});

const getModal = () => {
    if (!codeModal) {
        codeModal = Modal({
            title: 'Código del componente',
            content: build(null),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 720,
            borderRadius: 16,
            onOpen: () => { openPath = getCurrentPath(); }
        });
        registerStudioModal('marketCode', codeModal);

        subscribe(() => {
            if (!codeModal || !codeModal.isOpen) return;
            if (getCurrentPath() !== openPath) codeModal.close();
        });
    }
    return codeModal;
};

export const showComponentCode = (item) => {
    const modal = getModal();
    modal.updateContent(build(item));
    openStudioModal('marketCode');
    return modal;
};

export default showComponentCode;
