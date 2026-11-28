// components/layouts/BottomNav.js
// La barra inferior ya no navega: tiene una sola entrada, «Screen», que abre
// un modal con los controles del lienzo (dispositivo, historial, zoom, grid,
// vista previa, contador y Limpiar). El modal se crea una sola vez para no
// apilar overlays cada vez que el Scaffold vuelve a renderizar la barra.
import { Column, Container, Icon, Modal, Text, colors } from 'flet-box';
import { screenControls } from '../studioParts.js';

let screenModal = null;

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
            borderRadius: 16
        });
    }
    return screenModal;
};

export const BottomNav = () => Container({
    width: '100%',
    height: 65,
    flexShrink: 0,
    backgroundColor: colors.surface,
    borderTop: `1px solid ${colors.border}`,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    onClick: () => getScreenModal().open(),
    child: Column({
        gap: 4,
        alignItems: 'center',
        justifyContent: 'center',
        children: [
            Icon({ name: 'dashboard', size: 24, color: colors.primary }),
            Text({ text: 'Screen', size: 12, color: colors.primary })
        ]
    })
});
