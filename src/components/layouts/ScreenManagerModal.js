// components/layouts/ScreenManagerModal.js
// Modal único del administrador de proyectos/screens. Se crea una sola vez:
// recrearlo en cada render apilaría overlays y perdería el campo de nombre.
import { Modal, getCurrentPath, subscribe } from 'flet-box';
import { screenManagerBody } from '../../screens/ScreenManagerScreen.js';
import { registerStudioModal } from './studioModals.js';

let managerModal = null;
let openPath = '';

export const getScreenManagerModal = () => {
    if (!managerModal) {
        const build = () => screenManagerBody({
            onChange: () => {
                if (managerModal && managerModal.isOpen) managerModal.updateContent(build());
            },
            onOpened: () => {
                if (managerModal && managerModal.isOpen) managerModal.close();
            }
        });
        managerModal = Modal({
            title: 'Screen Manager',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 520,
            borderRadius: 16,
            onOpen: () => { openPath = getCurrentPath(); }
        });
        registerStudioModal('screens', managerModal);

        // Salir de la pantalla actual también cierra el modal: como el overlay
        // vive en document.body, un cambio de ruta no lo desmonta por sí solo.
        // Scaffold reinicia el router en cada rerender, así que comparamos la
        // ruta: un notify sin cambio de ruta no debe cerrar el modal.
        subscribe(() => {
            if (managerModal && managerModal.isOpen && getCurrentPath() !== openPath) {
                managerModal.close();
            }
        });
    }
    return managerModal;
};

export default getScreenManagerModal;
