// components/layouts/NavigationEditor.js
// Editor dedicado a la navegación del screen activo: AppBar, NavBar,
// Drawer y FAB (chrome), más las piezas de navegación del cuerpo (Tabs,
// Sidebar, NavigationRail, Drawer, DrawerItem, Menu), que ya no viven en
// el catálogo izquierdo: se añaden y gestionan desde este tab del drawer
// derecho. Permite activar cada pieza y personalizar icono, color y
// acción sin salir del drawer derecho. Los ejemplos salen de la galería
// real del framework (flet-box-widgets-examples).
import {
    Accordion, Button, Card, Column, Container, Dropdown, Input, Row, Switch, Text,
    colors, useState
} from 'flet-box';
import { t } from '../../database/i18n.js';
import {
    activeScreenChrome,
    addComponentToCanvas,
    getActiveScreen,
    getCanvasFor,
    getScreens,
    getSelectedId,
    setActiveChromeVisibility,
    setActiveChromeWidget
} from '../../database/projects/index.js';
import { createNode, removeNode } from '../../database/widgetPreview.js';
import { ColorEditor } from '../editors/ColorEditor.js';

const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const DEFAULT_ACTIONS = [
    { value: 'none', label: t('navNoAction') },
    { value: 'back', label: t('navBack') },
    { value: 'openDrawer', label: t('navOpenDrawer') },
    { value: 'closeDrawer', label: t('navCloseDrawer') },
    { value: 'snackbar', label: t('evShowMessage') }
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
    // props puede llevar claves internas (_action/_navigationTarget) que TS no conoce.
    const next = /** @type {any} */ ({ ...props });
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
        next._action = { type: 'snackbar', config: { message: t('navActionDone'), type: 'success', duration: 3000 } };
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
    props: {
        title: 'flet-box',
        icon: 'menu',
        backgroundColor: colors.surface,
        titleColor: colors.text,
        iconColor: colors.textSecondary,
        rightActions: [{ icon: 'more_vert', screenId: '' }],
        elevation: 2,
        centerTitle: false,
        showBackButton: false
    },
    children: [{
        id: newId('widget'),
        name: 'Icon',
        type: 'Icon',
        props: { name: 'menu', size: 24 },
        children: []
    }]
});

const ensureBottomNav = (current) => current?.type === 'BottomNavigation' ? current : ({
    id: newId('widget'),
    name: 'BottomNavigation',
    type: 'BottomNavigation',
    icon: 'dock',
    family: 'Navegación',
    props: {
        items: [
            { icon: 'home', label: t('home') },
            { icon: 'search', label: t('search') },
            { icon: 'person', label: t('profile') }
        ],
        backgroundColor: colors.surface,
        selectedColor: colors.text,
        unselectedColor: colors.textSecondary,
        showLabels: true,
        height: 65
    },
    children: []
});

const ensureFab = (current) => current?.type === 'FloatingActionButton' ? current : ({
    id: newId('widget'),
    name: 'FloatingActionButton',
    type: 'FloatingActionButton',
    icon: 'add_circle',
    family: 'Navegación',
    props: {
        icon: 'add',
        label: t('navAction'),
        backgroundColor: colors.primary,
        foregroundColor: colors.onPrimary,
        elevation: 4,
        extended: false,
        mini: false
    },
    children: []
});

const normalizeDrawerHeader = (header = {}) => ({
    type: ['text', 'image'].includes(header?.type) ? header.type : 'none',
    title: String(header?.title ?? ''),
    subtitle: String(header?.subtitle ?? ''),
    image: String(header?.image ?? '')
});

const normalizeDrawerFooter = (footer = {}) => ({
    type: ['text', 'button'].includes(footer?.type) ? footer.type : 'none',
    text: String(footer?.text ?? ''),
    label: String(footer?.label ?? ''),
    icon: String(footer?.icon ?? ''),
    screenId: String(footer?.screenId ?? '')
});

const ensureDrawer = (current) => {
    if (current && typeof current === 'object' && !Array.isArray(current)) {
        return {
            position: current.position || 'left',
            width: current.width ?? 280,
            blur: current.blur ?? true,
            blurIntensity: current.blurIntensity ?? 4,
            margin: current.margin ?? 0,
            borderRadius: current.borderRadius ?? 24,
            elevation: current.elevation ?? 4,
            header: normalizeDrawerHeader(current.header),
            footer: normalizeDrawerFooter(current.footer),
            items: Array.isArray(current.items) ? current.items : []
        };
    }
    return {
        position: 'left',
        width: 280,
        blur: true,
        blurIntensity: 4,
        margin: 0,
        borderRadius: 24,
        elevation: 4,
        header: { type: 'text', title: 'flet-box', subtitle: t('navMainMenu'), image: '' },
        footer: { type: 'text', text: 'v1.0.0', label: '', icon: '', screenId: '' },
        items: [
            { icon: 'home', label: t('home'), route: '/home' },
            { icon: 'person', label: t('profile'), route: '/profile' }
        ]
    };
};

const sectionCard = (title, description, right, children) => Accordion({
    title: title,
    // Todos los acordiones pueden estar cerrados; el usuario los abre.
    // (Antes empezaban abiertos si había contenido.) `subSection` cerradas.
    expanded: false,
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
                    right ? Container({ onClick: (e) => e?.stopPropagation?. (), child: right }) : null
                ].filter(Boolean)
            }),
            ...(children?.length ? children : [Text({ text: t('navSectionInactive'), size: 12, color: colors.textSecondary })])
        ]
    })
});

const fieldLabel = (text) => Text({ text, size: 12, weight: 600, color: colors.textSecondary });

// Secciones internas del drawer: header y footer se pueden plegar por separado
// para que la lista de ítems siga siendo el centro del panel.
const subSection = (title, children) => Accordion({
    title: title,
    expanded: false,
    variant: 'outlined',
    borderRadius: 8,
    bgColor: colors.surface,
    titleColor: colors.text,
    titlePadding: '10px 12px',
    contentPadding: '0 12px 12px',
    iconColor: colors.textSecondary,
    children: Column({
        gap: 8,
        alignItems: 'stretch',
        children: children.filter(Boolean)
    })
});

// Ejemplos tomados de la galería del framework: un clic aplica el preset
// completo sobre el chrome activo.
const presetChips = (presets) => Column({
    gap: 8,
    alignItems: 'stretch',
    width: '100%',
    children: [
        fieldLabel(t('navExamples')),
        Row({
            wrap: true,
            gap: 8,
            width: '100%',
            justifyContent: 'center',
            children: presets.map((preset) => Button({
                text: preset.label,
                icon: preset.icon,
                variant: 'outlined',
                height: 40,
                color: colors.primary,
                onPress: preset.onPress
            }))
        })
    ]
});

const actionDropdown = ({ stateKey, label, value, onChange }) => Dropdown({
    label: label,
    value,
    options: screenActionOptions(),
    onPress: onChange,
    width: '100%'
});

const iconInput = ({ stateKey, label, value, onChange }) => Input({
    label: label,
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
});

const textInput = ({ label, value, placeholder, onChange }) => Input({
    label: label,
    value,
    placeholder,
    variant: 'filled',
    validation: 'none',
    showValidationIcon: false,
    showValidationMessage: false,
    width: '100%',
    boxSizing: 'border-box',
    borderRadius: 8,
    onChange: (next) => onChange(String(next || ''))
});

const switchRow = ({ label, value, onChange }) => Switch({
    label: label,
    value,
    activeColor: colors.primary,
    width: '100%',
    onPress: onChange
});

const selectRow = ({ label, value, options, onChange }) => Dropdown({
    label: label,
    value: String(value),
    options,
    width: '100%',
    onPress: onChange
});

const updateNodeProps = (node, patch) => ({ ...node, props: { ...(node?.props || {}), ...patch } });

// Mantiene compatibilidad con proyectos viejos que guardaron bgColor/color.
const withoutLegacy = (props, canonical = []) => {
    const next = { ...props };
    if (canonical.includes('backgroundColor')) delete next.bgColor;
    if (canonical.includes('titleColor') || canonical.includes('foregroundColor')) delete next.color;
    return next;
};

const NavItemEditor = ({ item, index, onChange, onRemove, showRoute = true }) => {
    const routeOptions = [
        { value: '', label: t('navNoRoute') },
        ...getScreens().map((screen) => ({ value: screen.id, label: t('navScreenOf')(screen.name) }))
    ];
    return Card({
        width: '100%',
        boxSizing: 'border-box',
        elevation: 0,
        padding: 12,
        borderRadius: 8,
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
                            variant: 'text',
                            width: 40,
                            height: 40,
                            padding: 0,
                            color: colors.dangerStrong,
                            'aria-label': `Eliminar ítem ${index + 1}`,
                            onPress: onRemove
                        })
                    ]
                }),
                iconInput({
                    stateKey: `nav.item.${index}.icon`,
                    label: t('navIcon'),
                    value: String(item.icon || ''),
                    onChange: (icon) => onChange({ ...item, icon })
                }),
                textInput({
                    label: t('navLabel'),
                    value: String(item.label || ''),
                    placeholder: t('navLabel'),
                    onChange: (label) => onChange({ ...item, label })
                }),
                showRoute ? selectRow({
                    label: t('navActionRoute'),
                    value: String(item.screenId || item.route || ''),
                    options: routeOptions,
                    onChange: (value) => {
                        const next = { ...item };
                        delete next.route;
                        delete next.screenId;
                        if (value) next.screenId = value;
                        onChange(next);
                    }
                }) : null
            ].filter(Boolean)
        })
    });
};

const AppBarEditor = (chrome, refresh) => {
    const node = ensureAppBar(chrome.appBar);
    const props = node.props || {};
    const latestNode = () => ensureAppBar(activeScreenChrome().appBar);
    const commit = (patch, canonical = []) => {
        const current = latestNode();
        const nextProps = withoutLegacy({ ...(current.props || {}), ...patch }, canonical);
        setActiveChromeWidget('appBar', updateNodeProps(current, nextProps));
    };
    // Un icono vacío quita el leading y deja el AppBar sin botón a la izquierda,
    // como las piezas que solo llevan acciones a la derecha.
    const commitIcon = (icon) => {
        const current = latestNode();
        const children = Array.isArray(current.children) ? [...current.children] : [];
        if (!icon) {
            setActiveChromeWidget('appBar', { ...updateNodeProps(current, { icon: '' }), children: [] });
            return;
        }
        const leading = children[0]?.type === 'Icon'
            ? { ...children[0], props: { ...(children[0].props || {}), name: icon } }
            : { id: newId('widget'), name: 'Icon', type: 'Icon', props: { name: icon, size: 24 }, children: [] };
        children[0] = leading;
        setActiveChromeWidget('appBar', { ...updateNodeProps(current, { icon }), children });
    };
    // `actions` replica los ejemplos de la galería de piezas: leading + iconos
    // derechos. `undefined` conserva las acciones actuales; `[]` las vacía.
    const applyPreset = (patch, icon, actions) => {
        commit(patch, ['backgroundColor', 'titleColor']);
        if (icon !== undefined) commitIcon(icon);
        if (actions !== undefined) {
            const current = latestNode();
            setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: actions }));
        }
        refresh?. ();
    };
    const visible = chrome.showAppBar === true;
    const titleColor = props.titleColor || props.color || colors.text;
    const background = props.backgroundColor || props.bgColor || colors.surface;
    return sectionCard('AppBar', t('navAppBarDesc'), switchRow({
        label: t('navVisible'),
        value: visible,
        onChange: () => {
            if (!visible) setActiveChromeWidget('appBar', node);
            setActiveChromeVisibility('appBar', !visible);
            refresh?. ();
        }
    }), visible ? [
        presetChips([
            {
                label: t('navClassic'),
                icon: 'web_asset',
                onPress: () => applyPreset({
                    title: 'flet-box',
                    backgroundColor: colors.primary,
                    titleColor: colors.onPrimary,
                    iconColor: colors.onPrimary,
                    gradient: null,
                    centerTitle: false,
                    showBackButton: false,
                    borderRadius: 0,
                    margin: 0,
                    elevation: 2
                }, 'widgets', [])
            },
            {
                label: t('navCentered'),
                icon: 'format_align_center',
                onPress: () => applyPreset({ centerTitle: true })
            },
            {
                label: t('navWithBack'),
                icon: 'arrow_back',
                onPress: () => applyPreset({ showBackButton: true }, 'arrow_back')
            },
            {
                label: 'Icono izquierda',
                icon: 'menu',
                onPress: () => applyPreset({ centerTitle: false }, 'menu', [])
            },
            {
                label: t('navTwoIcons'),
                icon: 'chevron_left',
                onPress: () => applyPreset({ centerTitle: true }, 'arrow_back', [
                    { icon: 'more_vert', label: t('navMoreOptions') }
                ])
            },
            {
                label: 'Búsqueda',
                icon: 'search',
                onPress: () => applyPreset({ centerTitle: false }, '', [
                    { icon: 'search', label: t('search') },
                    { icon: 'tune', label: t('navFilters') }
                ])
            },
            {
                label: t('profile'),
                icon: 'account_circle',
                onPress: () => applyPreset({ centerTitle: true }, '', [
                    { icon: 'notifications_none', label: t('navNotifications') },
                    { icon: 'account_circle', label: t('navMyProfile') }
                ])
            },
            {
                label: t('navGradient'),
                icon: 'gradient',
                onPress: () => applyPreset({
                    gradient: `linear-gradient(90deg, ${colors.primary}, ${colors.secondary})`,
                    backgroundColor: colors.primary,
                    titleColor: colors.onPrimary,
                    iconColor: colors.onPrimary
                })
            },
            {
                label: t('navFloating'),
                icon: 'rounded_corner',
                onPress: () => applyPreset({
                    gradient: null,
                    backgroundColor: colors.surface,
                    titleColor: colors.text,
                    iconColor: colors.text,
                    borderRadius: 12,
                    margin: 8
                })
            },
            {
                label: t('navCompact'),
                icon: 'compress',
                onPress: () => applyPreset({ titleSize: 18, elevation: 0, centerTitle: false })
            }
        ]),
        textInput({
            label: t('navTitleShort'),
            value: String(props.title || ''),
            placeholder: t('navAppTitle'),
            onChange: (title) => commit({ title })
        }),
        iconInput({
            stateKey: 'nav.appbar.icon',
            label: t('navLeftIconEmpty'),
            value: String(node.children?.[0]?.props?.name || props.icon || props.leadingIcon || 'widgets'),
            onChange: (icon) => commitIcon(icon)
        }),
        ColorEditor({
            stateKey: 'nav.appbar.bgColor',
            label: t('weBackground'),
            value: background,
            onChange: (backgroundColor) => commit({ backgroundColor }, ['backgroundColor'])
        }),
        ColorEditor({
            stateKey: 'nav.appbar.titleColor',
            label: t('navTextIcons'),
            value: titleColor,
            onChange: (titleColor) => commit({ titleColor, iconColor: titleColor }, ['titleColor'])
        }),
        switchRow({
            label: t('navCenterTitle'),
            value: props.centerTitle === true,
            onChange: () => commit({ centerTitle: !(props.centerTitle === true) })
        }),
        switchRow({
            label: t('navBackButton'),
            value: props.showBackButton === true,
            onChange: () => commit({ showBackButton: !(props.showBackButton === true) })
        }),
        selectRow({
            label: t('navElevation'),
            value: props.elevation ?? 2,
            options: [0, 1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: t('navLevel')(value) })),
            onChange: (value) => commit({ elevation: Number(value) })
        }),
        actionDropdown({
            stateKey: 'nav.appbar.action',
            label: t('navIconAction'),
            value: actionValueFromProps(props),
            onChange: (value) => {
                const current = latestNode();
                setActiveChromeWidget('appBar', updateNodeProps(current, applyActionToProps(current.props || {}, value)));
                refresh?. ();
            }
        }),
        Container({
            width: '100%',
            child: Column({
                gap: 8,
                alignItems: 'stretch',
                children: [
                    fieldLabel(t('navRightIcons')),
                    ...((Array.isArray(props.rightActions) ? props.rightActions : []).map((action, index) => Card({
                        width: '100%',
                        boxSizing: 'border-box',
                        elevation: 0,
                        padding: 12,
                        borderRadius: 8,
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
                                            variant: 'text',
                                            width: 40,
                                            height: 40,
                                            padding: 0,
                                            color: colors.dangerStrong,
                                            'aria-label': `Eliminar icono derecho ${index + 1}`,
                                            onPress: () => {
                                                const current = latestNode();
                                                const nextActions = (Array.isArray(current.props?.rightActions) ? current.props.rightActions : []).filter((_, i) => i !== index);
                                                setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                                                refresh?. ();
                                            }
                                        })
                                    ]
                                }),
                                iconInput({
                                    stateKey: `nav.appbar.right.${index}.icon`,
                                    label: t('navIcon'),
                                    value: String(action.icon || 'more_vert'),
                                    onChange: (icon) => {
                                        const current = latestNode();
                                        const nextActions = [...(Array.isArray(current.props?.rightActions) ? current.props.rightActions : [])];
                                        nextActions[index] = { ...nextActions[index], icon };
                                        setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                                    }
                                }),
                                selectRow({
                                    label: t('navActionRoute'),
                                    value: String(action.screenId || ''),
                                    options: [{ value: '', label: t('navNoAction') }, ...getScreens().map((screen) => ({ value: screen.id, label: t('navScreenOf')(screen.name) }))],
                                    onChange: (value) => {
                                        const current = latestNode();
                                        const nextActions = [...(Array.isArray(current.props?.rightActions) ? current.props.rightActions : [])];
                                        nextActions[index] = { ...nextActions[index], screenId: value || undefined };
                                        setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                                        refresh?. ();
                                    }
                                })
                            ]
                        })
                    }))),
                    Button({
                        text: t('navAddRightIcon'),
                        icon: 'add',
                        variant: 'outlined',
                        color: colors.primary,
                        width: '100%',
                        height: 40,
                        onPress: () => {
                            const current = latestNode();
                            const nextActions = [...(Array.isArray(current.props?.rightActions) ? current.props.rightActions : []), { icon: 'notifications', screenId: '' }];
                            setActiveChromeWidget('appBar', updateNodeProps(current, { rightActions: nextActions }));
                            refresh?. ();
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
    const commit = (patch, shouldRefresh = false) => {
        setActiveChromeWidget('bottomNav', updateNodeProps(latestNode(), patch));
        if (shouldRefresh) refresh?. ();
    };
    const commitItems = (nextItems, shouldRefresh = false) => commit({ items: nextItems }, shouldRefresh);
    const applyPreset = (patch, nextItems) => {
        commit(patch, true);
        if (nextItems) commitItems(nextItems, true);
    };
    return sectionCard('NavBar', t('navBottomDesc'), switchRow({
        label: t('navVisible'),
        value: visible,
        onChange: () => {
            if (!visible) setActiveChromeWidget('bottomNav', latestNode());
            setActiveChromeVisibility('bottomNav', !visible);
            refresh?. ();
        }
    }), visible ? [
        presetChips([
            {
                label: '4 pestañas',
                icon: 'dock',
                onPress: () => applyPreset(
                    { showLabels: true, height: 65 },
                    [
                        { icon: 'home', label: t('home'), route: '/home' },
                        { icon: 'restaurant', label: 'Carta', route: '/menu' },
                        { icon: 'receipt_long', label: t('navOrders'), route: '/orders' },
                        { icon: 'person', label: t('profile'), route: '/profile' }
                    ]
                )
            },
            {
                label: t('navIconsOnly'),
                icon: 'apps',
                onPress: () => applyPreset({ showLabels: false })
            },
            {
                label: t('navPill'),
                icon: 'rounded_corner',
                onPress: () => applyPreset({ borderRadius: 999, margin: 8 })
            },
            {
                label: t('navBrand'),
                icon: 'palette',
                onPress: () => applyPreset({
                    backgroundColor: colors.primary,
                    selectedColor: colors.onPrimary,
                    unselectedColor: colors.onPrimary
                })
            },
            {
                label: t('navCompact'),
                icon: 'compress',
                onPress: () => applyPreset({ height: 56, iconSize: 22 })
            },
            {
                label: t('navLarge'),
                icon: 'expand',
                onPress: () => applyPreset({ height: 80, iconSize: 30 })
            }
        ]),
        ColorEditor({
            stateKey: 'nav.bottomNav.selectedColor',
            label: t('navActiveColor'),
            value: props.selectedColor || colors.primary,
            onChange: (selectedColor) => commit({ selectedColor })
        }),
        ColorEditor({
            stateKey: 'nav.bottomNav.bgColor',
            label: t('weBackground'),
            value: props.backgroundColor || props.bgColor || colors.surface,
            onChange: (backgroundColor) => commit({ backgroundColor })
        }),
        switchRow({
            label: t('navShowLabels'),
            value: props.showLabels !== false,
            onChange: () => commit({ showLabels: !(props.showLabels !== false) })
        }),
        selectRow({
            label: t('weHeight'),
            value: props.height ?? 65,
            options: [48, 56, 65, 80].map((value) => ({ value: String(value), label: `${value} px` })),
            onChange: (value) => commit({ height: Number(value) })
        }),
        selectRow({
            label: t('navRadio'),
            value: props.borderRadius ?? 0,
            options: [0, 8, 12, 16, 999].map((value) => ({ value: String(value), label: value === 999 ? t('navPill') : `${value} px` })),
            onChange: (value) => commit({ borderRadius: Number(value) })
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
            text: t('navAddItem'),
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
    const header = normalizeDrawerHeader(drawer.header);
    const footer = normalizeDrawerFooter(drawer.footer);
    const visible = chrome.showDrawer === true;
    const latestDrawer = () => ensureDrawer(activeScreenChrome().drawer);
    const commit = (patch, shouldRefresh = false) => {
        setActiveChromeWidget('drawer', { ...latestDrawer(), ...patch });
        if (shouldRefresh) refresh?. ();
    };
    const commitItems = (nextItems, shouldRefresh = false) => commit({ items: nextItems }, shouldRefresh);
    const commitHeader = (patch, shouldRefresh = false) => {
        const current = latestDrawer();
        commit({ header: { ...normalizeDrawerHeader(current.header), ...patch } }, shouldRefresh);
    };
    const commitFooter = (patch, shouldRefresh = false) => {
        const current = latestDrawer();
        commit({ footer: { ...normalizeDrawerFooter(current.footer), ...patch } }, shouldRefresh);
    };
    return sectionCard('Drawer', t('navDrawerDesc'), switchRow({
        label: t('navVisible'),
        value: visible,
        onChange: () => {
            if (!visible) setActiveChromeWidget('drawer', latestDrawer());
            setActiveChromeVisibility('drawer', !visible);
            refresh?. ();
        }
    }), visible ? [
        presetChips([
            {
                label: t('navLeft'),
                icon: 'menu_open',
                onPress: () => commit({ position: 'left', width: 280, margin: 0, borderRadius: 24, blur: true, blurIntensity: 4 }, true)
            },
            {
                label: t('navRight'),
                icon: 'menu_open',
                onPress: () => commit({ position: 'right' }, true)
            },
            {
                label: t('weWidth'),
                icon: 'swap_horiz',
                onPress: () => commit({ width: 360 }, true)
            },
            {
                label: t('navBlur'),
                icon: 'blur_on',
                onPress: () => commit({ blur: true, blurIntensity: 12 }, true)
            },
            {
                label: t('navFloating'),
                icon: 'rounded_corner',
                onPress: () => commit({ margin: 16, borderRadius: 16 }, true)
            }
        ]),
        subSection(t('navHeaderOrImage'), [
            selectRow({
                label: t('navHeaderType'),
                value: header.type,
                options: [
                    { value: 'none', label: t('navNoHeader') },
                    { value: 'text', label: t('navText') },
                    { value: 'image', label: t('navImage') }
                ],
                onChange: (value) => commitHeader({ type: value }, true)
            }),
            header.type !== 'none' ? textInput({
                label: t('navTitleShort'),
                value: header.title,
                placeholder: t('navMyApp'),
                onChange: (title) => commitHeader({ title })
            }) : null,
            header.type !== 'none' ? textInput({
                label: t('navSubtitle'),
                value: header.subtitle,
                placeholder: t('navMainMenu'),
                onChange: (subtitle) => commitHeader({ subtitle })
            }) : null,
            header.type === 'image' ? textInput({
                label: t('navImageUrl'),
                value: header.image,
                placeholder: 'https://… o assets/header.png',
                onChange: (image) => commitHeader({ image })
            }) : null
        ]),
        selectRow({
            label: t('wePosition'),
            value: drawer.position || 'left',
            options: [{ value: 'left', label: t('navLeft') }, { value: 'right', label: t('navRight') }],
            onChange: (value) => commit({ position: value }, true)
        }),
        selectRow({
            label: t('weWidth'),
            value: drawer.width ?? 280,
            options: [240, 280, 320, 360].map((value) => ({ value: String(value), label: `${value} px` })),
            onChange: (value) => commit({ width: Number(value) }, true)
        }),
        switchRow({
            label: t('navBlurBg'),
            value: drawer.blur !== false,
            onChange: () => commit({ blur: !(drawer.blur !== false) }, true)
        }),
        selectRow({
            label: t('navBlurIntensity'),
            value: drawer.blurIntensity ?? 4,
            options: [4, 8, 12].map((value) => ({ value: String(value), label: `${value} px` })),
            onChange: (value) => commit({ blurIntensity: Number(value) }, true)
        }),
        selectRow({
            label: t('navMargin'),
            value: drawer.margin ?? 0,
            options: [0, 8, 16].map((value) => ({ value: String(value), label: `${value} px` })),
            onChange: (value) => commit({ margin: Number(value) }, true)
        }),
        selectRow({
            label: t('navRadio'),
            value: drawer.borderRadius ?? 24,
            options: [0, 8, 16, 24].map((value) => ({ value: String(value), label: `${value} px` })),
            onChange: (value) => commit({ borderRadius: Number(value) }, true)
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
            text: t('navAddItem'),
            icon: 'add',
            variant: 'outlined',
            color: colors.primary,
            width: '100%',
            height: 40,
            onPress: () => {
                const currentItems = Array.isArray(latestDrawer().items) ? latestDrawer().items : [];
                commitItems([...currentItems, { icon: 'circle', label: `Ítem ${currentItems.length + 1}` }], true);
            }
        }),
        subSection(t('navFooterOrButton'), [
            selectRow({
                label: t('navFooterType'),
                value: footer.type,
                options: [
                    { value: 'none', label: t('navNoFooter') },
                    { value: 'text', label: t('navText') },
                    { value: 'button', label: t('navButton') }
                ],
                onChange: (value) => commitFooter({ type: value }, true)
            }),
            footer.type === 'text' ? textInput({
                label: t('navFooterText'),
                value: footer.text,
                placeholder: 'v1.0.0',
                onChange: (text) => commitFooter({ text })
            }) : null,
            footer.type === 'button' ? textInput({
                label: t('navFabLabel'),
                value: footer.label,
                placeholder: t('navSignOut'),
                onChange: (label) => commitFooter({ label })
            }) : null,
            footer.type === 'button' ? iconInput({
                stateKey: 'nav.drawer.footer.icon',
                label: t('navButtonIcon'),
                value: footer.icon || 'arrow_forward',
                onChange: (icon) => commitFooter({ icon })
            }) : null,
            footer.type === 'button' ? selectRow({
                label: t('navDestination'),
                value: footer.screenId,
                options: [
                    { value: '', label: t('navNoDestination') },
                    ...getScreens().map((screen) => ({ value: screen.id, label: t('navScreenOf')(screen.name) }))
                ],
                onChange: (screenId) => commitFooter({ screenId })
            }) : null
        ])
    ] : []);
};

const FabEditor = (chrome, refresh) => {
    const node = ensureFab(chrome.fab);
    const props = node.props || {};
    const visible = chrome.showFab === true;
    const latestNode = () => ensureFab(activeScreenChrome().fab);
    const commit = (patch, canonical = []) => {
        const current = latestNode();
        const nextProps = withoutLegacy({ ...(current.props || {}), ...patch }, canonical);
        setActiveChromeWidget('fab', updateNodeProps(current, nextProps));
    };
    const applyPreset = (patch) => {
        commit(patch, ['backgroundColor', 'foregroundColor']);
        refresh?. ();
    };
    const background = props.backgroundColor || props.bgColor || colors.primary;
    const foreground = props.foregroundColor || props.color || colors.onPrimary;
    return sectionCard('FAB', t('navFabDesc'), switchRow({
        label: t('navVisible'),
        value: visible,
        onChange: () => {
            if (!visible) setActiveChromeWidget('fab', latestNode());
            setActiveChromeVisibility('fab', !visible);
            refresh?. ();
        }
    }), visible ? [
        presetChips([
            {
                label: t('navClassic'),
                icon: 'add_circle',
                onPress: () => applyPreset({
                    icon: 'add',
                    label: t('navAction'),
                    backgroundColor: colors.primary,
                    foregroundColor: colors.onPrimary,
                    extended: false,
                    mini: false,
                    elevation: 4
                })
            },
            {
                label: t('navExtended'),
                icon: 'label',
                onPress: () => applyPreset({ extended: true, label: t('navCreate'), icon: 'add' })
            },
            {
                label: t('navMini'),
                icon: 'photo_size_select_small',
                onPress: () => applyPreset({ mini: true, extended: false })
            },
            {
                label: t('navSecondary'),
                icon: 'palette',
                onPress: () => applyPreset({ backgroundColor: colors.secondary, foregroundColor: colors.onPrimary })
            },
            {
                label: t('navElevated'),
                icon: 'layers',
                onPress: () => applyPreset({ elevation: 5 })
            }
        ]),
        iconInput({
            stateKey: 'nav.fab.icon',
            label: t('navIcon'),
            value: String(props.icon || 'add'),
            onChange: (icon) => commit({ icon })
        }),
        textInput({
            label: t('navLabelExtended'),
            value: String(props.label || ''),
            placeholder: t('navCreate'),
            onChange: (label) => commit({ label })
        }),
        ColorEditor({
            stateKey: 'nav.fab.bgColor',
            label: t('weBackground'),
            value: background,
            onChange: (backgroundColor) => commit({ backgroundColor }, ['backgroundColor'])
        }),
        ColorEditor({
            stateKey: 'nav.fab.foregroundColor',
            label: t('navIconText'),
            value: foreground,
            onChange: (foregroundColor) => commit({ foregroundColor }, ['foregroundColor'])
        }),
        switchRow({
            label: t('navExtended'),
            value: props.extended === true,
            onChange: () => commit({ extended: !(props.extended === true) })
        }),
        switchRow({
            label: t('navMini'),
            value: props.mini === true,
            onChange: () => commit({ mini: !(props.mini === true) })
        }),
        selectRow({
            label: t('navElevation'),
            value: props.elevation ?? 4,
            options: [0, 1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: t('navLevel')(value) })),
            onChange: (value) => commit({ elevation: Number(value) })
        }),
        actionDropdown({
            stateKey: 'nav.fab.action',
            label: t('navAction'),
            value: actionValueFromProps(props),
            onChange: (value) => {
                const current = latestNode();
                setActiveChromeWidget('fab', updateNodeProps(current, applyActionToProps(current.props || {}, value)));
                refresh?. ();
            }
        })
    ] : []);
};

// Piezas de navegación del cuerpo: fuera del catálogo izquierdo, se crean
// aquí y aparecen listadas si ya están en la pantalla activa. Editar una
// abre Propiedades con el nodo seleccionado (su contenido vive en Datos);
// quitarla la borra del lienzo sin salir de este tab.
const NAV_PIECES = [
    { name: 'Tabs', icon: 'tab' },
    { name: 'Sidebar', icon: 'view_sidebar' },
    { name: 'NavigationRail', icon: 'side_navigation' },
    { name: 'Drawer', icon: 'menu_open' },
    { name: 'DrawerItem', icon: 'chevron_right' },
    { name: 'Menu', icon: 'menu' }
];
const NAV_PIECE_TYPES = new Set(['Tabs', 'Sidebar', 'CollapsibleSideBar', 'NavigationRail', 'Drawer', 'DrawerItem', 'Menu']);

const collectNavPieces = (nodes = [], found = []) => {
    for (const node of nodes || []) {
        if (!node || typeof node !== 'object') continue;
        if (NAV_PIECE_TYPES.has(String(node.type || node.name || ''))) found.push(node);
        collectNavPieces(node.children, found);
    }
    return found;
};

const NavPiecesEditor = ({ refresh, setCanvas, setSelectedId }) => {
    const pieces = collectNavPieces(getCanvasFor(getActiveScreen()));
    const selectedId = getSelectedId();
    const pieceLabel = (node) => {
        const title = node.props?.title || node.props?.label || node.props?.text;
        return title ? `${node.name || node.type} · ${title}` : String(node.name || node.type || '');
    };
    return sectionCard(t('navPiecesTitle'), t('navPiecesDesc'), null, [
        fieldLabel(t('navAddPiece')),
        Row({
            wrap: true,
            gap: 8,
            width: '100%',
            children: NAV_PIECES.map((piece) => Button({
                text: piece.name,
                icon: piece.icon,
                variant: 'outlined',
                height: 40,
                color: colors.primary,
                onPress: () => {
                    addComponentToCanvas(createNode({ name: piece.name, icon: piece.icon, family: 'Navigation' }));
                    refresh?. ();
                }
            }))
        }),
        fieldLabel(t('navOnScreen')),
        ...(pieces.length ? pieces.map((node) => Row({
            gap: 8,
            width: '100%',
            alignItems: 'center',
            justifyContent: 'space-between',
            children: [
                Text({
                    text: pieceLabel(node),
                    size: 14,
                    weight: node.id === selectedId ? 700 : 500,
                    color: node.id === selectedId ? colors.primary : colors.text,
                    flex: 1,
                    lineClamp: 1,
                    overflow: 'hidden'
                }),
                Button({
                    text: t('navSelect'),
                    size: 'small',
                    variant: 'text',
                    height: 40,
                    color: colors.primary,
                    onPress: () => {
                        setSelectedId(node.id);
                        ( /** @type {any} */ (window)).__openWidgetEditor?. ();
                    }
                }),
                Button({
                    icon: 'close',
                    'aria-label': t('navRemove'),
                    size: 'small',
                    variant: 'text',
                    width: 40,
                    height: 40,
                    color: colors.dangerStrong,
                    onPress: () => {
                        setCanvas(removeNode(getCanvasFor(getActiveScreen()), node.id));
                        if (node.id === getSelectedId()) setSelectedId(null);
                        refresh?. ();
                    }
                })
            ]
        })) : [Text({ text: t('navNoneOnScreen'), size: 12, color: colors.textSecondary })])
    ]);
};

export const NavigationEditor = () => {
    const [, setCanvas] = useState('builder.canvas', []);
    const [, setSelectedId] = useState('builder.selected', null);
    const root = Container({ padding: 12, overflow: 'auto' });
    // FASE UX — al modificar un input NO se resetea el scroll ni se lleva
    // arriba: `mount` reconstruye, pero guardamos/restauramos scrollTop
    // (root + contenedor con scroll si lo hay) y, si el caller lo pide,
    // reabrimos la sección. Sin `window.scrollTo(0,0)`.
    const scrollHost = () => {
        if (root.scrollHeight > root.clientHeight + 1) return root;
        // `root` is a factory instance, but the walk goes up through plain
        // ancestors: the annotation is what lets `node` become an HTMLElement.
        /** @type {HTMLElement} */
        let node = root;
        while (node && node.parentElement) {
            node = node.parentElement;
            if (node.scrollHeight > node.clientHeight + 1) return node;
        }
        return root;
    };
    const savedScroll = { top: 0, host: null };
    const rememberScroll = () => {
        const host = scrollHost();
        savedScroll.host = host;
        savedScroll.top = host ? host.scrollTop : 0;
    };
    const restoreScroll = () => {
        const host = savedScroll.host || scrollHost();
        if (host) {
            host.scrollTop = savedScroll.top;
            // re-aplicar tras pintar
            queueMicrotask(() => { host.scrollTop = savedScroll.top; });
        }
    };
    const mount = () => {
        rememberScroll();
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
                            Text({ text: t('navTitle'), size: 14, weight: 700, color: colors.text }),
                            Text({
                                text: t('navIntro'),
                                size: 12,
                                color: colors.textSecondary
                            })
                        ]
                    })
                }),
                AppBarEditor(chrome, mount),
                BottomNavEditor(chrome, mount),
                DrawerEditor(chrome, mount),
                FabEditor(chrome, mount),
                NavPiecesEditor({ refresh: mount, setCanvas, setSelectedId })
            ]
        });
        root.replaceChildren(content);
        restoreScroll();
    };
    mount();
    return root;
};
