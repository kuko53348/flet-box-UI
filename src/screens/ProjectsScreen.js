// screens/ProjectsScreen.js
// Project dashboard backed by the same project store and server sync as the canvas.
import { Button, Column, Container, Icon, Image, Input, Row, SnackBar, Text, colors, goTo } from 'flet-box';
import { countNodes } from '../database/widgetPreview.js';
import {
    addProject,
    deleteProject,
    getActiveProjectId,
    openProject,
    updateProjectIcon,
    useProjects
} from '../database/projects/index.js';
import { exportProjectZip, optimizeAppIcon } from '../database/projects/projectExport.js';
import { openProjectExportSettings } from '../components/layouts/ProjectExportSettingsModal.js';

const notify = (message, type = 'success') => SnackBar({ message, type: /** @type {any} */ (type), duration: 2600 }).show();

const chooseProjectIcon = (project) => {
    // No existe widget file-input en flet-box; se crea un input temporal (fuera
    // del árbol del framework) solo para el diálogo nativo. createElementNS no
    // salta el render engine porque no se monta ningún elemento de la app.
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
    try {
        await exportProjectZip(project);
        notify('Proyecto descargado en ZIP.');
    } catch (error) {
        notify(error.message || 'No se pudo exportar el proyecto.', 'error');
    }
};

const ProjectCard = (project, activeId, total) => {
    const isActive = project.id === activeId;
    const screens = Array.isArray(project.screens) ? project.screens : [];
    const widgetCount = screens.reduce((sum, screen) => sum + countNodes(screen.canvas || []), 0);

    return Container({
        width: '100%',
        padding: 16,
        borderRadius: 16,
        border: `1px solid ${isActive ? colors.primary : colors.border}`,
        backgroundColor: colors.card,
        boxShadow: `0 3px 10px ${colors.shadow}`,
        child: Column({
            gap: 16,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 12,
                    alignItems: 'center',
                    children: [
                        Container({
                            width: 48,
                            height: 48,
                            minWidth: 48,
                            borderRadius: 12,
                            backgroundColor: isActive ? colors.primaryBg : colors.surface,
                            alignItems: 'center',
                            justifyContent: 'center',
                            child: project.appIcon?.source
                                ? Image({ src : project.appIcon.source, width: 48, height: 48, fit: 'cover', borderRadius: 12, alt: 'Icono de ' + (project.name || 'proyecto') })
                                : Icon({ name: isActive ? 'folder_special' : 'folder', size: 24, color: colors.primary })
                        }),
                        Column({
                            flex: 1,
                            minWidth: 0,
                            gap: 4,
                            alignItems: 'stretch',
                            children: [
                                Text({ text: project.name || 'Proyecto', size: 18, weight: 700, color: colors.text }),
                                Text({ text: isActive ? 'Proyecto activo' : 'Proyecto guardado', size: 14, color: colors.textSecondary })
                            ]
                        }),
                        isActive ? Container({
                            padding : '4px 8px',
                            borderRadius: 999,
                            backgroundColor: colors.primaryBg,
                            child: Text({ text: 'Activo', size: 12, weight: 600, color: colors.primary })
                        }): null
                    ].filter(Boolean)
                }),
                Row({
                    gap: 8,
                    wrap: true,
                    alignItems: 'center',
                    children: [
                        Container({
                            padding: '8px 12px',
                            borderRadius: 8,
                            backgroundColor: colors.surface,
                            child: Row({
                                gap: 8,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'web', size: 16, color: colors.textSecondary }),
                                    Text({ text: `${screens.length} pantallas`, size: 14, color: colors.textSecondary })
                                ]
                            })
                        }),
                        Container({
                            padding: '8px 12px',
                            borderRadius: 8,
                            backgroundColor: colors.surface,
                            child: Row({
                                gap: 8,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'widgets', size: 16, color: colors.textSecondary }),
                                    Text({ text: `${widgetCount} widgets`, size: 14, color: colors.textSecondary })
                                ]
                            })
                        })
                    ]
                }),
                Row({
                    gap: 8,
                    wrap: true,
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    children: [
                        Button({
                            text: 'Configurar',
                            iconLeft: 'tune',
                            variant: 'outlined',
                            onPress: () => openProjectExportSettings(project)
                        }),
                        Button({
                            text: project.appIcon?.source ? 'Cambiar icono' : 'Icono de app',
                            iconLeft: 'image',
                            variant: 'outlined',
                            onPress: () => chooseProjectIcon(project)
                        }),
                        project.appIcon?.source ? Button({
                            icon : 'delete_outline',
                            variant: 'text',
                            color: colors.textSecondary,
                            'aria-label': 'Quitar icono de aplicación',
                            onPress: () => updateProjectIcon(project.id, '')
                        }): null,
                        Button({
                            text: 'Exportar ZIP',
                            iconLeft: 'download',
                            variant: 'outlined',
                            onPress: () => exportProject(project)
                        }),
                        Button({
                            text: isActive ? 'Abrir lienzo' : 'Abrir proyecto',
                            iconLeft: 'edit',
                            variant: isActive ? 'filled' : 'outlined',
                            bgColor: isActive ? colors.primary : undefined,
                            color: isActive ? colors.onPrimary : colors.text,
                            onPress: () => {
                                openProject(project.id);
                                goTo('/home');
                            }
                        }),
                        Button({
                            icon: 'delete',
                            variant: 'text',
                            color: colors.dangerStrong,
                            disabled: total <= 1,
                            'aria-label': `Eliminar ${project.name || 'proyecto'}`,
                            onPress: () => deleteProject(project.id)
                        })
                    ].filter(Boolean)
                })
            ]
        })
    });
};

export const ProjectsScreen = () => {
    const projectsHook = useProjects();
    const storedProjects = projectsHook.value || [];
    const projects = Array.isArray(storedProjects) ? storedProjects : [];
    const activeId = getActiveProjectId();
    const activeProject = projects.find(project => project.id === activeId) || projects[0] || null;
    let nameInput = null;

    const createProject = () => {
        const project = addProject(String(nameInput?.getValue?. () || ''));
        nameInput?.setValue?. ('');
        return project;
    };

    return Container({
        width: '100%',
        height: '100%',
        minHeight: '100%',
        padding: 24,
        overflow: 'auto',
        boxSizing: 'border-box',
        backgroundColor: colors.background,
        child: Column({
            width: '100%',
            maxWidth: 960,
            margin: '0 auto',
            gap: 24,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 16,
                    wrap: true,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    children: [
                        Column({
                            gap: 8,
                            alignItems: 'stretch',
                            children: [
                                Row({
                                    gap: 12,
                                    alignItems: 'center',
                                    children: [
                                        Container({
                                            width: 40,
                                            height: 40,
                                            borderRadius: 12,
                                            backgroundColor: colors.primaryBg,
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            child: Icon({ name: 'dashboard', size: 24, color: colors.primary })
                                        }),
                                        Text({ text: 'Proyectos', size: 24, weight: 700, color: colors.text })
                                    ]
                                }),
                                Text({
                                    text: 'Crea y organiza tus aplicaciones. Tus cambios se guardan en FletBox UI Server.',
                                    size: 14,
                                    color: colors.textSecondary
                                })
                            ]
                        }),
                        Button({
                            text: 'Ir al lienzo',
                            iconLeft: 'arrow_back',
                            variant: 'outlined',
                            onPress: () => goTo('/home')
                        })
                    ]
                }),
                Row({
                    gap: 12,
                    wrap: true,
                    alignItems: 'stretch',
                    children: [
                        Container({
                            flex: 1,
                            minWidth: 180,
                            padding: 16,
                            borderRadius: 12,
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.surface,
                            child: Row({
                                gap: 12,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'folder_open', size: 24, color: colors.primary }),
                                    Column({
                                        gap: 4,
                                        alignItems: 'stretch',
                                        children: [
                                            Text({ text: String(projects.length), size: 24, weight: 700, color: colors.text }),
                                            Text({ text: 'Proyectos', size: 14, color: colors.textSecondary })
                                        ]
                                    })
                                ]
                            })
                        }),
                        Container({
                            flex: 2,
                            minWidth: 220,
                            padding: 16,
                            borderRadius: 12,
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.surface,
                            child: Row({
                                gap: 12,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'edit_square', size: 24, color: colors.primary }),
                                    Column({
                                        gap: 4,
                                        alignItems: 'stretch',
                                        children: [
                                            Text({ text: activeProject?.name || 'Sin proyecto', size: 16, weight: 600, color: colors.text }),
                                            Text({ text: 'Proyecto activo', size: 14, color: colors.textSecondary })
                                        ]
                                    })
                                ]
                            })
                        })
                    ]
                }),
                Container({
                    padding: 16,
                    borderRadius: 16,
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    boxShadow: `0 3px 10px ${colors.shadow}`,
                    child: Row({
                        gap: 8,
                        wrap: true,
                        alignItems: 'center',
                        children: [
                            Input({
                                ref: element => { nameInput = element; },
                                placeholder: 'Nombre del nuevo proyecto',
                                iconLeft: 'create_new_folder',
                                fullWidth: true,
                                flex: 1,
                                minWidth: 200,
                                borderRadius: 8,
                                onEnter: createProject
                            }),
                            Button({
                                text: 'Crear proyecto',
                                iconLeft: 'add',
                                bgColor: colors.primary,
                                color: colors.onPrimary,
                                onPress: createProject
                            })
                        ]
                    })
                }),
                Column({
                    gap: 12,
                    alignItems: 'stretch',
                    children: [
                        Row({
                            gap: 8,
                            alignItems: 'center',
                            children: [
                                Text({ text: 'Tus proyectos', size: 18, weight: 700, color: colors.text }),
                                Text({ text: `${projects.length} total`, size: 14, color: colors.textSecondary })
                            ]
                        }),
                        projects.length
                            ? Column({ gap : 12, alignItems: 'stretch', children: projects.map(project => ProjectCard(project, activeId, projects.length)) })
                            : Container({
                                padding: 32,
                                borderRadius: 16,
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.surface,
                                child: Column({
                                    gap: 16,
                                    alignItems: 'center',
                                    children: [
                                        Icon({ name: 'folder_off', size: 32, color: colors.textSecondary }),
                                        Text({ text: 'Todavía no hay proyectos', size: 18, weight: 600, color: colors.text }),
                                        Text({ text: 'Crea uno arriba para comenzar.', size: 14, color: colors.textSecondary })
                                    ]
                                })
                            })
                    ]
                })
            ]
        })
    });
};

export default ProjectsScreen;
