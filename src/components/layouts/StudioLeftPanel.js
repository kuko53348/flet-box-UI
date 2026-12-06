// components/layouts/StudioLeftPanel.js
// El panel izquierdo de escritorio: una barra de iconos estrecha (como la de
// un editor de diseño) y el panel que cambia según el icono elegido. En móvil
// no se usa: ahí todo vive en el drawer y el lienzo ocupa la pantalla.
import {
    Button,
    CodeViewer,
    Column,
    Container,
    DraggBox,
    DroppBox,
    Icon,
    Input,
    Row,
    Switch,
    Text,
    applySystemTheme,
    color,
    getAccent,
    getAccentSurfaces,
    listAccentRamps,
    registerAccent,
    setAccent,
    watchSystemTheme,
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
import { countNodes, reorderNode } from '../../database/widgetPreview.js';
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
    renameScreen,
    setNodeLocked
} from '../../database/projects/index.js';
import { applyContrast, isContrastHigh } from '../../database/themes.js';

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

// Reordenar desde Capas: soltar una fila sobre otra la mueve junto a ella.
const reorderLayer = (sourceId, targetId) => {
    const hook = useState('builder.canvas', []);
    const current = /** @type {any[]} */ (hook[0].valueOf() || []);
    hook[1](reorderNode(current, sourceId, targetId));
};

// Fila estilo M3E: asa de arrastre, icono del widget, nombre y candado.
// Soltar una fila sobre otra reordena; el candado bloquea el widget en el
// lienzo (sin arrastre ni selección) hasta desbloquearlo aquí.
const layerRow = (node, depth, selectedId) => {
    const locked = Boolean(node.props?._locked);
    const selected = node.id === selectedId;
    return Container({
        width: '100%',
        paddingLeft: depth * 16,
        child: DraggBox({
            group: 'studio.canvas',
            data: { id: node.id, name: node.name, icon: node.icon },
            cloneOnDrag: false,
            opacity: 0.4,
            dragBorderColor: colors.primary,
            dragOverlayColor: colors.primaryBg,
            child: DroppBox({
                acceptGroups: ['studio.canvas'],
                onDrop: (data) => {
                    if (data?.id && data.id !== node.id) reorderLayer(data.id, node.id);
                },
                width: '100%',
                padding: '0.125rem',
                boxSizing: 'border-box',
                cursor: 'pointer',
                onClick: () => selectNode(node),
                child: Container({
                    width: '100%',
                    height: 40,
                    bgColor: selected ? colors.primaryBg : colors.surface,
                    borderRadius: 12,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    children: [
                        Icon({ name: 'drag_indicator', size: 16, color: colors.textSecondary }),
                        Icon({
                            name: String(node.icon || (node.componentId ? 'widgets' : 'crop_square')),
                            size: 16,
                            color: colors.primary
                        }),
                        Text({
                            text: String(node.name || node.type || 'Widget'),
                            size: 12,
                            weight: 600,
                            color: colors.text,
                            overflow: 'hidden',
                            whiteSpace: 'nowrap',
                            flex: 1
                        }),
                        Button({
                            icon: locked ? 'lock' : 'lock_open',
                            variant: 'text',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 999,
                            color: colors.textSecondary,
                            'aria-label': locked ? 'Desbloquear' : 'Bloquear',
                            'aria-pressed': locked ? 'true' : 'false',
                            onPress: () => setNodeLocked(node.id, !locked)
                        })
                    ]
                })
            })
        })
    });
};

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
                width: '100%',
                height: 40,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                cursor: 'pointer',
                onClick: () => {
                    useState('builder.selected', null)[1](SCREEN_SELECTION_ID);
                    /** @type {any} */ (window).__openWidgetEditor?. ();
                },
                child: Container({
                    width: '100%',
                    height: 40,
                    bgColor: selectedId === SCREEN_SELECTION_ID ? colors.primaryBg : colors.surface,
                    borderRadius: 12,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    children: [
                        Icon({ name: 'smartphone', size: 16, color: colors.primary }),
                        Text({ text: `Pantalla · ${active?.name || ''}`, size: 12, weight: 600, color: colors.text, flex: 1 })
                    ]
                })
            }),
            ...(items.length ? rows : [Container({
                padding: 12,
                child: Text({ text: 'El lienzo está vacío. Arrastra un widget para verlo aquí.', size: 12, color: colors.textSecondary })
            })])
        ]
    });
};

let themeTab = 'palettes';
let customHex = '#6750a4';
let customInput = null;
let systemWatching = false;

// «Ambos» es el modo sistema del framework: sin tema guardado, la app sigue
// al sistema operativo y escucha sus cambios (applySystemTheme/watchSystemTheme).
const isSystemMode = () => {
    try {
        return typeof window !== 'undefined' && !window.localStorage.getItem('fletbox-theme');
    } catch {
        return false;
    }
};

const setSystemMode = ( /** @type {boolean} */on) => {
    if (typeof window === 'undefined') return;
    if (on) {
        window.localStorage.removeItem('fletbox-theme');
        if (!systemWatching) {
            systemWatching = true;
            watchSystemTheme();
        }
        applySystemTheme();
    } else {
        setTheme(getTheme() === 'dark' ? 'dark' : 'light');
    }
};

/** Fila del sistema de tema: icono, etiqueta, valor a la derecha y acción. */
const themeRow = ({ icon, label, value = '', valueIcon = '', onPress = null, children = [] }) => Container({
    width: '100%',
    height: 48,
    padding: '0 12px 0 8px',
    boxSizing: 'border-box',
    bgColor: colors.surface,
    borderRadius: 16,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...(onPress ? { cursor : 'pointer', onClick: onPress } : {}),
    children: [
        Icon({ name: icon, size: 20, color: colors.primary }),
        Text({ text: label, size: 14, weight: 600, color: colors.text, flex: 1 }),
        ...(value ? [Text({ text : value, size: 14, weight: 600, color: colors.primary })]: []),
        ...(valueIcon ? [Icon({ name : valueIcon, size: 18, color: colors.primary })]: []),
        ...children
    ]
});

const themePanel = (onRefresh = () => {}) => {
    const dark = getTheme() === 'dark';
    const system = isSystemMode();
    const highContrast = isContrastHigh();
    const ramps = listAccentRamps();

    const paletteRow = ( /** @type {{ id: string, label: string, light: string[], dark: string[] }} */accent) => {
        const selected = getAccent() === accent.id && getAccentSurfaces();
        const stops = (dark ? accent.dark : accent.light) || [];
        return Container({
            width: '100%',
            height: 48,
            padding: '0 12px 0 8px',
            boxSizing: 'border-box',
            bgColor: selected ? colors.primaryBg : colors.surface,
            borderRadius: 16,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            onClick: () => {
                setAccent(accent.id, { surfaces: true });
                onRefresh();
            },
            children: [
                Container({
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    gradient: `linear-gradient(90deg, ${stops[0] || colors.primary} 50%, ${stops[stops.length - 1] || colors.secondary} 50%)`
                }),
                Text({ text: accent.label, size: 14, weight: 600, color: colors.text, flex: 1 }),
                Container({
                    display: 'flex',
                    flexDirection: 'row',
                    gap: 4,
                    children: stops.slice(0, 4).map((stop) => Container({
                        width: 12,
                        height: 12,
                        borderRadius: 999,
                        bgColor: stop
                    }))
                })
            ]
        });
    };

    const applyCustom = () => {
        const raw = String(customInput?.getValue?. () || customHex || '').trim();
        const hex = raw.startsWith('#') ? raw : `#${raw}`;
        if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
            SnackBar({ message: 'Escribe un color hexadecimal como #6750a4', type: 'error' }).show();
            return;
        }
        customHex = hex;
        registerAccent({ id: 'custom', label: 'Personalizado', light: hex, dark: color(hex).lighten(25).hex() });
        setAccent('custom', { surfaces: true });
        onRefresh();
    };

    const customSection = Column({
        gap: 8,
        alignItems: 'stretch',
        children: [
            Text({ text: 'Color principal', size: 14, weight: 600, color: colors.text }),
            Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Container({
                        width: 40,
                        height: 40,
                        borderRadius: 999,
                        border: `1px solid ${colors.border}`,
                        bgColor: /^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : colors.surface
                    }),
                    Container({
                        flex: 1,
                        minWidth: 0,
                        child: Input({
                            value: customHex,
                            placeholder: '#6750a4',
                            iconLeft: 'palette',
                            fullWidth: true,
                            borderRadius: 999,
                            ref: (instance) => { customInput = instance; },
                            onEnter: applyCustom
                        })
                    }),
                    Button({
                        icon: 'check',
                        variant: 'filled',
                        width: 40,
                        height: 40,
                        padding: 0,
                        borderRadius: 999,
                        'aria-label': 'Aplicar color',
                        onPress: applyCustom
                    })
                ]
            }),
            Text({
                text: 'Se registra como acento personalizado y se aplica al instante.',
                size: 12,
                color: colors.textSecondary
            })
        ]
    });

    return Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            themeRow({
                icon: dark ? 'dark_mode' : 'light_mode',
                label: 'Brillo',
                value: dark ? 'Oscuro' : 'Claro',
                valueIcon: 'swap_horiz',
                onPress: () => {
                    setTheme(dark ? 'light' : 'dark');
                    onRefresh();
                }
            }),
            themeRow({
                icon: 'schedule',
                label: '',
                children: [Switch({
                    label: 'Ambos',
                    value: system,
                    activeColor: colors.primary,
                    onPress: (enabled) => {
                        setSystemMode(Boolean(enabled));
                        onRefresh();
                    }
                })]
            }),
            themeRow({
                icon: 'contrast',
                label: 'Contraste',
                value: highContrast ? 'Alto' : 'Estándar',
                valueIcon: 'chevron_right',
                onPress: () => {
                    applyContrast(!highContrast);
                    onRefresh();
                }
            }),
            Row({
                gap: 8,
                width: '100%',
                children: [
                    Container({
                        flex: 1,
                        child: Button({
                            text: 'Paletas',
                            icon: 'palette',
                            variant: themeTab === 'palettes' ? 'filled' : 'outlined',
                            width: '100%',
                            height: 40,
                            borderRadius: 999,
                            onPress: () => {
                                themeTab = 'palettes';
                                onRefresh();
                            }
                        })
                    }),
                    Container({
                        flex: 1,
                        child: Button({
                            text: 'Personalizado',
                            icon: 'colorize',
                            variant: themeTab === 'custom' ? 'filled' : 'outlined',
                            width: '100%',
                            height: 40,
                            borderRadius: 999,
                            onPress: () => {
                                themeTab = 'custom';
                                onRefresh();
                            }
                        })
                    })
                ]
            }),
            ...(themeTab === 'custom' ? [customSection] : ramps.map(paletteRow)),
            themeRow({
                icon: 'wallpaper',
                label: '',
                children: [Switch({ label: 'Color dinámico', value: false, disabled: true })]
            }),
            Text({
                text: 'En web no hay fondo de pantalla del que tomar colores: las paletas de arriba actúan como respaldo.',
                size: 12,
                color: colors.textSecondary
            })
        ]
    });
};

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
            child: themePanel(onRefresh)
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
