// components/layouts/NavigationEditor.js
// Editor dedicado a la navegación del screen activo: AppBar, NavBar,
// Drawer y FAB. Permite activar cada pieza y personalizar icono, color
// y acción sin salir del drawer derecho.
import {
    Accordion, Button, Card, Column, Container, Dropdown, Icon, Input, Row, Switch, Text,
    colors, useState
} from 'flet-box';
import {
    activeScreenChrome,
    getScreens,
    setActiveChromeVisibility,
    setActiveChromeWidget
} from '../../database/projects/index.js';
import { ColorEditor } from '../editors/ColorEditor.js';

const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const SECTION_META = [
    { key: 'appBar', label: 'AppBar', icon: 'web_asset', desc: 'Barra superior de la pantalla' },
    { key: 'bottomNav', label: 'NavBar', icon: 'bottom_navigation', desc: 'Navegación inferior' },
    { key: 'drawer', label: 'Drawer', icon: 'menu_open', desc: 'Menú lateral deslizable' },
    { key: 'fab', label: 'FAB', icon: 'add_circle', desc: 'Botón de acción flotante' }
];

const DEFAULT_ACTIONS = [
    { value: 'none', label: 'Sin acción' },
    { value: 'back', label: 'Volver atrás' },
    { value: 'openDrawer', label: 'Abrir drawer' },
    { value: 'closeDrawer', label: 'Cerrar drawer' },
    { value: 'snackbar', label: 'Mostrar mensaje' }
];

const screenActionOptions = () => {
    const screens = getScreens();
    return [
        ...DEFAULT_ACTIONS,
        ...screens.map((screen) => ({
            value: `screen:${screen.id}`,
            label: `Ir a ${screen.name}`
        }))
    ];
};

const actionValueFromProps = (props = {}) => {
    const action = props._action;
    if (action?.type === 'navigate' && action?.config?.screenId) return `screen:${action.config.screenId}`;
    if (action?.type) return action.type;
    const target = String(props._navigationTarget || '');
    if (target) return `screen:${target}`;
    if (props.onPress === 'back' || props.action === 'back') return 'back';
    return 'none';
};

const applyActionToProps = (props = {}, value) => {
    const next = { ...props };
    delete next._action;
    delete next._navigationTarget;
    if (!value || value === 'none') return next;
    if (value.startsWith('screen:')) {
        const screenId = value.slice('screen:'.length);
        next._action = { type: 'navigate', config: { screenId, transition: 'slide' } };
        next._navigationTarget = screenId;
        return next;
    }
    if (value === 'snackbar') {
        next._action = { type: 'snackbar', config: { message: 'Acción realizada', type: 'success', duration: 3000 } };
        return next;
    }
    next._action = { type: value, config: value === 'openDrawer' ? { side: 'left' } : {} };
    return next;
};

const ensureAppBar = (current) => current?.type === 'AppBar' ? current : ({
    id: newId('widget'),
    name: 'AppBar',
    type: 'AppBar',
    icon: 'web_asset',
    family: 'Navegación',
    props: { title: 'flet-box', icon: 'widgets', bgColor: colors.primary, color: colors.onPrimary },
    children: []
});

const ensureBottomNav = (current) => current?.type === 'BottomNavigation' ? current : ({
    id: newId('widget'),
    name: 'BottomNavigation',
    type: 'BottomNavigation',
    icon: 'bottom_navigation',
    family: 'Navegación',
    props: {
        items: [
            { icon: 'home', label: 'Inicio' },
            { icon: 'search', label: 'Buscar' },
            { icon: 'person', label: 'Perfil' }
        ],
        selectedColor: colors.primary
    },
    children: []
});

const ensureFab = (current) => current?.type === 'FloatingActionButton' ? current : ({
    id: newId('widget'),
    name: 'FloatingActionButton',
    type: 'FloatingActionButton',
    icon: 'add_circle',
    family: 'Navegación',
    props: { icon: 'add', label: 'Acción', bgColor: colors.primary, color: colors.onPrimary },
    children: []
});

const ensureDrawer = (current) => {
    if (current && typeof current === 'object' && !Array.isArray(current)) {
        return {
            position: current.position || 'left',
            width: current.width ?? 280,
            blur: current.blur ?? true,
            blurIntensity: current.blurIntensity ?? 4,
            items: Array.isArray(current.items) ? current.items : []
        };
    }
    return {
        position: 'left',
        width: 280,
        blur: true,
        blurIntensity: 4,
        items: [
            { icon: 'home', label: 'Inicio', route: '/home' },
            { icon: 'person', label: 'Perfil', route: '/profile' }
        ]
    };
};

const sectionCard = (title, description, right, children) => Accordion({
    title: title,
    expanded: Array.isArray(children) && children.length > 0,
    variant: 'outlined',
    borderRadius: 12,
    bgColor: colors.card,
    titleColor: colors.text,
    titlePadding: '10px 12px',
    contentPadding: '0 12px 12px',
    iconColor: colors.textSecondary,
    children: Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Row({
                gap: 8,
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                children: [
                    description ? Text({ text: description, size: 12, color: colors.textSecondary, flex: 1 }) : Container({ flex: 1 }),
                    right ? Container({ onClick: (e) => e?.stopPropagation?.(), child: right }) : null
                ].filter(Boolean)
            }),
            ...(children?.length ? children : [Text({ text: 'Activa esta sección para configurarla.', size: 12, color: colors.textSecondary })])
        ]
    })
});

const fieldLabel = (text) => Text({ text, size: 12, weight: 600, color: colors.textSecondary });

const actionDropdown = ({ stateKey, label, value, onChange }) => Column({
    gap: 4,
    alignItems: 'stretch',
    width: '100%',
    children: [
        fieldLabel(label),
        Dropdown({
            value,
            options: screenActionOptions(),
            onPress: onChange,
            width: '100%'
        })
    ]
});

const iconInput = ({ stateKey, label, value, onChange }) => Column({
    gap: 4,
    alignItems: 'stretch',
    width: '100%',
    children: [
        fieldLabel(label),
        Input({
            value,
            placeholder: 'p. ej. home',
            iconLeft: value || 'edit',
            variant: 'filled',
            validation: 'none',
            showValidationIcon: false,
            showValidationMessage: false,
            width: '100%',
            boxSizing: 'border-box',
            borderRadius: 8,
            onChange: (next) => onChange(String(next || ''))
        })
    ]
});

const updateNodeProps = (node, patch) => ({ ...node, props: { ...(node?.props || {}), ...patch } });

const NavItemEditor = ({ item, index, onChange, onRemove, showRoute = true }) => {
    const routeOptions = [
        { value: '', label: 'Sin ruta' },
        ...getScreens().map((screen) => ({ value: screen.id, label: `Pantalla: ${screen.name}` }))
    ];
    return Card({
        width: '100%',
        boxSizing: 'border-box',
        elevation: 0,
        padding: 10,
        borderRadius: 10,
        bgColor: colors.surface,
        borderColor: colors.border,
        child: Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 8,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    children: [
                        Text({ text: `Ítem ${index + 1}`, size: 12, weight: 700, color: colors.text }),
                        Button({
                            icon: 'delete',
                            variant: 'ghost',
                            size: 'small',
                            color: colors.dangerStrong,
                            'aria-label': `Eliminar ítem ${index + 1}`,
                            onPress: onRemove
                        })
                    ]
                }),
                iconInput({
                    stateKey: `nav.item.${index}.icon`,
                    label: 'Icono',
                    value: String(item.icon || ''),
                    onChange: (icon) => onChange({ ...item, icon })
                }),
                Column({
                    gap: 4,
                    alignItems: 'stretch',
                    children: [
                        fieldLabel('Etiqueta'),
                        Input({
                            value: String(item.label || ''),
                            placeholder: 'Etiqueta',
                            variant: 'filled',
                            validation: 'none',
                            showValidationIcon: false,
                            showValidationMessage: false,
                            width: '100%',
                            boxSizing: 'border-box',
                            borderRadius: 8,
                            onChange: (next) => onChange({ ...item, label: String(next || '') })
                        })
                    ]
                }),
                showRoute ? Column({
                    gap: 4,
                    alignItems: 'stretch',
                    children: [
                        fieldLabel('Acción / ruta'),
                        Dropdown({
                            value: String(item.screenId || item.route || ''),
                            options: routeOptions,
                            width: '100%',
                            onPress: (value) => {
                                const next = { ...item };
                                delete next.route;
                                delete next.screenId;
                                if (value) next.screenId = value;
                                onChange(next);
                            }
                        })
                    ]
                }) : null
            ].filter(Boolean)
        })
    });
};

const AppBarEditor = (chrome, refresh) => {
    const node = ensureAppBar(chrome.appBar);
    const props = node.props || {};
    const latestNode = () => ensureAppBar(activeScreenChrome().appBar);
    const commit = (patch) => setActiveChromeWidget('appBar', updateNodeProps(latestNode(), patch));
    const visible = chrome.showAppBar === true;
    return sectionCard('AppBar', 'Barra superior con título, icono, color y acción', Switch({
        value: visible,
        activeColor: colors.primary,
        onPress: () => {
            if (!visible) setActiveChromeWidget('appBar', node);
            setActiveChromeVisibility('appBar', !visible);
            refresh?.();
        }
    }), visible ? [
        Column({
            gap: 4, alignItems: 'stretch', children: [
                fieldLabel('Título'),
                Input({
                    value: String(props.title || ''),
                    placeholder: 'Título de la app',
                    variant: 'filled', validation: 'none', showValidationIcon: false, showValidationMessage: false,
                    width: '100%', boxSizing: 'border-box', borderRadius: 8,
                    onChange: (next) => commit({ title: String(next || '') })
                })
            ]
        }),
        iconInput({
            stateKey: 'nav.appbar.icon',
            label: 'Icono',
            value: String(node.children?.[0]?.props?.name || props.icon || props.leadingIcon || 'widgets'),
            onChange: (icon) => {
                const current = latestNode();
                const children = Array.isArray(current.children) ? [...current.children] : [];
                const leading = children[0]?.type === 'Icon' ? { ...children[0], props: { ...(children[0].props || {}), name: icon } } : { id: newId('widget'), name: 'Icon', type: 'Icon', props: { name: icon, size: 24 }, children: [] };
                children[0] = leading;
                setActiveChromeWidget('appBar', { ...updateNodeProps(current, { icon }), children });
            }
        }),
        ColorEditor({
            stateKey: 'nav.appbar.bgColor',
            label: 'Color',
            value: props.bgColor || colors.primary,
            onChange: (bgColor) => commit({ bgColor })
        }),
        actionDropdown({
            stateKey: 'nav.appbar.action',
            label: 'Acción',
            value: actionValueFromProps(props),
            onChange: (value) => {
                const current = latestNode();
                setActiveChromeWidget('appBar', updateNodeProps(current, applyActionToProps(current.props || {}, value)));
                refresh?.();
            }
        }),
        Container({
            width: '100%',
            child: Column({
                gap: 8,
                alignItems: 'stretch',
                children: [
                    fieldLabel('Iconos derechos'),
                    ...((Array.isArray(props.rightActions) ? props.rightActions : []).map((action, index) => Card({
                        width: '100%',
                        boxSizing: 'border-box',
                        elevation: 0,
                        padding: 10,
                        borderRadius: 10,
                        bgColor: colors.surface,
                        borderColor: colors.border,
                        child: Column({
                            gap: 8,
                            alignItems: 'stretch',
                            children: [
                                Row({
                                    gap: 8,
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    children: [
                                        Text({ text: `Icono ${index + 1}`, size: 12, weight: 700, color: colors.text }),
                                        Button({
                                            icon: 'delete',
                                            variant: 'ghost',
                                            size: 'small',
                                            color: colors.dangerStrong,
                                            'aria-label': `Eliminar icono derecho ${index + 1}`,
                                            onPress: () => {
                                                const current = latestNode();
                                                const nextActions = (Array.isArray(current.props?.rightActions) ? current.props.rightActions : []).filter((_, i) => i !== index);
                                                setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                                                refresh?.();
                                            }
                                        })
                                    ]
                                }),
                                iconInput({
                                    stateKey: `nav.appbar.right.${index}.icon`,
                                    label: 'Icono',
                                    value: String(action.icon || 'more_vert'),
                                    onChange: (icon) => {
                                        const current = latestNode();
                                        const nextActions = [...(Array.isArray(current.props?.rightActions) ? current.props.rightActions : [])];
                                        nextActions[index] = { ...nextActions[index], icon };
                                        setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                                    }
                                }),
                                Column({
                                    gap: 4,
                                    alignItems: 'stretch',
                                    children: [
                                        fieldLabel('Acción / ruta'),
                                        Dropdown({
                                            value: String(action.screenId || ''),
                                            options: [{ value: '', label: 'Sin acción' }, ...getScreens().map((screen) => ({ value: screen.id, label: `Pantalla: ${screen.name}` }))],
                                            width: '100%',
                                            onPress: (value) => {
                                                const current = latestNode();
                                                const nextActions = [...(Array.isArray(current.props?.rightActions) ? current.props.rightActions : [])];
                                                nextActions[index] = { ...nextActions[index], screenId: value || undefined };
                                                setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                                                refresh?.();
                                            }
                                        })
                                    ]
                                })
                            ]
                        })
                    }))),
                    Button({
                        text: 'Agregar icono derecho',
                        icon: 'add',
                        variant: 'outlined',
                        color: colors.primary,
                        width: '100%',
                        height: 40,
                        onPress: () => {
                            const current = latestNode();
                            const nextActions = [...(Array.isArray(current.props?.rightActions) ? current.props.rightActions : []), { icon: 'notifications', screenId: '' }];
                            setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                            refresh?.();
                        }
                    })
                ]
            })
        })
    ] : []);
};

const BottomNavEditor = (chrome, refresh) => {
    const node = ensureBottomNav(chrome.bottomNav);
    const props = node.props || {};
    const items = Array.isArray(props.items) ? props.items : [];
    const visible = chrome.showBottomNav === true;
    const latestNode = () => ensureBottomNav(activeScreenChrome().bottomNav);
    const commitItems = (nextItems, shouldRefresh = false) => {
        setActiveChromeWidget('bottomNav', updateNodeProps(latestNode(), { items: nextItems }));
        if (shouldRefresh) refresh?.();
    };
    return sectionCard('NavBar', 'Barra de navegación inferior con ítems personalizables', Switch({
        value: visible,
        activeColor: colors.primary,
        onPress: () => {
            if (!visible) setActiveChromeWidget('bottomNav', latestNode());
            setActiveChromeVisibility('bottomNav', !visible);
            refresh?.();
        }
    }), visible ? [
        ColorEditor({
            stateKey: 'nav.bottomNav.selectedColor',
            label: 'Color activo',
            value: props.selectedColor || colors.primary,
            onChange: (selectedColor) => setActiveChromeWidget('bottomNav', updateNodeProps(latestNode(), { selectedColor }))
        }),
        ...items.map((item, index) => NavItemEditor({
            item,
            index,
            showRoute: true,
            onChange: (nextItem) => {
                const currentItems = Array.isArray(latestNode().props?.items) ? latestNode().props.items : [];
                const nextItems = [...currentItems];
                nextItems[index] = nextItem;
                commitItems(nextItems);
            },
            onRemove: () => {
                const currentItems = Array.isArray(latestNode().props?.items) ? latestNode().props.items : [];
                commitItems(currentItems.filter((_, i) => i !== index), true);
            }
        })),
        Button({
            text: 'Agregar ítem',
            icon: 'add',
            variant: 'outlined',
            color: colors.primary,
            width: '100%',
            height: 40,
            onPress: () => commitItems([...items, { icon: 'circle', label: `Ítem ${items.length + 1}` }], true)
        })
    ] : []);
};

const DrawerEditor = (chrome, refresh) => {
    const drawer = ensureDrawer(chrome.drawer);
    const items = Array.isArray(drawer.items) ? drawer.items : [];
    const visible = chrome.showDrawer === true;
    const latestDrawer = () => ensureDrawer(activeScreenChrome().drawer);
    const commit = (patch, shouldRefresh = false) => {
        setActiveChromeWidget('drawer', { ...latestDrawer(), ...patch });
        if (shouldRefresh) refresh?.();
    };
    const commitItems = (nextItems, shouldRefresh = false) => commit({ items: nextItems }, shouldRefresh);
    return sectionCard('Drawer', 'Menú lateral con enlaces y acciones', Switch({
        value: visible,
        activeColor: colors.primary,
        onPress: () => {
            if (!visible) setActiveChromeWidget('drawer', latestDrawer());
            setActiveChromeVisibility('drawer', !visible);
            refresh?.();
        }
    }), visible ? [
        Column({
            gap: 4, alignItems: 'stretch', children: [
                fieldLabel('Posición'),
                Dropdown({
                    value: String(drawer.position || 'left'),
                    options: [{ value: 'left', label: 'Izquierda' }, { value: 'right', label: 'Derecha' }],
                    width: '100%',
                    onPress: (value) => commit({ position: value }, true)
                })
            ]
        }),
        ...items.map((item, index) => NavItemEditor({
            item,
            index,
            showRoute: true,
            onChange: (nextItem) => {
                const currentItems = Array.isArray(latestDrawer().items) ? latestDrawer().items : [];
                const nextItems = [...currentItems];
                nextItems[index] = nextItem;
                commitItems(nextItems);
            },
            onRemove: () => {
                const currentItems = Array.isArray(latestDrawer().items) ? latestDrawer().items : [];
                commitItems(currentItems.filter((_, i) => i !== index), true);
            }
        })),
        Button({
            text: 'Agregar ítem',
            icon: 'add',
            variant: 'outlined',
            color: colors.primary,
            width: '100%',
            height: 40,
            onPress: () => {
                const currentItems = Array.isArray(latestDrawer().items) ? latestDrawer().items : [];
                commitItems([...currentItems, { icon: 'circle', label: `Ítem ${currentItems.length + 1}` }], true);
            }
        })
    ] : []);
};

const FabEditor = (chrome, refresh) => {
    const node = ensureFab(chrome.fab);
    const props = node.props || {};
    const visible = chrome.showFab === true;
    const latestNode = () => ensureFab(activeScreenChrome().fab);
    const commit = (patch) => setActiveChromeWidget('fab', updateNodeProps(latestNode(), patch));
    return sectionCard('FAB', 'Botón flotante con icono, color y acción', Switch({
        value: visible,
        activeColor: colors.primary,
        onPress: () => {
            if (!visible) setActiveChromeWidget('fab', latestNode());
            setActiveChromeVisibility('fab', !visible);
            refresh?.();
        }
    }), visible ? [
        iconInput({
            stateKey: 'nav.fab.icon',
            label: 'Icono',
            value: String(props.icon || 'add'),
            onChange: (icon) => commit({ icon })
        }),
        ColorEditor({
            stateKey: 'nav.fab.bgColor',
            label: 'Color',
            value: props.bgColor || colors.primary,
            onChange: (bgColor) => commit({ bgColor })
        }),
        actionDropdown({
            stateKey: 'nav.fab.action',
            label: 'Acción',
            value: actionValueFromProps(props),
            onChange: (value) => {
                const current = latestNode();
                setActiveChromeWidget('fab', updateNodeProps(current, applyActionToProps(current.props || {}, value)));
                refresh?.();
            }
        })
    ] : []);
};

export const NavigationEditor = () => {
    const root = Container({ padding: 12 });
    const mount = () => {
        const chrome = activeScreenChrome();
        const content = Column({
            gap: 12,
            alignItems: 'stretch',
            width: '100%',
            children: [
                Container({
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.primaryBg,
                    border: `1px solid ${colors.border}`,
                    child: Column({
                        gap: 4,
                        alignItems: 'stretch',
                        children: [
                            Text({ text: 'Navegación de la pantalla', size: 14, weight: 700, color: colors.text }),
                            Text({
                                text: 'Configura AppBar, NavBar, Drawer y FAB. Personaliza icono, color y acción de cada elemento.',
                                size: 12,
                                color: colors.textSecondary
                            })
                        ]
                    })
                }),
                AppBarEditor(chrome, mount),
                BottomNavEditor(chrome, mount),
                DrawerEditor(chrome, mount),
                FabEditor(chrome, mount)
            ]
        });
        root.replaceChildren(content);
    };
    mount();
    return root;
};
