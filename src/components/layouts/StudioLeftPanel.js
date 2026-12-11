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
    Text,
    Tooltip,
    clipboard,
    colors,
    getTheme,
    goTo,
    setTheme,
    SnackBar,
    toggleTheme,
    ThemeSystem,
    Menu,
    useState
} from 'flet-box';
import { rememberInspector, restoreInspector } from './inspectorScroll.js';
import { WidgetCatalog } from './WidgetCatalog.js';
import { SidePanel } from './SidePanel.js';
import { getCodeModal } from './CodeModal.js';
import { openStudioModal } from './studioModals.js';
import { countNodes, duplicateNode, removeNode, reorderNode } from '../../database/widgetPreview.js';
import { recordUndo } from '../../database/projects/history.js';
import { confirmAction } from './ConfirmDialog.js';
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
    saveNow,
    setNodeLocked
} from '../../database/projects/index.js';
import { t } from '../../database/i18n.js';
import { LANGUAGES, getLanguage, setLanguage } from '../../database/language.js';
import { getGithubRepo } from '../../database/supportLinks.js';

let renamingScreen = false;
let renameInput = null;

const RAIL_WIDTH = 56;
const PANEL_WIDTH = 320;
const CHROME_TYPES = ['AppBar', 'BottomNavigation', 'NavigationBar', 'NavigationRail', 'NavigationDrawer', 'Drawer', 'FloatingActionButton', 'Tabs', 'Sidebar', 'CollapsibleSideBar', 'DrawerItem', 'Menu'];

// Cada icono de la barra es un modo del panel. La clave es el texto del tooltip.
const MODES = [
    { id: 'screens', icon: 'grid_view', label: t('screens') },
    { id: 'widgets', icon: 'add_box', label: 'Widgets' },
    { id: 'layers', icon: 'layers', label: t('layers') },
    { id: 'theme', icon: 'palette', label: t('theme') },
    { id: 'ai', icon: 'auto_awesome', label: t('aiPrompt') },
    { id: 'export', icon: 'ios_share', label: t('export') }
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

// Guardado manual: sin cambios pendientes el botón descansa; con cambios va
// resaltado (fondo primaryBg) y el tooltip lo dice. En el rail es el icono;
// con `full: true`, un botón ancho con etiqueta para paneles y drawers.
export const saveProjectButton = ({ full = false } = {}) => {
    const dirty = Boolean(useState('builder.dirty', false)[0].valueOf());
    const onPress = async() => {
        const ok = await saveNow();
        SnackBar({ message: ok ? t('projectSaved') : t('saveError'), type: ok ? 'success' : 'error' }).show();
    };
    if (!full) {
        return Tooltip({
            text: dirty ? `${t('saveProject')} — ${t('unsavedChanges')}` : t('saveProject'),
            position: 'right',
            child: Button({
                icon: 'save',
                'aria-label': t('saveProject'),
                variant: 'text',
                width: 40,
                height: 40,
                minWidth: 40,
                padding: 0,
                borderRadius: 12,
                bgColor: dirty ? colors.primaryBg : 'transparent',
                color: dirty ? colors.primary : colors.textSecondary,
                onPress
            })
        });
    }
    return Button({
        text: dirty ? `${t('saveProject')} •` : t('saveProject'),
        iconLeft: 'save',
        ...(dirty ? {} : { variant: 'outlined' }),
        width: '100%',
        onPress
    });
};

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
            ? Text({ text: 'Root', size: 12, weight: 600, color: colors.primary })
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
                        Text({ text: t('screensCount')(screens.length), size: 12, color: colors.textSecondary })
                    ]
                })
            }),
            ...screens.map((screen, index) => screenRow(screen, active?.id || '', index === 0)),
            Button({
                text: t('newScreen'),
                iconLeft: 'add',
                width: '100%',
                onPress: () => addScreen()
            }),
            // La root no se borra: es la ruta "/" de la app exportada. Las demás
            // sí, y el botón actúa sobre la pantalla abierta.
            Tooltip({
                text: t('rootTooltip'),
                disabled: Boolean(active) && active.id !== screens[0]?.id,
                child: Button({
                    text: t('deleteScreen'),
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
                    gap: 8,
                    alignItems: 'center',
                    children: [
                        Container({
                            flex: 1,
                            minWidth: 0,
                            child: Input({
                                value: active?.name || '',
                                placeholder: t('screenNamePlaceholder'),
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
                            'aria-label': t('saveName'),
                            variant: 'outlined',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 8,
                            onPress: saveRename
                        }),
                        Button({
                            icon: 'close',
                            'aria-label': t('cancel'),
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
                    text: t('renameScreen'),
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
                text: t('allProjects'),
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
    recordUndo(current);
    hook[1](reorderNode(current, sourceId, targetId));
};

const duplicateLayerNode = (nodeId) => {
    const hook = useState('builder.canvas', []);
    const current = /** @type {any[]} */ (hook[0].valueOf() || []);
    recordUndo(current);
    hook[1](duplicateNode(current, nodeId));
};

const deleteLayerNode = (nodeId) => {
    confirmAction({
        key: 'delete-layer',
        title: 'Eliminar widget',
        message: 'Se eliminará este widget y todo su contenido.',
        confirmText: 'Eliminar',
        cancelText: 'Cancelar',
        variant: 'danger',
        onConfirm: () => {
            const hook = useState('builder.canvas', []);
            const current = /** @type {any[]} */ (hook[0].valueOf() || []);
            recordUndo(current);
            hook[1](removeNode(current, nodeId));
            const selHook = useState('builder.selected', null);
            if (String(selHook[0].valueOf() || '') === nodeId) selHook[1](null);
        }
    });
};

const toggleLayerVisible = ( /** @type {any} */node) => {
    const hook = useState('builder.canvas', []);
    const current = /** @type {any[]} */ (hook[0].valueOf() || []);
    recordUndo(current);
    const nextVisible = node.props?.visible === false;
    const patch = ( /** @type {any[]} */nodes) => (nodes || []).map((item) =>
        item.id === node.id
            ? { ...item, props: { ...(item.props || {}), visible: nextVisible } }
            : { ...item, children: patch(item.children || []) });
    hook[1](patch(current));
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
                            'aria-label': locked ? t('unlock') : t('lock'),
                            'aria-pressed': locked ? 'true' : 'false',
                            onPress: () => setNodeLocked(node.id, !locked)
                        }),
                        Button({
                            icon: node.props?.visible === false ? 'visibility_off' : 'visibility',
                            variant: 'text',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 999,
                            color: colors.textSecondary,
                            'aria-label': node.props?.visible === false ? 'Mostrar' : 'Ocultar',
                            'aria-pressed': node.props?.visible === false ? 'false' : 'true',
                            onPress: () => toggleLayerVisible(node)
                        }),
                        Button({
                            icon: 'content_copy',
                            variant: 'text',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 999,
                            color: colors.textSecondary,
                            'aria-label': 'Duplicar',
                            onPress: () => duplicateLayerNode(node.id)
                        }),
                        Button({
                            icon: 'delete',
                            variant: 'text',
                            width: 40,
                            height: 40,
                            padding: 0,
                            borderRadius: 999,
                            color: colors.dangerStrong,
                            'aria-label': 'Eliminar',
                            onPress: () => deleteLayerNode(node.id)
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
                        Text({ text: `${t('screenWord')} · ${active?.name || ''}`, size: 12, weight: 600, color: colors.text, flex: 1 })
                    ]
                })
            }),
            ...(items.length ? rows : [Container({
                padding: 12,
                child: Text({ text: t('emptyCanvas'), size: 12, color: colors.textSecondary })
            })])
        ]
    });
};

const themePanel = (onRefresh = () => {}) => ThemeSystem({
    labels: {
        brightness: t('thBrightness'), both: t('thBoth'), contrast: t('thContrast'),
        standard: t('thStandard'), high: t('thHigh'), light: t('thLight'), dark: t('thDark'),
        palettes: t('thPalettes'), custom: t('thCustom'), primaryColor: t('thPrimaryColor'),
        applyColor: t('thApplyColor'), customHint: t('thCustomHint'), customName: t('thCustomName'),
        dynamic: t('thDynamic'), dynamicHint: t('thDynamicHint')
    },
    onChange: onRefresh
});

const aiPanel = () => {
    const prompt = projectPrompt(getActiveProject());
    return Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Text({
                text: t('aiIntro'),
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
                text: t('copyPrompt'),
                iconLeft: 'content_copy',
                width: '100%',
                onPress: () => clipboard.copy(prompt)
            }),
            Button({
                text: t('openPromptIa'),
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
            text: t('exportIntro'),
            size: 12,
            color: colors.textSecondary
        }),
        Button({ text: 'App FletBox', iconLeft: 'code', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(0); openStudioModal('code'); } }),
        Button({ text: t('currentScreen'), iconLeft: 'smartphone', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(1); openStudioModal('code'); } }),
        Button({ text: 'Flet', iconLeft: 'translate', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(2); openStudioModal('code'); } }),
        Button({ text: 'Flutter', iconLeft: 'phone_android', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(3); openStudioModal('code'); } }),
        Button({ text: 'React', iconLeft: 'auto_fix_high', variant: 'outlined', width: '100%', onPress: () => { getCodeModal(4); openStudioModal('code'); } }),
        Button({
            text: t('downloadZip'),
            iconLeft: 'download',
            width: '100%',
            onPress: () => {
                exportProjectZip(getActiveProject())
                    .then(() => SnackBar({ message: t('zipDone'), type: 'success' }).show())
                    .catch ((error) => SnackBar({ message: error?.message || t('zipError'), type: 'error' }).show());
            }
        })
    ]
});

const panelFor = (mode, onRefresh = () => {}) => {
    if (mode === 'screens') {
        return {
            title: t('screens'),
            subtitle: Text({ text: t('screensSubtitle'), size: 12, color: colors.textSecondary }),
            footer: t('screensFooter'),
            child: screensPanel(onRefresh)
        };
    }
    if (mode === 'layers') {
        return {
            title: t('layers'),
            subtitle: Text({ text: t('layersSubtitle'), size: 12, color: colors.textSecondary }),
            footer: t('layersFooter'),
            child: layersPanel()
        };
    }
    if (mode === 'theme') {
        return {
            title: t('theme'),
            subtitle: Text({ text: t('themeSubtitle'), size: 12, color: colors.textSecondary }),
            footer: t('themeFooter'),
            child: themePanel(onRefresh)
        };
    }
    if (mode === 'ai') {
        return {
            title: t('aiPrompt'),
            subtitle: Text({ text: t('aiSubtitle'), size: 12, color: colors.textSecondary }),
            footer: t('aiFooter'),
            child: aiPanel()
        };
    }
    if (mode === 'export') {
        return {
            title: t('export'),
            subtitle: Text({ text: t('exportSubtitle'), size: 12, color: colors.textSecondary }),
            footer: t('exportFooter'),
            child: exportPanel()
        };
    }
    return null;
};

/**
 * El panel izquierdo de escritorio: barra de iconos + panel del modo activo.
 * @returns {HTMLElement}
 */
// El panel se reconstruye al cambiar de tema (el Scaffold lo vuelve a
// llamar), así que el modo y la búsqueda viven fuera de la instancia.
let studioPanelMode = 'widgets';
let studioWidgetQuery = '';

export const StudioLeftPanel = () => {
    let mode = studioPanelMode;
    let query = studioWidgetQuery;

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
                    text: t('canvas'),
                    position: 'right',
                    child: Button({
                        icon: 'widgets',
                        'aria-label': t('canvas'),
                        variant: 'filled',
                        width: 40,
                        height: 40,
                        minWidth: 40,
                        padding: 0,
                        borderRadius: 12,
                        bgColor: colors.primary,
                        color: colors.onPrimary,
                        onPress: () => goTo('/home')
                    })
                }),
                saveProjectButton(),
                railDivider(),
                ...MODES.map((entry) => railButton(entry.icon, entry.label, mode === entry.id, () => setMode(entry.id))),
                railDivider(),
                railButton('storefront', 'Marketplace', false, () => goTo('/marketplace')),
                railButton('dashboard', t('tplTemplatesWord'), false, () => goTo('/templates')),
                railButton('terminal', t('viewCode'), false, () => { getCodeModal(0); openStudioModal('code'); }),
                railButton('info', t('about'), false, () => goTo('/about')),
                railButton('settings', t('settings'), false, () => goTo('/settings')),
                railButton(isDark ? 'light_mode' : 'dark_mode', isDark ? t('lightTheme') : t('darkTheme'), false, () => {
                    toggleTheme();
                    renderRail();
                }),
                Container({ flex: 1 }),
                Tooltip({
                    text: t('language'),
                    position: 'right',
                    child: Menu({
                        icon: 'translate',
                        label: t('language'),
                        align: 'start',
                        items: LANGUAGES.map((language) => ({
                            text: language.label,
                            icon: language.code === getLanguage() ? 'check' : undefined,
                            onPress: () => {
                                setLanguage(language.code);
                                if (typeof window !== 'undefined') window.location.reload();
                            }
                        }))
                    })
                }),
                railButton('code', 'GitHub', false, () => {
                    if (typeof window !== 'undefined') window.open(`https://github.com/${getGithubRepo()}`, '_blank', 'noopener');
                }),

            ]
        }));
    };

    const renderPanel = () => {
        rememberInspector();
        if (mode === 'widgets') {
            const catalogHost = Container({ width: '100%', height: '100%', overflow: 'auto' });
            const renderCatalog = () => {
                // Síncrono: replaceChildren vacía el host y el navegador pone
                // el scroll a 0; se devuelve antes del paint (sin tembleque).
                const top = catalogHost.scrollTop;
                catalogHost.replaceChildren(WidgetCatalog({ query }));
                catalogHost.scrollTop = top;
                restoreInspector();
            };
            renderCatalog();
            const search = Input({
                placeholder: t('searchWidgets'),
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8,
                onChange: (value) => {
                    query = String(value || '');
                    studioWidgetQuery = query;
                    renderCatalog();
                }
            });
            panelHost.replaceChildren(Container({
                width: PANEL_WIDTH,
                height: '100%',
                child: SidePanel({
                    title: 'Widgets',
                    subtitle: search,
                    footer: t('widgetsFooter'),
                    child: catalogHost
                })
            }));
            restoreInspector();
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
        restoreInspector();
    };

    const setMode = (next) => {
        mode = next;
        studioPanelMode = next;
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
    // El botón Guardar del rail refleja si hay cambios sin guardar.
    useState('builder.dirty', false)[2](() => renderRail());

    renderRail();
    renderPanel();

    return Row({
        id: 'studio-left-root',
        width: '100%',
        height: '100%',
        alignItems: 'stretch',
        gap: 0,
        children: [railHost, panelHost]
    });
};

export default StudioLeftPanel;
