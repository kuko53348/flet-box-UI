// components/layouts/BottomNav.js
// BottomNavigation con dos acciones: «Screen» abre los controles del lienzo y
// «Screens» abre el modal del administrador. Ninguna de las dos navega: ambas
// usan `route: null`, una pestaña de acción pura del framework.
import { BottomNavigation, Modal, colors, getCurrentPath, subscribe } from 'flet-box';
import { screenControls } from '../studioParts.js';
import { getScreenManagerModal } from './ScreenManagerModal.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let screenModal = null;
let openPath = '';

const getScreenModal = () => {
    if (!screenModal) {
        const build = () => screenControls({
            onChange: () => {
                if (screenModal && screenModal.isOpen) screenModal.updateContent(build());
            }
        });
        screenModal = Modal({
            title: 'Tipos de pantalla',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 420,
            borderRadius: 16,
            onOpen: () => { openPath = getCurrentPath(); }
        });
        registerStudioModal('screen', screenModal);

        // Un cambio de ruta es «salir»: el overlay no se desmonta solo. Un
        // notify cualquiera (por ejemplo, al crear un proyecto) no debe cerrarlo.
        subscribe(() => {
            if (screenModal && screenModal.isOpen && getCurrentPath() !== openPath) {
                screenModal.close();
            }
        });
    }
    return screenModal;
};

export const BottomNav = () => BottomNavigation({
    backgroundColor: colors.surface,
    selectedColor: colors.primary,
    unselectedColor: colors.textSecondary,
    height: 65,
    elevation: 0,
    shadow: false,
    items: [
        {
            icon: 'menu',
            label: 'Screen',
            route: null,
            onPress: () => {
                getScreenModal();
                openStudioModal('screen');
            }
        },
        {
            icon: 'library_add',
            label: 'Screens',
            route: null,
            onPress: () => {
                getScreenManagerModal();
                openStudioModal('screens');
            }
        }
    ]
});
