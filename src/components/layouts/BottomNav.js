// components/layouts/BottomNav.js
// BottomNavigation con dos acciones: «Screen» abre los controles del lienzo y
// «Screens» abre el modal del administrador. Ninguna de las dos navega: ambas
// usan `route: null`, una pestaña de acción pura del framework.
import { BottomNavigation, colors, goTo } from 'flet-box';
import { getScreenManagerModal } from './ScreenManagerModal.js';
import { openStudioModal } from './studioModals.js';

export const BottomNav = () => BottomNavigation({
    backgroundColor: colors.surface,
    selectedColor: colors.primary,
    unselectedColor: colors.textSecondary,
    height: 65,
    elevation: 0,
    shadow: false,
    items: [
        {
            icon: 'phone_iphone',
            label: 'Lienzo',
            route: null,
            onPress: () => goTo('/home')
        },
        {
            icon: 'library_add',
            label: 'Screens',
            route: null,
            onPress: () => {
                getScreenManagerModal();
                openStudioModal('screens');
            }
        },
        {
            icon: 'settings',
            label: 'Ajustes',
            route: null,
            onPress: () => goTo('/settings')
        }
    ]
});
