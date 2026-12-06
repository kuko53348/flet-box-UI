// components/layouts/StudioLeftPanel.js
// El panel izquierdo de escritorio: una barra de iconos estrecha (como la de
// un editor de diseño) y el panel que cambia según el icono elegido. En móvil
// no se usa: ahí todo vive en el drawer y el lienzo ocupa la pantalla.
import {
    Button,
    CodeViewer,
    Column,
    Container,
    Icon,
    Input,
    Row,
    Switch,
    Text,
    ThemePicker,
    Tooltip,
    clipboard,
    colors,
    getTheme,
    goTo,
    setTheme,
    SnackBar,
    toggleTheme,
    useState
} from 'flet-box';
import { WidgetCatalog } from './WidgetCatalog.js';
import { SidePanel } from './SidePanel.js';
import { getCodeModal } from './CodeModal.js';
import { openStudioModal } from './studioModals.js';
import { countNodes } from '../../database/widgetPreview.js';
import { projectPrompt } from '../../database/projects/prompt.js';
import { exportProjectZip } from '../../database/projects/projectExport.js';
import {
    SCREEN_SELECTION_ID,
    addScreen,
    deleteScreen,
    getActiveProject,
    getActiveScreen,
    getCanvasFor,
    getScreens,
    getSelectedId,
    openScreen,
    renameScreen
} from '../../database/projects/index.js';

let renamingScreen = false;
let renameInput = null;

const RAIL_WIDTH = 56;
const PANEL_WIDTH = 320;
const CHROME_TYPES = ['AppBar', 'BottomNavigation', 'NavigationBar', 'NavigationRail', 'NavigationDrawer', 'Drawer', 'FloatingActionButton'];

// Cada icono de la barra es un modo del panel. La clave es el texto del tooltip.
const MODES = [
    { id: 'screens', icon: 'grid_view', label: 'Pantallas' },
    { id: 'widgets', icon: 'add_box', label: 'Widgets' },
    { id: 'layers', icon: 'layers', label: 'Capas' },
    { id: 'theme', icon: 'palette', label: 'Tema' },
    { id: 'ai', icon: 'auto_awesome', label: 'Prompt IA' },
    { id: 'export', icon: 'translate', label: 'Exportar' }
];

const railButton = (icon, label, active, onPress) => Tooltip({
    text: label,
    position: 'right',
    child: Button({
        icon: icon,
        'aria-label': label,
        variant: 'text',
        width: 40,
        height: 40,
        minWidth: 40,
        padding: 0,
        borderRadius: 12,
        bgColor: active ? colors.primaryBg : 'transparent',
        color: active ? colors.primary : colors.textSecondary,
        onPress: onPress
    })
});

const railDivider = () => Container({
    width: 24,
    height: 1,
    margin: '8px 0',
    backgroundColor: colors.border
});

const selectNode = (node) => {
    useState('builder.selected', null)[1](node.id);
    const win = /** @type {any} */ (window);
    if (CHROME_TYPES.includes(String(node?.type || node?.name || ''))) win.__openNavigationEditor?. ();
    else win.__openWidgetEditor?. ();
};

const screenRow = (screen, activeId, isRoot) => Container({
    width: '100%',
    padding: 8,
    gap: 8,
    borderRadius: 8,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    cursor: 'pointer',
    bgColor: screen.id === activeId ? colors.primaryBg : colors.card,
    border: `1px solid ${screen.id === activeId ? colors.primary : colors.border}`,
    onClick: () => openScreen(screen.id),
    children: [
        Icon({
            name: screen.id === activeId ? 'smartphone' : 'desktop_windows',
            size: 18,
            color: screen.id === activeId ? colors.primary : colors.textSecondary
        }),
        Column({
            flex: 1,
            minWidth: 0,
            gap: 4,
            alignItems: 'stretch',
            children: [
                Text({
                    text: screen.name,
                    size: 12,
                    weight: 600,
                    color: colors.text,
                    overflow: 'hidden',
                    whiteSpace: 'nowrap'
                }),
                Text({ text: `${countNodes(getCanvasFor(screen))} widgets`, size: 12, color: colors.textSecondary })
            ]
        }),
        isRoot
            ? Text({ text : 'Root', size: 12, weight: 600, color: colors.primary })
            : Icon({ name: 'chevron_right', size: 16, color: colors.textSecondary })
    ]
});

const screensPanel = (onRefresh = () => {}) => {
    const project = getActiveProject();
    const screens = getScreens();
    const active = getActiveScreen();
    const saveRename = () => {
        const name = String(renameInput?.getValue?. () || '').trim();
        if (active && name) renameScreen(active.id, name);
        renamingScreen = false;
        onRefresh();
    };
    return Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Container({
                padding: 12,
                borderRadius: 12,
                backgroundColor: colors.primaryBg,
                child: Column({
                    gap: 4,
                    alignItems: 'stretch',
                    children: [
                        Text({ text: project.name, size: 14, weight: 600, color: colors.text }),
                        Text({ text: `${screens.length} pantalla(s) en este proyecto`, size: 12, color: colors.textSecondary })
                    ]
                })
            }),
            ...screens.map((screen, index) => screenRow(screen, active?.id || '', index === 0)),
            Button({
                text: 'Nueva pantalla',
                iconLeft: 'add',
                width: '100%',
                onPress: () => addScreen()
            }),
            // La root no se borra: es la ruta "/" de la app exportada. Las demás
            // sí, y el botón actúa sobre la pantalla abierta.
            Tooltip({
                text: 'La pantalla root no se elimina',
                disabled: Boolean(active) && active.id !== screens[0]?.id,
                child: Button({
                    text: 'Eliminar pantalla',
                    iconLeft: 'delete',
                    variant: 'outlined',
                    width: '100%',
                    color: colors.dangerStrong,
                    disabled: !active || active.id === screens[0]?.id,
                    onPress: () => active && deleteScreen(active.id)
                })
            }),
            renamingScreen
                ? Row({
                    gap : 8,
                    alignItems: 'center',
                    children: [
                        Container({
                            flex: 1,
                            minWidth: 0,
                            child: Input({
                                value: active?.name || '',
                                placeholder: 'Nombre de la pantalla',
                                borderRadius: 8,
                                fullWidth: true,
                                ref: (instance) => {
                                    renameInput = instance;
                                    // Selecciona el nombre actual para que
                                    // escribir lo reemplace, no lo alargue.
                                    queueMicrotask(() => {
                                        instance.focus?. ();
                                        const field = instance.querySelector?. ('input');
                                        if (field instanceof HTMLInputElement) field.select();
                                    });
                                },
                                onEnter: saveRename
                            })
                        }),
                        Button({
                            icon: 'check',
                            'aria-label': 'Guardar nombre',
                            variant: 'outlined',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 8,
                            onPress: saveRename
                        }),
                        Button({
                            icon: 'close',
                            'aria-label': 'Cancelar',
                            variant: 'text',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 8,
                            onPress: () => {
                                renamingScreen = false;
                                onRefresh();
                            }
                        })
                    ]
                })
                : Button({
                    text: 'Renombrar pantalla',
                    iconLeft: 'edit',
                    variant: 'text',
                    width: '100%',
                    disabled: !active,
                    onPress: () => {
                        renamingScreen = true;
                        onRefresh();
                    }
                }),
            Button({
                text: 'Todos los proyectos',
                iconLeft: 'folder_open',
                variant: 'text',
                width: '100%',
                onPress: () => goTo('/projects')
            })
        ]
    });
};

const layerRow = (node, depth, selectedId) => Container({
    width: '100%',
    padding: 4,
    paddingLeft: 8 + depth * 12,
    gap: 8,
    borderRadius: 8,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    cursor: 'pointer',
    bgColor: node.id === selectedId ? colors.primaryBg : 'transparent',
    onClick: () => selectNode(node),
    children: [
        Icon({
            name: String(node.icon || (node.componentId ? 'widgets' : 'crop_square')),
            size: 16,
            color: node.id === selectedId ? colors.primary : colors.textSecondary
        }),
        Text({
            text: String(node.name || node.type || 'Widget'),
            size: 12,
            weight: node.id === selectedId ? 600 : 400,
            color: node.id === selectedId ? colors.primary : colors.text,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            flex: 1
        })
    ]
});

const layersPanel = () => {
    const canvas = /** @type {any[]} */ (useState('builder.canvas', [])[0].valueOf() || []);
    const items = Array.isArray(canvas) ? canvas : [];
    const selectedId = getSelectedId();
    const active = getActiveScreen();
    const rows = [];
    const walk = (nodes, depth) => {
        for (const node of nodes || []) {
            rows.push(layerRow(node, depth, selectedId));
            if (Array.isArray(node.children) && node.children.length) walk(node.children, depth + 1);
        }
    };
    walk(items, 0);
    return Column({
        gap: 4,
        alignItems: 'stretch',
        children: [
            Container({
                padding: 8,
                gap: 8,
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                cursor: 'pointer',
                bgColor: selectedId === SCREEN_SELECTION_ID ? colors.primaryBg : colors.surface,
                border: `1px solid ${colors.border}`,
                onClick: () => {
                    useState('builder.selected', null)[1](SCREEN_SELECTION_ID);
                    /** @type {any} */ (window).__openWidgetEditor?. ();
                },
                children: [
                    Icon({ name: 'smartphone', size: 16, color: colors.textSecondary }),
                    Text({ text: `Pantalla · ${active?.name || ''}`, size: 12, weight: 600, color: colors.text })
                ]
            }),
            ...(items.length ? rows : [Container({
                padding: 12,
                child: Text({ text: 'El lienzo está vacío. Arrastra un widget para verlo aquí.', size: 12, color: colors.textSecondary })
            })])
        ]
    });
};

const themePanel = () => Column({
    gap: 16,
    alignItems: 'stretch',
    children: [
        Switch({
            label: 'Modo oscuro',
            value: getTheme() === 'dark',
            activeColor: colors.primary,
            onPress: (enabled) => setTheme(enabled ? 'dark' : 'light')
        }),
        ThemePicker({ surfaces: true, showLabels: true, label: 'Acento / paleta' })
    ]
});

const aiPanel = () => {
    const prompt = projectPrompt(getActiveProject());
    return Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Text({
                text: 'El proyecto descrito como prompt: pantallas, widgets, acciones, datos y reglas de FletBox. Cópialo en la IA que uses.',
                size: 12,
                color: colors.textSecondary
            }),
            CodeViewer({
                code: prompt,
                showHeader: false,
                showLineNumbers: false,
                fontSize: 12,
                maxHeight: 260,
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 8
            }),
            Button({
                text: 'Copiar prompt',
                iconLeft: 'content_copy',
                width: '100%',
                onPress: () => clipboard.copy(prompt)
            }),
            Button({
                text: 'Abrir Prompt IA',
                iconLeft: 'auto_awesome',
                variant: 'outlined',
                width: '100%',
                onPress: () => { getCodeModal(5); openStudioModal('code'); }
            })
        ]
    });
};

const exportPanel = () => Column({
    gap: 8,
    alignItems: 'stretch',
    children: [
        Text({
            text: 'Traduce el proyecto al marco que necesites o descárgalo completo.',
            size: 12,
            color: colors.textSecondary
        }),
        Button({ text: 'App FletBox', iconLeft: 'code', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(0); openStudioModal('code'); } }),
        Button({ text: 'Pantalla actual', iconLeft: 'smartphone', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(1); openStudioModal('code'); } }),
        Button({ text: 'Flet', iconLeft: 'translate', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(2); openStudioModal('code'); } }),
        Button({ text: 'Flutter', iconLeft: 'phone_android', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(3); openStudioModal('code'); } }),
        Button({ text: 'React', iconLeft: 'auto_fix_high', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(4); openStudioModal('code'); } }),
        Button({
            text: 'Descargar proyecto (.zip)',
            iconLeft: 'download',
            width: '100%',
            onPress: () => {
                exportProjectZip(getActiveProject())
                    .then(() => SnackBar({ message: 'Proyecto descargado en ZIP.', type: 'success' }).show())
                    .catch ((error) => SnackBar({ message: error?.message || 'No se pudo exportar el proyecto.', type: 'error' }).show());
            }
        })
    ]
});

const panelFor = (mode, onRefresh = () => {}) => {
    if (mode === 'screens') {
        return {
            title: 'Pantallas',
            subtitle: Text({ text: 'Cada pantalla guarda su propio lienzo', size: 12, color: colors.textSecondary }),
            footer: 'Abre una para trabajar en ella',
            child: screensPanel(onRefresh)
        };
    }
    if (mode === 'layers') {
        return {
            title: 'Capas',
            subtitle: Text({ text: 'Elige un widget del árbol', size: 12, color: colors.textSecondary }),
            footer: 'Se selecciona en el lienzo y el inspector',
            child: layersPanel()
        };
    }
    if (mode === 'theme') {
        return {
            title: 'Tema',
            subtitle: Text({ text: 'Colores y apariencia de la app', size: 12, color: colors.textSecondary }),
            footer: 'Se aplica al lienzo y al export',
            child: themePanel()
        };
    }
    if (mode === 'ai') {
        return {
            title: 'Prompt IA',
            subtitle: Text({ text: 'Tu proyecto listo para una IA', size: 12, color: colors.textSecondary }),
            footer: 'Se regenera con cada cambio',
            child: aiPanel()
        };
    }
    if (mode === 'export') {
        return {
            title: 'Exportar',
            subtitle: Text({ text: 'Código y proyecto completo', size: 12, color: colors.textSecondary }),
            footer: 'Mismo código que produce el CLI',
            child: exportPanel()
        };
    }
    return null;
};

/**
 * El panel izquierdo de escritorio: barra de iconos + panel del modo activo.
 * @returns {HTMLElement}
 */
export const StudioLeftPanel = () => {
    let mode = 'widgets';
    let query = '';

    const railHost = Container({ width: RAIL_WIDTH, minWidth: RAIL_WIDTH, height: '100%' });
    const panelHost = Container({ flex: 1, minWidth: 0, height: '100%', overflow: 'hidden' });

    const renderRail = () => {
        const isDark = getTheme() === 'dark';
        railHost.replaceChildren(Column({
            width: '100%',
            height: '100%',
            padding: 8,
            gap: 4,
            alignItems: 'center',
            justifyContent: 'flex-start',
            backgroundColor: colors.surface,
            borderRight: `1px solid ${colors.border}`,
            overflowY: 'auto',
            children: [
                Tooltip({
                    text: 'Lienzo',
                    position: 'right',
                    child: Button({
                        icon: 'widgets',
                        'aria-label': 'Lienzo',
                        variant: 'text',
                        width: 40,
                        height: 40,
                        minWidth: 40,
                        padding: 0,
                        borderRadius: 12,
                        color: colors.primary,
                        onPress: () => goTo('/home')
                    })
                }),
                railDivider(),
                ...MODES.map((entry) => railButton(entry.icon, entry.label, mode === entry.id, () => setMode(entry.id))),
                railDivider(),
                railButton('storefront', 'Marketplace', false, () => goTo('/marketplace')),
                railButton('code', 'Ver código', false, () => { getCodeModal(0); openStudioModal('code'); }),
                railButton('info', 'Acerca de', false, () => goTo('/about')),
                railButton('settings', 'Configuración', false, () => goTo('/settings')),
                railButton(isDark ? 'light_mode' : 'dark_mode', isDark ? 'Tema claro' : 'Tema oscuro', false, () => {
                    toggleTheme();
                    renderRail();
                })
            ]
        }));
    };

    const renderPanel = () => {
        if (mode === 'widgets') {
            const catalogHost = Container({ width: '100%', height: '100%', overflow: 'auto' });
            const renderCatalog = () => catalogHost.replaceChildren(WidgetCatalog({ query }));
            renderCatalog();
            const search = Input({
                placeholder: 'Search widgets',
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8,
                onChange: (value) => {
                    query = String(value || '');
                    renderCatalog();
                }
            });
            panelHost.replaceChildren(Container({
                width: PANEL_WIDTH,
                height: '100%',
                child: SidePanel({
                    title: 'Widgets',
                    subtitle: search,
                    footer: '60 widgets · arrastra al teléfono',
                    child: catalogHost
                })
            }));
            return;
        }
        const config = panelFor(mode, renderPanel);
        if (!config) return;
        panelHost.replaceChildren(Container({
            width: PANEL_WIDTH,
            height: '100%',
            child: SidePanel({
                title: config.title,
                subtitle: config.subtitle,
                footer: config.footer,
                child: Container({ padding: 16, child: config.child })
            })
        }));
    };

    const setMode = (next) => {
        mode = next;
        renderRail();
        renderPanel();
    };

    // Los paneles de pantallas y capas leen el proyecto vivo: al cambiar el
    // lienzo o la selección se vuelven a dibujar, sin tocar el resto del panel.
    const refreshLive = () => {
        if (mode === 'screens' || mode === 'layers') renderPanel();
    };
    useState('builder.canvas', [])[2](refreshLive);
    useState('builder.projects', [])[2](refreshLive);
    useState('builder.activeProject', '')[2](refreshLive);
    useState('builder.selected', null)[2](refreshLive);

    renderRail();
    renderPanel();

    return Row({
        width: '100%',
        height: '100%',
        alignItems: 'stretch',
        gap: 0,
        children: [railHost, panelHost]
    });
};

export default StudioLeftPanel;
