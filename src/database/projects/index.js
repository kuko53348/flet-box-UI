// database/projects/index.js
// Proyectos del creador de apps. RamStore es la copia de trabajo; el estado
// persistido vive en ../flet-box-UI-server/projects/. Al abrir la app se lee
// GET /api/state y cada cambio se escribe con PUT /api/state.
// Un proyecto tiene screens; un screen tiene su propio lienzo y su módulo JS.
import { goTo, useState } from 'flet-box';
import { screenModule, serializeState } from './serialize.js';
import { findNode } from '../widgetPreview.js';

const newId = (prefix) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const makeScreen = (name) => ({
    id: newId('screen'),
    name,
    canvas: [],
    chrome: {
        showAppBar: false,
        showBottomNav: false,
        showFab: false,
        showDrawer: false,
        bottomNav: null,
        fab: null,
        drawer: null
    },
    selected: null
});

const makeProject = (name) => {
    const screens = [makeScreen('Home'), makeScreen('About'), makeScreen('Profile')];
    return {
        id: newId('project'),
        name,
        screens,
        chrome: { appBar: null },
        activeScreen: screens[0].id
    };
};

const DEFAULT_PROJECTS = [makeProject('Mi app')];
const API_STATE = '/api/state';

let store = null;
let loading = false;
let hydrated = false;
let persistTimer = null;

const getStore = () => {
    if (!store) {
        store = {
            projects: useState('builder.projects', DEFAULT_PROJECTS),
            active: useState('builder.activeProject', DEFAULT_PROJECTS[0].id),
            canvas: useState('builder.canvas', []),
            selected: useState('builder.selected', null),
            showAppBar: useState('builder.showAppBar', false),
            showBottomNav: useState('builder.showBottomNav', false)
        };
    }
    return store;
};

// `value` es el getter público que añadió el framework: leer `hook[0].valueOf()`
// era válido, pero `tuple.valueOf()` devolvía la tupla entera y era fácil caer
// en ese error. El getter funciona igual para la tupla y para el valor reactivo.
const read = (hook) => hook.value;
const asArray = (value, fallback) => Array.isArray(value) ? value : fallback;

const snapshot = () => serializeState(getProjects(), getActiveProjectId());

const writeNow = async() => {
    try {
        const response = await fetch(API_STATE, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(snapshot())
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return true;
    } catch (error) {
        // Sin servidor la app sigue funcionando en memoria: es el modo que
        // teníamos antes y el que usa quien abre la SPA con un servidor estático.
        console.warn('No se pudo guardar el proyecto en el servidor:', error);
        return false;
    }
};

// Los cambios llegan desde muchas acciones distintas, así que se agrupan en
// una sola escritura. `persist(true)` se usa al sembrar el primer proyecto.
export const persist = (immediate = false) => {
    if (persistTimer) clearTimeout(persistTimer);
    if (!immediate) {
        persistTimer = setTimeout(() => {
            persistTimer = null;
            writeNow();
        }, 250);
        return;
    }
    persistTimer = null;
    return writeNow();
};

// Trae del servidor la estructura ya serializada. Si no hay servidor, mantiene
// los proyectos por defecto en memoria y no rompe la UI.
export const hydrate = async() => {
    try {
        const response = await fetch(API_STATE);
        if (!response.ok) return false;
        const data = await response.json();
        const projects = asArray(data.projects, []);
        loading = true;
        if (projects.length) {
            getStore().projects[1](projects);
            getStore().active[1](String(data.activeProject || projects[0].id || ''));
            loadScreen(getActiveScreen() || getScreens()[0]);
        } else {
            getStore().projects[1](DEFAULT_PROJECTS);
            getStore().active[1](DEFAULT_PROJECTS[0].id);
            loadScreen(DEFAULT_PROJECTS[0].screens[0]);
            await persist(true);
        }
        hydrated = true;
        return true;
    } catch {
        hydrated = false;
        return false;
    } finally {
        loading = false;
    }
};

export const isHydrated = () => hydrated;

// Código del screen activo, listo para CodeViewer.
export const getScreenCode = (screen = getActiveScreen()) =>
    screenModule(screen, getActiveProject().name, getScreens());

// Los hooks devuelven el valor reactivo, no la tupla: `tuple.valueOf()` sería el
// propio array [valor, setter, subscribe] y la UI dibujaría funciones.
export const useProjects = () => getStore().projects[0];
export const useActiveProject = () => getStore().active[0];

export const getProjects = () => asArray(read(getStore().projects), DEFAULT_PROJECTS);
export const getActiveProjectId = () => String(read(getStore().active) || DEFAULT_PROJECTS[0].id);

export const getActiveProject = () => {
    const projects = getProjects();
    return projects.find((project) => project.id === getActiveProjectId()) || projects[0] || DEFAULT_PROJECTS[0];
};

export const getScreens = () => asArray(getActiveProject().screens, []);

export const getActiveScreen = () => {
    const screens = getScreens();
    return screens.find((screen) => screen.id === getActiveProject().activeScreen) || screens[0] || null;
};

export const getCanvasFor = (screen) => {
    if (!screen) return [];
    return screen.id === getActiveScreen()?.id
        ? asArray(read(getStore().canvas), [])
        : asArray(screen.canvas, []);
};

export const getSelectedId = () => String(read(getStore().selected) || '');

export const getSelectedNode = () =>
    findNode(asArray(read(getStore().canvas), []), getSelectedId());

// A manually edited FletBox screen module travels with the project and takes
// precedence over generated screen code in the code viewer and project export.
export const saveScreenCodeOverride = async(source) => {
    const code = String(source || '');
    if (!/(^|\n)\s*export\s+default\b/m.test(code)) return false;
    const imports = [...code.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    if (imports.some((name) => name !== 'flet-box')) return false;

    saveCanvas();
    const { projects } = getStore();
    const current = getActiveProject();
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens : asArray(project.screens, []).map((screen) => screen.id === current.activeScreen
                ? { ...screen, codeOverride : code }
                : screen)
        }
        : project));
    return persist(true);
};

export const clearScreenCodeOverride = async() => {
    saveCanvas();
    const { projects } = getStore();
    const current = getActiveProject();
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens : asArray(project.screens, []).map((screen) => {
                if (screen.id !== current.activeScreen) return screen;
                const generated = { ...screen };
                delete generated.codeOverride;
                return generated;
            })
        }
        : project));
    return persist(true);
};

const cloneTree = (node) => ({
    ...node,
    id: newId('node'),
    children: asArray(node?.children, []).map(cloneTree)
});

// El marketplace guarda el árbol, no un HTMLElement: así «usar en lienzo»
// funciona aunque el componente venga de otro proyecto o de otra sesión.
export const getScreenTree = () => ({
    id: newId('node'),
    name: 'Column',
    type: 'Column',
    icon: 'view_column',
    family: 'Layout',
    props: { gap: 8 },
    children: asArray(read(getStore().canvas), []).map(cloneTree)
});

export const addComponentToCanvas = (tree) => {
    if (!tree || typeof tree !== 'object') return null;
    const node = cloneTree(tree);
    const { canvas, selected } = getStore();
    canvas[1]([...asArray(read(canvas), []), node]);
    selected[1](node.id);
    return node;
};

// Guarda el lienzo visible dentro del screen activo del proyecto activo antes de
// cambiar de proyecto o de screen. Sin esto el trabajo anterior se perdería.
const saveCanvas = () => {
    const { projects, active, canvas, selected, showAppBar, showBottomNav } = getStore();
    const id = String(read(active) || '');
    if (!id) return;
    const next = getProjects().map((project) => project.id === id
        ? {
            ...project,
            chrome: {
                ...(project.chrome || {}),
                appBar: asArray(read(canvas), []).find((node) => node?.type === 'AppBar') || null
            },
            screens : asArray(project.screens, []).map((screen) => screen.id === project.activeScreen
                ? {
                    ...screen,
                    canvas : asArray(read(canvas), []).filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                    chrome: {
                        ...(screen.chrome || {}),
                        bottomNav: asArray(read(canvas), []).find((node) => node?.type === 'BottomNavigation') || null,
                        showAppBar: Boolean(read(showAppBar)),
                        showBottomNav: Boolean(read(showBottomNav))
                    },
                    selected: read(selected) ?? null
                }
                : screen)
        }
        : project);
    projects[1](next);
};

const loadScreen = (screen) => {
    const { canvas, selected, showAppBar, showBottomNav, projects } = getStore();
    const activeProject = getActiveProject();
    const nodes = asArray(screen?.canvas, []);
    const legacyAppBar = nodes.find((node) => node?.type === 'AppBar') || null;
    const legacyBottomNav = nodes.find((node) => node?.type === 'BottomNavigation') || null;
    const appBar = activeProject.chrome?.appBar || legacyAppBar;
    const bottomNav = screen?.chrome?.bottomNav || legacyBottomNav;
    loading = true;
    canvas[1]([
        ...(appBar ? [appBar] : []),
        ...nodes.filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
        ...(bottomNav ? [bottomNav] : [])
    ]);
    selected[1](screen?.selected ?? null);
    showAppBar[1](screen?.chrome?.showAppBar ?? Boolean(appBar));
    showBottomNav[1](screen?.chrome?.showBottomNav ?? Boolean(bottomNav));
    if (legacyAppBar || legacyBottomNav || !activeProject.chrome) {
        projects[1](getProjects().map((project) => project.id === activeProject.id
            ? {
                ...project,
                chrome: { ...(project.chrome || {}), appBar: appBar || null },
                screens: asArray(project.screens, []).map((entry) => entry.id === screen?.id
                    ? {
                        ...entry,
                        canvas: asArray(entry.canvas, []).filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                        chrome: { ...(entry.chrome || {}), bottomNav }
                    }
                    : entry)
            }
            : project));
    }
    loading = false;
};

export const setActiveChromeVisibility = (slot, visible) => {
    if (slot === 'appBar' || slot === 'bottomNav') {
        const hook = slot === 'appBar' ? getStore().showAppBar : getStore().showBottomNav;
        hook[1](Boolean(visible));
        saveCanvas();
    } else {
        const { projects } = getStore();
        const current = getActiveProject();
        const key = slot === 'fab' ? 'showFab' : 'showDrawer';
        projects[1](getProjects().map((project) => project.id === current.id
            ? {
                ...project,
                screens: asArray(project.screens, []).map((screen) => screen.id === current.activeScreen
                    ? { ...screen, chrome: { ...(screen.chrome || {}), [key]: Boolean(visible) } }
                    : screen)
            }
            : project));
    }
    persist();
    return true;
};

export const setActiveChromeWidget = (slot, value) => {
    if (!['appBar', 'bottomNav', 'fab', 'drawer'].includes(slot)) return false;
    if (slot === 'appBar' || slot === 'bottomNav') {
        const { canvas, projects, showAppBar, showBottomNav, selected } = getStore();
        const current = getActiveProject();
        const type = slot === 'appBar' ? 'AppBar' : 'BottomNavigation';
        const next = [...asArray(read(canvas), []).filter((node) => node?.type !== type)];
        if (value) next.push(value);
        canvas[1](next);
        const show = Boolean(value);
        (slot === 'appBar' ? showAppBar : showBottomNav)[1](show);
        projects[1](getProjects().map((project) => project.id === current.id
            ? {
                ...project,
                chrome: slot === 'appBar'
                    ? { ...(project.chrome || {}), appBar: value || null }
                    : { ...(project.chrome || {}) },
                screens: asArray(project.screens, []).map((screen) => screen.id === current.activeScreen
                    ? {
                        ...screen,
                        canvas: next.filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                        chrome: {
                            ...(screen.chrome || {}),
                            ...(slot === 'bottomNav' ? { bottomNav: value || null } : {}),
                            ...(slot === 'appBar' ? { showAppBar: show } : { showBottomNav: show })
                        },
                        selected: read(selected) ?? null
                    }
                    : screen)
            }
            : project));
        // Recompose the visible canvas from the just-saved project/screen
        // slots. This prevents an older AppBar or navbar node in the live
        // canvas state from winning on the next Home render.
        loadScreen(getActiveScreen());
        persist();
        return true;
    }
    const { projects } = getStore();
    const current = getActiveProject();
    const key = slot === 'fab' ? 'fab' : 'drawer';
    const visibleKey = slot === 'fab' ? 'showFab' : 'showDrawer';
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens: asArray(project.screens, []).map((screen) => screen.id === current.activeScreen
                ? { ...screen, chrome: { ...(screen.chrome || {}), [key]: value || null, [visibleKey]: Boolean(value) } }
                : screen)
        }
        : project));
    persist();
    return true;
};

export const activeScreenChrome = () => {
    const screen = getActiveScreen();
    const sharedAppBar = getActiveProject().chrome?.appBar || null;
    return {
        appBar: sharedAppBar,
        bottomNav: screen?.chrome?.bottomNav || null,
        fab: screen?.chrome?.fab || null,
        drawer: screen?.chrome?.drawer || null,
        showAppBar: screen?.chrome?.showAppBar ?? Boolean(sharedAppBar),
        showBottomNav: screen?.chrome?.showBottomNav ?? Boolean(screen?.chrome?.bottomNav),
        showFab: screen?.chrome?.showFab ?? Boolean(screen?.chrome?.fab),
        showDrawer: screen?.chrome?.showDrawer ?? Boolean(screen?.chrome?.drawer)
    };
};

export const addProject = (rawName = '') => {
    const { projects, active } = getStore();
    saveCanvas();
    const name = String(rawName || '').trim() || `Proyecto ${getProjects().length + 1}`;
    const entry = makeProject(name);
    projects[1]([...getProjects(), entry]);
    active[1](entry.id);
    loadScreen(entry.screens[0]);
    return entry;
};

export const openProject = (id) => {
    const project = getProjects().find((item) => item.id === id);
    if (!project || id === getActiveProjectId()) return;
    saveCanvas();
    const fresh = getProjects().find((item) => item.id === id) || project;
    getStore().active[1](fresh.id);
    loadScreen(getActiveScreen() || getScreens()[0]);
};

export const renameProject = (id, rawName) => {
    const name = String(rawName || '').trim();
    if (!name) return;
    const { projects } = getStore();
    projects[1](getProjects().map((project) => project.id === id ? { ...project, name } : project));
};

export const deleteProject = (id) => {
    const { projects, active } = getStore();
    const list = getProjects();
    if (list.length <= 1 || !list.some((project) => project.id === id)) return;
    if (id === getActiveProjectId()) {
        saveCanvas();
        const rest = getProjects().filter((project) => project.id !== id);
        projects[1](rest);
        active[1](rest[0].id);
        loadScreen(asArray(rest[0].screens, [])[0]);
    } else {
        projects[1](list.filter((project) => project.id !== id));
    }
};

export const addScreen = (rawName = '') => {
    const { projects } = getStore();
    saveCanvas();
    const current = getActiveProject();
    const name = String(rawName || '').trim() || `Screen ${current.screens.length + 1}`;
    const entry = makeScreen(name);
    projects[1](getProjects().map((project) => project.id === current.id
        ? { ...project, screens : [...asArray(project.screens, []), entry], activeScreen: entry.id }
        : project));
    loadScreen(entry);
    return entry;
};

// Abrir un screen también navega al lienzo: es ahí donde se trabaja cada sección.
export const openScreen = (id) => {
    const current = getActiveProject();
    if (!asArray(current.screens, []).some((screen) => screen.id === id)) return;
    saveCanvas();
    const fresh = getActiveProject();
    const screen = asArray(fresh.screens, []).find((item) => item.id === id);
    if (!screen) return;
    getStore().projects[1](getProjects().map((project) => project.id === fresh.id
        ? { ...project, activeScreen : screen.id }
        : project));
    loadScreen(screen);
    goTo('/home');
};

export const renameScreen = (id, rawName) => {
    const name = String(rawName || '').trim();
    if (!name) return;
    const { projects } = getStore();
    const current = getActiveProject();
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens : asArray(project.screens, []).map((screen) => screen.id === id ? { ...screen, name } : screen)
        }
        : project));
};

export const deleteScreen = (id) => {
    const { projects } = getStore();
    const current = getActiveProject();
    const screens = asArray(current.screens, []);
    if (screens.length <= 1 || !screens.some((screen) => screen.id === id)) return;
    if (id === current.activeScreen) {
        saveCanvas();
        const fresh = getActiveProject();
        const rest = asArray(fresh.screens, []).filter((screen) => screen.id !== id);
        projects[1](getProjects().map((project) => project.id === fresh.id
            ? { ...project, screens : rest, activeScreen: rest[0].id }
            : project));
        loadScreen(rest[0]);
    } else {
        projects[1](getProjects().map((project) => project.id === current.id
            ? { ...project, screens : screens.filter((screen) => screen.id !== id) }
            : project));
    }
};

// La copia de trabajo y el disco se mantienen sincronizados sin que cada
// componente tenga que acordarse de guardar: cualquier cambio de proyecto,
// pantalla activa o lienzo termina en un único PUT al servidor.
const installSync = () => {
    const { projects, active, canvas, showAppBar, showBottomNav } = getStore();
    projects[2](() => { if (!loading) persist(); });
    active[2](() => { if (!loading) persist(); });
    canvas[2](() => {
        if (loading) return;
        saveCanvas();
    });
    showAppBar[2](() => { if (!loading) saveCanvas(); });
    showBottomNav[2](() => { if (!loading) saveCanvas(); });
};

installSync();
