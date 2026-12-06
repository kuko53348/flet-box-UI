// screens/ProjectsScreen.js
// Galería de proyectos: barra con búsqueda, tarjetas con la miniatura real de
// la primera pantalla de cada proyecto y un FAB para crear. Lee y escribe el
// mismo store que el lienzo, así que abrir una tarjeta es abrir su proyecto.
import {
    Button,
    Column,
    Container,
    FloatingActionButton,
    Icon,
    Input,
    Menu,
    Modal,
    Row,
    SnackBar,
    Stack,
    Text,
    Tooltip,
    atLeast,
    colors,
    goTo,
    stackPosition,
    useWatchState
} from 'flet-box';
import { countNodes } from '../database/widgetPreview.js';
import {
    addProject,
    deleteProject,
    getActiveProjectId,
    getProjects,
    openProject,
    renameProject,
    updateProjectIcon
} from '../database/projects/index.js';
import { exportProjectZip, optimizeAppIcon } from '../database/projects/projectExport.js';
import { openProjectExportSettings } from '../components/layouts/ProjectExportSettingsModal.js';
import { confirmAction } from '../components/layouts/ConfirmDialog.js';
import { phoneScreen } from '../components/studioParts.js';

const notify = (message, type = 'success') => SnackBar({ message, type: /** @type {any} */ (type), duration: 2600 }).show();

// La cuadrícula vive en un host que se repinta cuando cambia el proyecto o la
// búsqueda: el store no re-monta la pantalla, así que hay que escucharlo.
let searchQuery = '';
let cardsHost = null;
let paintCards = null;
let watchingProjects = false;

// Un solo modal de renombrar, reutilizado entre proyectos.
let renameModal = null;
let renameInput = null;
let renameTarget = null;

const chooseProjectIcon = (project) => {
    // No existe widget file-input en flet-box; se crea un input temporal (fuera
    // del árbol del framework) solo para el diálogo nativo.
    const input = /** @type {HTMLInputElement} */ (document.createElementNS('http://www.w3.org/1999/xhtml', 'input'));
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async() => {
        const file = input.files?.[0];
        if (!file) return;
        try {
            const source = await optimizeAppIcon(file);
            if (!updateProjectIcon(project.id, source)) throw new Error('No se pudo guardar el icono.');
            notify('Icono guardado. Al exportar se crearán los tamaños necesarios.');
        } catch (error) {
            notify(error.message || 'No se pudo procesar el icono.', 'error');
        }
    };
    input.click();
};

const exportProject = async(project) => {
    if (!project) return;
    try {
        await exportProjectZip(project);
        notify('Proyecto descargado en ZIP.');
    } catch (error) {
        notify(error.message || 'No se pudo exportar el proyecto.', 'error');
    }
};

const exportAllProjects = async(projects) => {
    let exported = 0;
    for (const project of projects) {
        try {
            await exportProjectZip(project);
            exported += 1;
        } catch {
            // Un proyecto roto no detiene la exportación del resto.
        }
    }
    if (exported === projects.length) notify(exported === 1 ? 'Proyecto exportado.' : 'Proyectos exportados.');
    else notify(`${exported} de ${projects.length} proyectos exportados.`, 'error');
};

const saveRename = () => {
    const name = String(renameInput?.getValue?. () || '').trim();
    if (!renameTarget) return;
    if (name) renameProject(renameTarget.id, name);
    renameModal?.close();
    if (name) notify('Proyecto renombrado.');
};

const openRename = (project) => {
    renameTarget = project;
    const content = Column({
        gap: 16,
        alignItems: 'stretch',
        children: [
            Input({
                value: project.name || '',
                label: 'Nombre del proyecto',
                placeholder: 'Mi aplicación',
                iconLeft: 'edit',
                fullWidth: true,
                borderRadius: 8,
                ref: (instance) => { renameInput = instance; },
                onEnter: saveRename
            }),
            Text({
                text: 'Solo cambia el nombre del proyecto; las pantallas y sus widgets no se tocan.',
                size: 14,
                color: colors.textSecondary
            }),
            Row({
                gap: 8,
                justifyContent: 'flex-end',
                children: [
                    Button({ text: 'Cancelar', variant: 'text', onPress: () => renameModal?.close() }),
                    Button({ text: 'Guardar nombre', iconLeft: 'check', onPress: saveRename })
                ]
            })
        ]
    });
    if (!renameModal) {
        renameModal = Modal({
            title: 'Renombrar proyecto',
            content,
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 420,
            borderRadius: 16
        });
    } else renameModal.updateContent(content);
    renameModal.open();
    queueMicrotask(() => {
        renameInput?.focus?. ();
        const field = renameInput?.querySelector?. ('input');
        if (field instanceof HTMLInputElement) field.select();
    });
};

const menuItems = (project, total) => [
    { text: 'Renombrar', icon: 'edit', onPress: () => openRename(project) },
    { text: 'Configurar', icon: 'tune', onPress: () => openProjectExportSettings(project) },
    {
        text: project.appIcon?.source ? 'Cambiar icono' : 'Icono de app',
        icon: 'image',
        onPress: () => chooseProjectIcon(project)
    },
    ...(project.appIcon?.source
        ? [{ text : 'Quitar icono', icon: 'hide_image', onPress: () => updateProjectIcon(project.id, '') }]
        : []),
    { text: 'Exportar ZIP', icon: 'download', onPress: () => exportProject(project) },
    {
        text: 'Eliminar',
        icon: 'delete',
        danger: true,
        disabled: total <= 1,
        onPress: () => confirmAction({
            key: 'delete-project-' + project.id,
            title: 'Eliminar proyecto',
            message: `Se eliminará «${project.name || 'este proyecto'}» con sus pantallas y widgets. Esta acción no se puede deshacer.`,
            confirmText: 'Eliminar',
            cancelText: 'Cancelar',
            variant: 'danger',
            onConfirm: () => {
                deleteProject(project.id);
                notify('Proyecto eliminado.');
            }
        })
    }
];

// Miniatura viva: el mismo teléfono del lienzo con el chrome del proyecto.
const projectThumb = (project, onOpen) => {
    const firstScreen = Array.isArray(project.screens) ? project.screens[0] : null;
    const hasContent = firstScreen && Array.isArray(firstScreen.canvas) && firstScreen.canvas.length > 0;
    const chrome = project.chrome || {};
    const showAppBar = Boolean(chrome.appBar) && firstScreen?.chrome?.showAppBar !== false;
    const showBottomNav = Boolean(chrome.bottomNav) && firstScreen?.chrome?.showBottomNav !== false;
    const items = hasContent
        ? [
            ...(showAppBar ? [chrome.appBar] : []),
            ...firstScreen.canvas,
            ...(showBottomNav ? [chrome.bottomNav] : [])
        ]
        : [];

    return Container({
        width: '100%',
        height: 220,
        borderRadius: 12,
        overflow: 'hidden',
        gradient: `linear-gradient(165deg, ${colors.primaryBg}, ${colors.surface})`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 16,
        cursor: 'pointer',
        onClick: onOpen,
        child: hasContent
            ? Container({
                width : 400,
                height: 800,
                flexShrink: 0,
                transform: 'scale(0.42)',
                transformOrigin: 'top center',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
                child: phoneScreen({
                    items,
                    preview: true,
                    device: 'Móvil',
                    zoom: 100,
                    showAppBar,
                    showBottomNav,
                    screenLayout: firstScreen.layout || {}
                })
            })
            : Container({
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: 'smartphone', size: 40, color: colors.textSecondary })
            })
    });
};

const projectCard = (project, activeId, total) => {
    const isActive = project.id === activeId;
    const screens = Array.isArray(project.screens) ? project.screens : [];
    const widgetCount = screens.reduce((sum, screen) => sum + countNodes(screen.canvas || []), 0);
    const screenLabel = screens.length === 1 ? '1 pantalla' : `${screens.length} pantallas`;
    const widgetLabel = widgetCount === 1 ? '1 widget' : `${widgetCount} widgets`;
    const open = () => {
        openProject(project.id);
        goTo('/home');
    };

    return Container({
        width: '100%',
        padding: 8,
        borderRadius: 16,
        bgColor: colors.card,
        border: `1px solid ${isActive ? colors.primary : colors.border}`,
        boxShadow: `0 3px 10px ${colors.shadow}`,
        child: Column({
            gap: 12,
            alignItems: 'stretch',
            children: [
                projectThumb(project, open),
                Row({
                    gap: 8,
                    alignItems: 'center',
                    padding: '0 8px 8px',
                    children: [
                        Column({
                            flex: 1,
                            minWidth: 0,
                            gap: 4,
                            alignItems: 'stretch',
                            children: [
                                Text({
                                    text: project.name || 'Proyecto',
                                    size: 18,
                                    weight: 700,
                                    color: colors.text,
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap',
                                    textOverflow: 'ellipsis'
                                }),
                                Text({
                                    text: `${screenLabel} · ${widgetLabel}`,
                                    size: 14,
                                    color: colors.textSecondary,
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap'
                                })
                            ]
                        }),
                        isActive
                            ? Container({
                                padding : '4px 8px',
                                borderRadius: 999,
                                bgColor: colors.primaryBg,
                                child: Text({ text: 'Activo', size: 12, weight: 600, color: colors.primary })
                            })
                            : null,
                        Button({
                            text: 'Abrir',
                            variant: 'outlined',
                            borderRadius: 999,
                            onPress: open
                        }),
                        Menu({
                            label: `Acciones de ${project.name || 'proyecto'}`,
                            items: menuItems(project, total)
                        })
                    ].filter(Boolean)
                })
            ]
        })
    });
};

const projectsGrid = (projects, allCount) => {
    if (!projects.length) {
        return Container({
            width: '100%',
            padding: 48,
            borderRadius: 16,
            border: `1px solid ${colors.border}`,
            bgColor: colors.surface,
            child: Column({
                gap: 12,
                alignItems: 'center',
                children: [
                    Icon({ name: allCount ? 'search_off' : 'folder_off', size: 40, color: colors.textSecondary }),
                    Text({
                        text: allCount ? 'Ningún proyecto coincide con la búsqueda' : 'Todavía no hay proyectos',
                        size: 18,
                        weight: 600,
                        color: colors.text
                    }),
                    Text({
                        text: allCount ? 'Prueba con otro nombre.' : 'Usa «Crear proyecto» para empezar.',
                        size: 14,
                        color: colors.textSecondary
                    })
                ]
            })
        });
    }
    return Container({
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
        gap: 24,
        alignItems: 'stretch',
        children: projects.map((project) => projectCard(project, getActiveProjectId(), allCount))
    });
};

const iconAction = (name, label, onPress) => Tooltip({
    text: label,
    position: 'bottom',
    child: Button({
        icon: name,
        variant: 'text',
        width: 40,
        height: 40,
        padding: 0,
        borderRadius: 999,
        color: colors.textSecondary,
        'aria-label': label,
        onPress
    })
});

export const ProjectsScreen = () => {
    const createProject = () => {
        const project = addProject('');
        notify(`${project.name} creado. Ábrelo con «Abrir».`);
    };

    const applySearch = (value) => {
        searchQuery = String(value || '');
        paintCards?. ();
    };

    // El host se crea una vez; pintar solo reemplaza su contenido.
    cardsHost = Container({ width: '100%' });
    paintCards = () => {
        const all = getProjects();
        const query = searchQuery.trim().toLowerCase();
        const visible = query
            ? all.filter((project) => String(project.name || '').toLowerCase().includes(query))
            : all;
        cardsHost.replaceChildren(projectsGrid(visible, all.length));
    };
    paintCards();

    if (!watchingProjects) {
        watchingProjects = true;
        useWatchState('builder.projects', () => paintCards?. ());
        useWatchState('builder.activeProject', () => paintCards?. ());
    }

    const isWide = atLeast('md');
    const brand = Row({
        gap: 8,
        alignItems: 'center',
        children: [
            Container({
                width: 40,
                height: 40,
                borderRadius: 12,
                bgColor: colors.primaryBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: 'dashboard', size: 22, color: colors.primary })
            }),
            isWide ? Text({ text : 'flet-box Studio', size: 18, weight: 700, color: colors.text }): null
        ].filter(Boolean)
    });
    const searchField = Container({
        width: '100%',
        maxWidth: 480,
        minWidth: 160,
        child: Input({
            placeholder: 'Buscar proyectos',
            iconLeft: 'search',
            fullWidth: true,
            borderRadius: 999,
            onChange: applySearch
        })
    });
    // La búsqueda vive en el centro disponible: en escritorio ocupa el hueco
    // entre la marca y las acciones; en móvil baja a su fila, centrada.
    const search = Container({
        width: '100%',
        flex: isWide ? 1 : undefined,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'center',
        padding: '0 8px',
        boxSizing: 'border-box',
        child: searchField
    });
    const createButton = Button({
        icon: 'add',
        variant: 'text',
        width: 40,
        height: 40,
        padding: 0,
        borderRadius: 999,
        color: colors.primary,
        'aria-label': 'Crear proyecto',
        onPress: createProject
    });
    const actions = Row({
        gap: 8,
        alignItems: 'center',
        children: [
            iconAction('storefront', 'Marketplace', () => goTo('/marketplace')),
            isWide ? iconAction('info', 'Acerca de FletBox', () => goTo('/about')) : null,
            createButton
        ].filter(Boolean)
    });
    // En escritorio todo va en una fila como en M3E; en móvil la búsqueda baja
    // a su propia fila y la marca pierde el texto para no desbordar.
    const header = isWide
        ? Row({
            gap : 12,
            alignItems: 'center',
            children: [iconAction('arrow_back', 'Ir al lienzo', () => goTo('/home')), brand, search, actions]
        })
        : Column({
            gap: 12,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 8,
                    alignItems: 'center',
                    children: [iconAction('arrow_back', 'Ir al lienzo', () => goTo('/home')), brand, Container({ flex: 1 }), actions]
                }),
                search
            ]
        });

    return Container({
        width: '100%',
        height: '100%',
        minHeight: '100%',
        boxSizing: 'border-box',
        bgColor: colors.background,
        child: Stack({
            width: '100%',
            height: '100%',
            children: [
                Column({
                    width: '100%',
                    height: '100%',
                    gap: 0,
                    alignItems: 'stretch',
                    children: [
                        Container({
                            width: '100%',
                            padding: '12px 24px',
                            bgColor: colors.surface,
                            borderBottom: `1px solid ${colors.border}`,
                            flexShrink: 0,
                            child: header
                        }),
                        Container({
                            width: '100%',
                            flex: 1,
                            minHeight: 0,
                            overflow: 'auto',
                            padding: 24,
                            paddingBottom: 96,
                            boxSizing: 'border-box',
                            child: Column({
                                width: '100%',
                                maxWidth: 1200,
                                margin: '0 auto',
                                gap: 24,
                                alignItems: 'stretch',
                                children: [
                                    cardsHost,
                                    Row({
                                        gap: 8,
                                        wrap: true,
                                        alignItems: 'center',
                                        children: [
                                            Icon({ name: 'lock', size: 18, color: colors.textSecondary }),
                                            Text({
                                                text: 'Tus proyectos se guardan en FletBox UI Server.',
                                                size: 14,
                                                color: colors.textSecondary,
                                                flex: 1,
                                                minWidth: 200
                                            }),
                                            Button({
                                                text: 'Exportar todos',
                                                iconLeft: 'download',
                                                variant: 'text',
                                                onPress: () => exportAllProjects(getProjects())
                                            })
                                        ]
                                    })
                                ]
                            })
                        })
                    ]
                }),
                stackPosition(
                    FloatingActionButton({
                        icon: 'add',
                        label: 'Crear proyecto',
                        extended: true,
                        onPress: createProject
                    }),
                    { position: 'stack', right: 24, bottom: 24 }
                )
            ]
        })
    });
};

export default ProjectsScreen;
