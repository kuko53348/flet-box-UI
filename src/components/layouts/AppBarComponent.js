// components/layouts/AppBarComponent.js
import { AppBar, Icon, Tooltip, colors, goTo, openDrawer, toggleTheme, getTheme } from 'flet-box';
import { getCodeModal } from './CodeModal.js';
import { getScreenManagerModal } from './ScreenManagerModal.js';
import { openStudioModal } from './studioModals.js';

// The bar is neutral — the surface token, not the brand — because a coloured strip
// on every screen competes with the one action the screen is asking for. One
// elevation step is enough to keep it off the page.
//
// It reads the theme instead of subscribing to it: setTheme() re-renders the app,
// so a component that subscribed would add a listener on every render and never
// remove it.
export const AppBarComponent = ({ title, isMobile = false, showBack = false, onBack = () => {}, onMenu = () => openDrawer(), onEdit = () => {} }) => {
    const isDark = getTheme() === 'dark';

    return AppBar({
        title: title,
        backgroundColor: colors.surface,
        titleColor: colors.text,
        iconColor: colors.text,
        centerTitle: false,
        showBackButton: showBack,
        leading: isMobile ? Tooltip({
            text : 'Open the menu',
            position: 'bottom',
            child: Icon({
                name: 'grid_view',
                size: 24,
                height: 40,
                color: colors.text,
                'aria-label': 'Open the menu',
                onclick: () => onMenu()
            })
        }): null,
        // An icon-only control still needs a name, and a Tooltip is a description
        // (aria-describedby), not a name: the aria-label is what a screen reader says.
        // The edit icon is a phone affordance: it opens the right drawer. On a wide
        // screen that drawer is a persistent panel, so the icon has nothing to do.
        actions: [
            Tooltip({
                text: 'Marketplace',
                position: 'bottom',
                child: Icon({
                    name: 'storefront',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': 'Marketplace',
                    onclick: () => goTo('/marketplace')
                })
            }),
            Tooltip({
                text: 'Ver código',
                position: 'bottom',
                child: Icon({
                    name: 'code',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': 'Ver código',
                    onclick: () => {
                        getCodeModal();
                        openStudioModal('code');
                    }
                })
            }),
            !isMobile ? Tooltip({
                text : 'Screen Manager',
                position: 'bottom',
                child: Icon({
                    name: 'library_add',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': 'Screen Manager',
                    onclick: () => {
                        getScreenManagerModal();
                        openStudioModal('screens');
                    }
                })
            }): null,
            !isMobile ? Tooltip({
                text : 'Configuración',
                position: 'bottom',
                child: Icon({
                    name: 'settings',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': 'Configuración',
                    onclick: () => goTo('/settings')
                })
            }): null,
            Tooltip({
                text: isDark ? 'Switch to light' : 'Switch to dark',
                position: 'bottom',
                child: Icon({
                    name: isDark ? 'light_mode' : 'dark_mode',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': isDark ? 'Switch to light' : 'Switch to dark',
                    onclick: () => toggleTheme()
                })
            }),
            isMobile ? Tooltip({
                text : 'Edit',
                position: 'bottom',
                child: Icon({
                    name: 'edit',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': 'Edit',
                    onclick: () => onEdit()
                })
            }): null
        ].filter(Boolean),
        onBackPress: onBack,
        elevation: 1
    });
};
