// components/layouts/CodeModal.js
// Muestra el módulo JS del screen activo con CodeViewer. El contenido se
// reconstruye cuando cambia el lienzo; se cierra al salir de la ruta.
import { CodeViewer, Modal, colors, getCurrentPath, subscribe } from 'flet-box';
import { getActiveProject, getActiveScreen, getScreenCode } from '../../database/projects/index.js';
import { registerStudioModal } from './studioModals.js';

let codeModal = null;
let openPath = '';

const build = () => CodeViewer({
    code: getScreenCode(),
    title: `${getActiveProject().name} / ${getActiveScreen()?.name || 'Screen'}.js`,
    showHeader: true,
    showLineNumbers: true,
    fontSize: 12,
    maxHeight: 520,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12
});

export const getCodeModal = () => {
    if (!codeModal) {
        codeModal = Modal({
            title: 'Código del screen',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 720,
            borderRadius: 16,
            onOpen: () => { openPath = getCurrentPath(); }
        });
        registerStudioModal('code', codeModal);

        subscribe(() => {
            if (!codeModal || !codeModal.isOpen) return;
            if (getCurrentPath() !== openPath) {
                codeModal.close();
                return;
            }
            codeModal.updateContent(build());
        });
    }
    return codeModal;
};

export default getCodeModal;
