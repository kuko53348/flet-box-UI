// components/layouts/AppBarComponent.js
// Barra superior 100% configurable: lee props y children del nodo de la pantalla.
// Si no hay nodo, usa valores por defecto neutros.
import { AppBar, Button, Icon, Tooltip, colors, goTo, openDrawer, toggleTheme, getTheme } from 'flet-box';
import { getCodeModal } from './CodeModal.js';
import { getScreenManagerModal } from './ScreenManagerModal.js';
import { openStudioModal } from './studioModals.js';
import { activeScreenChrome } from '../../database/projects/index.js';

export const AppBarComponent = ({ title = 'App', isMobile = false, useScreenChrome = true, onMenu = () => {}, onEdit = () => {} }) => {
    const isDark = getTheme() === 'dark';
    // El header del Studio es una instancia propia: no debe leer ni reflejar el
    // AppBar editable del lienzo. Solo el lienzo usa el chrome de la pantalla.
    const chrome = useScreenChrome ? activeScreenChrome() : null;
    const appBarNode = chrome?.appBar;

    // Props por defecto que se pueden sobrescribir
    const props = appBarNode?.props || {};
    const children = appBarNode?.children || [];

    // Determinar qué mostrar en leading (izquierda)
    const leadingChild = children.find(c => c.type === 'AppBarLeading' || c.props?.slot === 'leading');
    const leading = leadingChild
        ? leadingChild.props?.icon
            ? Button({
                icon : leadingChild.props.icon,
                size : 'medium',
                variant: leadingChild.props.variant || 'text',
                width: 40,
                height: 40,
                padding: 0,
                color: leadingChild.props.color || colors.text,
                'aria-label': leadingChild.props['aria-label'] || 'Acción principal',
                onPress: leadingChild.props.onPress || onMenu
            })
            : null
        : (isMobile ? Button({
            icon : 'menu',
            size: 'medium',
            variant: 'text',
            width: 40,
            height: 40,
            padding: 0,
            color: colors.text,
            'aria-label': 'Abrir menú',
            onPress: onMenu
        }) : Icon({
            name: 'widgets',
            size: 24,
            color: colors.primary,
            'aria-label': 'flet-box'
        }));

    // Determinar título
    const titleChild = children.find(c => c.type === 'AppBarTitle' || c.props?.slot === 'title');
    const displayTitle = titleChild?.props?.text || props.title || title;

    // Acciones (derecha) - vienen de children con slot='action' o de props.actions
    const actionChildren = children.filter(c => c.type === 'AppBarAction' || c.props?.slot === 'action');
    const actions = actionChildren.length > 0
        ? actionChildren.map(child => {
            const p = child.props;
            if (p.icon) {
                return Tooltip({
                    text : p.tooltip || '',
                    position: 'bottom',
                    child: Icon({
                        name: p.icon,
                        size: 24,
                        height: 40,
                        color: p.color || colors.text,
                        'aria-label': p['aria-label'] || p.tooltip || 'Acción',
                        onclick: p.onPress || (() => {})
                    })
                });
            }
            if (p.text) {
                return Button({
                    text: p.text,
                    variant: p.variant || 'text',
                    color: p.color || colors.text,
                    onPress: p.onPress || (() => {})
                });
            }
            return null;
        }).filter(Boolean)
        : (props.actions || []).map(action => Tooltip({
            text: action.tooltip || '',
            position: 'bottom',
            child: Icon({
                name: action.icon,
                size: 24,
                height: 40,
                color: action.color || colors.text,
                'aria-label': action['aria-label'] || action.tooltip || 'Acción',
                onclick: action.onPress || (() => {})
            })
        }));

    // Acciones por defecto del builder (solo en modo edición, no en preview)
    const builderActions = !isMobile ? [
        Tooltip({
            text : 'Marketplace',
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
                onclick: () => { getCodeModal(); openStudioModal('code'); }
            })
        }),
        Tooltip({
            text: 'Screen Manager',
            position: 'bottom',
            child: Icon({
                name: 'library_add',
                size: 24,
                height: 40,
                color: colors.text,
                'aria-label': 'Screen Manager',
                onclick: () => { getScreenManagerModal(); openStudioModal('screens'); }
            })
        }),
        Tooltip({
            text: 'Acerca de FletBox',
            position: 'bottom',
            child: Icon({
                name: 'info',
                size: 24,
                height: 40,
                color: colors.text,
                'aria-label': 'Acerca de FletBox',
                onclick: () => goTo('/about')
            })
        }),
        Tooltip({
            text: 'Configuración',
            position: 'bottom',
            child: Icon({
                name: 'settings',
                size: 24,
                height: 40,
                color: colors.text,
                'aria-label': 'Configuración',
                onclick: () => goTo('/settings')
            })
        }),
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
        })
    ]: [];

    const allActions = [...actions, ...builderActions];

    return AppBar({
        title: displayTitle,
        backgroundColor: props.backgroundColor || props.bgColor || colors.surface,
        titleColor: props.titleColor || props.color || colors.text,
        iconColor: props.iconColor || colors.text,
        centerTitle: props.centerTitle === true,
        showBackButton: props.showBackButton === true,
        leading,
        actions: allActions,
        onBackPress: props.onBackPress || (() => {}),
        elevation: props.elevation ?? 1
    });
};
