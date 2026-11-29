// screens/ScreenManagerScreen.js
// Contenido del administrador de proyectos. Se usa dentro del modal que abre
// «Screens»: crea proyectos, administra sus screens y abre cualquiera en el
// lienzo. Cada screen conserva su propio árbol de widgets.
import { Button, Column, Container, Icon, Input, Row, Text, colors } from 'flet-box';
import { countNodes } from '../database/widgetPreview.js';
import {
    addProject,
    addScreen,
    deleteProject,
    deleteScreen,
    getActiveProject,
    getActiveScreen,
    getCanvasFor,
    getScreens,
    openProject,
    openScreen,
    renameProject,
    renameScreen,
    useActiveProject,
    useProjects
} from '../database/projects/index.js';

let newProjectInput = null;
let newScreenInput = null;

const projectRow = (project, activeId, total, onChange) => Container({
    backgroundColor: project.id === activeId ? colors.primaryBg : colors.card,
    border: `1px solid ${project.id === activeId ? colors.primary : colors.border}`,
    borderRadius: 12,
    padding: 12,
    child: Column({
        gap: 8,
        children: [
            Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Icon({
                        name: 'folder',
                        size: 20,
                        color: project.id === activeId ? colors.primary : colors.textSecondary
                    }),
                    Text({ text: project.name, size: 16, weight: '600', color: colors.text, flex: 1 }),
                    Button({
                        text: project.id === activeId ? 'Activo' : 'Abrir',
                        variant: project.id === activeId ? 'filled' : 'outlined',
                        onPress: () => {
                            openProject(project.id);
                            onChange();
                        }
                    })
                ]
            }),
            Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Input({
                        value: project.name,
                        placeholder: 'Nombre del proyecto',
                        size: 'small',
                        borderRadius: 8,
                        fullWidth: true,
                        onEnter: (value) => {
                            renameProject(project.id, value);
                            onChange();
                        }
                    }),
                    Button({
                        text: 'Eliminar',
                        iconLeft: 'delete',
                        variant: 'text',
                        disabled: total <= 1,
                        onPress: () => {
                            deleteProject(project.id);
                            onChange();
                        }
                    })
                ]
            })
        ]
    })
});

const screenRow = (screen, activeId, total, onChange, onOpened) => {
    const isActive = screen.id === activeId;
    const count = countNodes(getCanvasFor(screen));

    return Container({
        backgroundColor: isActive ? colors.primaryBg : colors.card,
        border: `1px solid ${isActive ? colors.primary : colors.border}`,
        borderRadius: 12,
        padding: 12,
        child: Column({
            gap: 8,
            children: [
                Row({
                    gap: 8,
                    alignItems: 'center',
                    children: [
                        Icon({
                            name: isActive ? 'menu' : 'desktop_windows',
                            size: 20,
                            color: isActive ? colors.primary : colors.textSecondary
                        }),
                        Text({ text: screen.name, size: 16, weight: '600', color: colors.text, flex: 1 }),
                        Text({ text: `${count} widgets`, size: 12, color: colors.textSecondary }),
                        Button({
                            text: 'Abrir',
                            variant: isActive ? 'filled' : 'outlined',
                            onPress: () => {
                                openScreen(screen.id);
                                onOpened();
                            }
                        })
                    ]
                }),
                Row({
                    gap: 8,
                    alignItems: 'center',
                    children: [
                        Input({
                            value: screen.name,
                            placeholder: 'Nombre del screen',
                            size: 'small',
                            borderRadius: 8,
                            fullWidth: true,
                            onEnter: (value) => {
                                renameScreen(screen.id, value);
                                onChange();
                            }
                        }),
                        Button({
                            text: 'Eliminar',
                            iconLeft: 'delete',
                            variant: 'text',
                            disabled: total <= 1,
                            onPress: () => {
                                deleteScreen(screen.id);
                                onChange();
                            }
                        })
                    ]
                })
            ]
        })
    });
};

export const screenManagerBody = ({ onChange = () => {}, onOpened = () => {} } = {}) => {
    const projectsHook = useProjects();
    const activeHook = useActiveProject();

    const storedProjects = /** @type {any} */ (projectsHook.value || []);
    const projects = /** @type {any[]} */ (Array.isArray(storedProjects) ? storedProjects : []);
    const activeProjectId = String(activeHook.value || '');
    const project = getActiveProject();
    const screens = getScreens();
    const activeScreen = getActiveScreen();

    // Los nombres se leen del propio Input: guardarlos en estado en cada
    // pulsación quitaría el foco mientras se escribe dentro del modal.
    const createProject = () => {
        addProject(String(newProjectInput?.getValue?. () || ''));
        newProjectInput?.setValue?. ('');
        onChange();
    };
    const createScreen = () => {
        addScreen(String(newScreenInput?.getValue?. () || ''));
        newScreenInput?.setValue?. ('');
        onChange();
    };

    return Column({
        gap: 16,
        alignItems: 'stretch',
        children: [
            Column({
                gap: 4,
                children: [
                    Text({
                        text: 'Tus proyectos y sus screens viven en memoria. Cada screen guarda su propio lienzo.',
                        size: 14,
                        color: colors.textSecondary
                    }),
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Icon({ name: 'folder', size: 16, color: colors.primary }),
                            Text({ text: `${project.name} · ${activeScreen?.name || ''}`, size: 12, color: colors.primary })
                        ]
                    })
                ]
            }),
            Container({
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 12,
                padding: 12,
                child: Column({
                    gap: 12,
                    children: [
                        Row({
                            gap: 8,
                            alignItems: 'center',
                            children: [
                                Input({
                                    ref: (instance) => { newProjectInput = instance; },
                                    placeholder: 'Nombre del proyecto',
                                    iconLeft: 'folder',
                                    borderRadius: 8,
                                    fullWidth: true,
                                    onEnter: createProject
                                }),
                                Button({ text: 'Agregar proyecto', iconLeft: 'add', variant: 'outlined', onPress: createProject })
                            ]
                        }),
                        Column({
                            gap: 8,
                            children: projects.map((item) => projectRow(item, activeProjectId, projects.length, onChange))
                        })
                    ]
                })
            }),
            Container({
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 12,
                padding: 12,
                child: Column({
                    gap: 12,
                    children: [
                        Row({
                            gap: 8,
                            alignItems: 'center',
                            children: [
                                Input({
                                    ref: (instance) => { newScreenInput = instance; },
                                    placeholder: 'Nombre de la nueva screen',
                                    iconLeft: 'add',
                                    borderRadius: 8,
                                    fullWidth: true,
                                    onEnter: createScreen
                                }),
                                Button({ text: 'Agregar screen', iconLeft: 'add', onPress: createScreen })
                            ]
                        }),
                        Column({
                            gap: 8,
                            children: screens.map((item) => screenRow(item, activeScreen?.id || '', screens.length, onChange, onOpened))
                        })
                    ]
                })
            })
        ]
    });
};

export const ScreenManagerScreen = () => Container({
    flex: 1,
    width: '100%',
    minHeight: '100%',
    padding: 24,
    overflow: 'auto',
    backgroundColor: colors.background,
    child: screenManagerBody()
});

export default ScreenManagerScreen;
