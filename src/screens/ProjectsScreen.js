// screens/ProjectsScreen.js
// Galería de proyectos estilo M3E: cabecera con acciones rápidas (renombrar,
// GitHub, traductor, reportar, exportar, enlace, crear), buscador con acceso
// a Prompt IA, tarjetas con la miniatura real de la primera pantalla de cada
// proyecto y FAB para crear. Lee y escribe el mismo store que el lienzo.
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
    clipboard,
    colors,
    formatErrorReport,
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
import { getCodeModal } from '../components/layouts/CodeModal.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { GITHUB_REPO_URL, openGithubIssue } from '../components/layouts/ErrorReportModal.js';
import { phoneScreen } from '../components/studioParts.js';

const notify = (message, type = 'success') => SnackBar({ message, type: /** @type {any} */ (type), duration: 2600 }).show();

// La cuadrícula vive en un host que se repinta cuando cambia el proyecto o la
// búsqueda: el store no re-monta la pantalla, así que hay que escucharlo.
let searchQuery = '';
let searchInput = null;
let cardsHost = null;
let headerHost = null;
let footerHost = null;
let fabHost = null;
let paintCards = null;
let paintChrome = null;
let watchingProjects = false;

// El botón traductor cambia el idioma de esta pantalla (ES ↔ EN). El resto de
// la app sigue en español; aquí se traduce todo lo que esta vista muestra.
let projectsLang = 'es';
const STRINGS = {
    es: {
        search: 'Buscar proyectos',
        create: 'Crear proyecto',
        created: ( /** @type {string} */name) => `${name} creado. Ábrelo con «Abrir».`,
        exportAll: 'Exportar todos',
        exportedOne: 'Proyecto exportado.',
        exportedMany: ( /** @type {number} */count) => `${count} proyectos exportados.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} de ${total} proyectos exportados.`,
        footer: 'Tus proyectos se guardan en FletBox UI Server.',
        open: 'Abrir',
        active: 'Activo',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 pantalla' : `${count} pantallas`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Proyecto',
        back: 'Ir al lienzo',
        rename: 'Renombrar',
        renameTitle: 'Renombrar proyecto',
        projectName: 'Nombre del proyecto',
        appName: 'Mi aplicación',
        renameHint: 'Solo cambia el nombre del proyecto; las pantallas y sus widgets no se tocan.',
        cancel: 'Cancelar',
        saveName: 'Guardar nombre',
        renamed: 'Proyecto renombrado.',
        configure: 'Configurar',
        changeIcon: 'Cambiar icono',
        appIcon: 'Icono de app',
        removeIcon: 'Quitar icono',
        exportZip: 'Exportar ZIP',
        delete: 'Eliminar',
        deleteTitle: 'Eliminar proyecto',
        deleteMsg: ( /** @type {string} */name) => `Se eliminará «${name}» con sus pantallas y widgets. Esta acción no se puede deshacer.`,
        deleted: 'Proyecto eliminado.',
        iconSaved: 'Icono guardado. Al exportar se crearán los tamaños necesarios.',
        iconError: 'No se pudo guardar el icono.',
        iconProcessError: 'No se pudo procesar el icono.',
        zipSaved: 'Proyecto descargado en ZIP.',
        zipError: 'No se pudo exportar el proyecto.',
        actionsOf: ( /** @type {string} */name) => `Acciones de ${name}`,
        noMatch: 'Ningún proyecto coincide con la búsqueda',
        noProjects: 'Todavía no hay proyectos',
        tryOther: 'Prueba con otro nombre.',
        createHint: 'Usa «Crear proyecto» para empezar.',
        copyLink: 'Copiar enlace',
        linkCopied: 'Enlace copiado.',
        reportIssue: 'Reportar issue',
        translateLabel: 'Cambiar idioma (ES/EN)',
        promptIa: 'Prompt IA',
        github: 'GitHub'
    },
    en: {
        search: 'Search projects',
        create: 'Create project',
        created: ( /** @type {string} */name) => `${name} created. Open it with «Open».`,
        exportAll: 'Export all',
        exportedOne: 'Project exported.',
        exportedMany: ( /** @type {number} */count) => `${count} projects exported.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} of ${total} projects exported.`,
        footer: 'Your projects are saved in FletBox UI Server.',
        open: 'Open',
        active: 'Active',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 screen' : `${count} screens`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Project',
        back: 'Back to canvas',
        rename: 'Rename',
        renameTitle: 'Rename project',
        projectName: 'Project name',
        appName: 'My application',
        renameHint: 'Only the project name changes; screens and widgets stay untouched.',
        cancel: 'Cancel',
        saveName: 'Save name',
        renamed: 'Project renamed.',
        configure: 'Configure',
        changeIcon: 'Change icon',
        appIcon: 'App icon',
        removeIcon: 'Remove icon',
        exportZip: 'Export ZIP',
        delete: 'Delete',
        deleteTitle: 'Delete project',
        deleteMsg: ( /** @type {string} */name) => `«${name}» will be deleted with its screens and widgets. This cannot be undone.`,
        deleted: 'Project deleted.',
        iconSaved: 'Icon saved. Required sizes are generated on export.',
        iconError: 'The icon could not be saved.',
        iconProcessError: 'The icon could not be processed.',
        zipSaved: 'Project downloaded as ZIP.',
        zipError: 'The project could not be exported.',
        actionsOf: ( /** @type {string} */name) => `Actions for ${name}`,
        noMatch: 'No projects match your search',
        noProjects: 'No projects yet',
        tryOther: 'Try another name.',
        createHint: 'Use «Create project» to get started.',
        copyLink: 'Copy link',
        linkCopied: 'Link copied.',
        reportIssue: 'Report issue',
        translateLabel: 'Change language (ES/EN)',
        promptIa: 'AI prompt',
        github: 'GitHub'
    }
};
const t = () => STRINGS[projectsLang] || STRINGS.es;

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
            if (!updateProjectIcon(project.id, source)) throw new Error(t().iconError);
            notify(t().iconSaved);
        } catch (error) {
            notify(error.message || t().iconProcessError, 'error');
        }
    };
    input.click();
};

const exportProject = async(project) => {
    if (!project) return;
    try {
        await exportProjectZip(project);
        notify(t().zipSaved);
    } catch (error) {
        notify(error.message || t().zipError, 'error');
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
    if (exported === projects.length) notify(exported === 1 ? t().exportedOne : t().exportedMany(exported));
    else notify(t().exportedSome(exported, projects.length), 'error');
};

const saveRename = () => {
    const name = String(renameInput?.getValue?. () || '').trim();
    if (!renameTarget) return;
    if (name) renameProject(renameTarget.id, name);
    renameModal?.close();
    if (name) notify(t().renamed);
};

const openRename = (project) => {
    const s = t();
    renameTarget = project;
    const content = Column({
        gap: 16,
        alignItems: 'stretch',
        children: [
            Input({
                value: project.name || '',
                label: s.projectName,
                placeholder: s.appName,
                iconLeft: 'edit',
                fullWidth: true,
                borderRadius: 8,
                ref: (instance) => { renameInput = instance; },
                onEnter: saveRename
            }),
            Text({
                text: s.renameHint,
                size: 14,
                color: colors.textSecondary
            }),
            Row({
                gap: 8,
                justifyContent: 'flex-end',
                children: [
                    Button({ text: s.cancel, variant: 'text', onPress: () => renameModal?.close() }),
                    Button({ text: s.saveName, iconLeft: 'check', onPress: saveRename })
                ]
            })
        ]
    });
    if (!renameModal) {
        renameModal = Modal({
            title: s.renameTitle,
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

const menuItems = (project, total) => {
    const s = t();
    return [
        { text: s.rename, icon: 'edit', onPress: () => openRename(project) },
        { text: s.configure, icon: 'tune', onPress: () => openProjectExportSettings(project) },
        {
            text: project.appIcon?.source ? s.changeIcon : s.appIcon,
            icon: 'image',
            onPress: () => chooseProjectIcon(project)
        },
        ...(project.appIcon?.source
            ? [{ text : s.removeIcon, icon: 'hide_image', onPress: () => updateProjectIcon(project.id, '') }]
            : []),
        { text: s.exportZip, icon: 'download', onPress: () => exportProject(project) },
        {
            text: s.delete,
            icon: 'delete',
            danger: true,
            disabled: total <= 1,
            onPress: () => confirmAction({
                key: 'delete-project-' + project.id,
                title: s.deleteTitle,
                message: s.deleteMsg(project.name || s.project),
                confirmText: s.delete,
                cancelText: s.cancel,
                variant: 'danger',
                onConfirm: () => {
                    deleteProject(project.id);
                    notify(s.deleted);
                }
            })
        }
    ];
};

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
    const s = t();
    const isActive = project.id === activeId;
    const screens = Array.isArray(project.screens) ? project.screens : [];
    const widgetCount = screens.reduce((sum, screen) => sum + countNodes(screen.canvas || []), 0);
    const screenLabel = s.screens(screens.length);
    const widgetLabel = s.widgets(widgetCount);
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
                                    text: project.name || s.project,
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
                                child: Text({ text: s.active, size: 12, weight: 600, color: colors.primary })
                            })
                            : null,
                        Button({
                            text: s.open,
                            variant: 'outlined',
                            borderRadius: 999,
                            onPress: open
                        }),
                        Menu({
                            label: s.actionsOf(project.name || s.project),
                            items: menuItems(project, total)
                        })
                    ].filter(Boolean)
                })
            ]
        })
    });
};

const projectsGrid = (projects, allCount) => {
    const s = t();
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
                        text: allCount ? s.noMatch : s.noProjects,
                        size: 18,
                        weight: 600,
                        color: colors.text
                    }),
                    Text({
                        text: allCount ? s.tryOther : s.createHint,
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

const iconAction = (name, label, onPress, disabled = false) => Tooltip({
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
        disabled,
        'aria-label': label,
        onPress
    })
});

// El traductor: cambia el idioma de esta pantalla y repinta cabecera, pie,
// FAB y tarjetas conservando lo escrito en la búsqueda.
const toggleLang = () => {
    const value = String(searchInput?.getValue?. () || searchQuery || '');
    projectsLang = projectsLang === 'es' ? 'en' : 'es';
    paintChrome?. ();
    searchInput?.setValue?. (value);
    paintCards?. ();
};

export const ProjectsScreen = () => {
    const createProject = () => {
        const project = addProject('');
        notify(t().created(project.name));
    };

    const applySearch = (value) => {
        searchQuery = String(value || '');
        paintCards?. ();
    };

    const openExternal = ( /** @type {string} */url) => {
        if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
    };

    // Hosts que se repintan: cabecera, pie y FAB llevan textos del idioma.
    headerHost = Container({ width: '100%' });
    footerHost = Container({ width: '100%' });
    fabHost = Container({});
    cardsHost = Container({ width: '100%' });

    paintCards = () => {
        const all = getProjects();
        const query = searchQuery.trim().toLowerCase();
        const visible = query
            ? all.filter((project) => String(project.name || '').toLowerCase().includes(query))
            : all;
        cardsHost.replaceChildren(projectsGrid(visible, all.length));
    };

    paintChrome = () => {
        const s = t();
        const isWide = atLeast('md');
        const all = getProjects();
        const activeProject = all.find((project) => project.id === getActiveProjectId()) || all[0] || null;

        const copyLink = () => {
            if (typeof window !== 'undefined') clipboard.copy(window.location.href);
            notify(s.linkCopied);
        };
        const reportIssue = () => openGithubIssue(formatErrorReport({ app: 'FletBox Studio' }));
        const openPromptIa = () => {
            getCodeModal(5);
            openStudioModal('code');
        };

        const row1 = Row({
            gap: 12,
            wrap: true,
            alignItems: 'center',
            children: [
                iconAction('arrow_back', s.back, () => goTo('/home')),
                iconAction('edit', s.rename, () => activeProject && openRename(activeProject), !activeProject),
                isWide ? Text({ text : 'flet-box Studio', size: 18, weight: 700, color: colors.text }): null,
                Button({
                    text: s.github,
                    icon: 'code',
                    variant: 'outlined',
                    height: 40,
                    borderRadius: 999,
                    'aria-label': s.github,
                    onPress: () => openExternal(GITHUB_REPO_URL)
                }),
                iconAction('translate', s.translateLabel, toggleLang),
                Container({ flex: 1 }),
                iconAction('bug_report', s.reportIssue, reportIssue),
                iconAction('upload_file', s.exportAll, () => exportAllProjects(getProjects())),
                iconAction('link', s.copyLink, copyLink),
                Button({
                    icon: 'add',
                    variant: 'text',
                    width: 40,
                    height: 40,
                    padding: 0,
                    borderRadius: 999,
                    color: colors.primary,
                    'aria-label': s.create,
                    onPress: createProject
                })
            ].filter(Boolean)
        });

        const row2 = Row({
            gap: 12,
            alignItems: 'center',
            children: [
                Container({
                    flex: 1,
                    minWidth: 0,
                    child: Input({
                        placeholder: s.search,
                        iconLeft: 'search',
                        fullWidth: true,
                        borderRadius: 999,
                        ref: (instance) => { searchInput = instance; },
                        onChange: applySearch
                    })
                }),
                Button({
                    text: 'AI',
                    icon: 'auto_awesome',
                    variant: 'outlined',
                    height: 40,
                    borderRadius: 999,
                    'aria-label': s.promptIa,
                    onPress: openPromptIa
                })
            ]
        });

        headerHost.replaceChildren(Column({
            gap: 12,
            alignItems: 'stretch',
            children: [row1, row2]
        }));

        footerHost.replaceChildren(Row({
            gap: 8,
            wrap: true,
            alignItems: 'center',
            children: [
                Icon({ name: 'lock', size: 18, color: colors.textSecondary }),
                Text({
                    text: s.footer,
                    size: 14,
                    color: colors.textSecondary,
                    flex: 1,
                    minWidth: 200
                }),
                Button({
                    text: s.exportAll,
                    iconLeft: 'download',
                    variant: 'text',
                    onPress: () => exportAllProjects(getProjects())
                })
            ]
        }));

        fabHost.replaceChildren(FloatingActionButton({
            icon: 'add',
            label: s.create,
            extended: true,
            onPress: createProject
        }));
    };

    paintChrome();
    paintCards();

    if (!watchingProjects) {
        watchingProjects = true;
        useWatchState('builder.projects', () => paintCards?. ());
        useWatchState('builder.activeProject', () => paintCards?. ());
    }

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
                            child: headerHost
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
                                children: [cardsHost, footerHost]
                            })
                        })
                    ]
                }),
                stackPosition(fabHost, { position: 'stack', right: 24, bottom: 24 })
            ]
        })
    });
};

export default ProjectsScreen;
