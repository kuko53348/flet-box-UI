// database/projects/index.js
// Proyectos del creador de apps. RamStore es la copia de trabajo; el estado
// persistido vive en ../flet-box-UI-server/projects/. Al abrir la app se lee
// GET /api/state y los cambios se escriben solo al guardar a mano con
// PUT /api/state (botón Guardar; ver saveNow). Exportar/importar también
// escriben, porque son operaciones explícitas del usuario.
// Un proyecto tiene screens; un screen tiene su propio lienzo y su módulo JS.
import { colors, goTo, useState } from 'flet-box';
import { screenModule, serializeState } from './serialize.js';
import { findNode, getWidgetCodeDiagnostic, parseWidgetTreeFromCode, registerReusableComponentResolver } from '../widgetPreview.js';

const newId = (prefix) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const makeScreen = (name) => ({
    id: newId('screen'),
    name,
    canvas: [],
    layout: {},
    chrome: {
        appBar: { id: newId('widget'), name: 'AppBar', type: 'AppBar', props: { title: 'flet-box', icon: 'menu', backgroundColor: colors.surface, titleColor: colors.text, iconColor: colors.textSecondary, rightActions: [{ icon: 'more_vert', screenId: '' }] }, children: [{ id: newId('widget'), name: 'Icon', type: 'Icon', props: { name: 'menu', size: 24 }, children: [] }] },
        bottomNav: { id: newId('widget'), name: 'Navbar', type: 'BottomNavigation', props: { items: [] }, children: [] },
        fab: null,
        drawer: {
            position: 'left',
            width: 280,
            blur: true,
            blurIntensity: 4,
            margin: 0,
            borderRadius: 24,
            elevation: 4,
            header: { type: 'text', title: 'flet-box', subtitle: 'Menú principal', image: '' },
            footer: { type: 'text', text: 'v1.0.0', label: '', icon: '', screenId: '' },
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ]
        },
        showAppBar: true,
        showBottomNav: true,
        showFab: false,
        showDrawer: false
    },
    selected: null
});

const makeProject = (name) => {
    const screens = [makeScreen('Home'), makeScreen('About'), makeScreen('Profile')];
    return {
        id: newId('project'),
        name,
        screens,
        components: [],
        chrome: { appBar: null, bottomNav: null },
        activeScreen: screens[0].id
    };
};

const DEFAULT_PROJECTS = [makeProject('flet-box')];
const API_STATE = '/api/state';

// Preferencia local de sesión: el último proyecto/pantalla abiertos. Con el
// guardado manual, refrescar recarga el estado del servidor y sin esto
// siempre volverías al proyecto activo guardado, no al que tenías abierto.
const ACTIVE_PROJECT_STORAGE_KEY = 'fletbox-active-project';
const ACTIVE_SCREENS_STORAGE_KEY = 'fletbox-active-screens';
const storageWindow = () => (typeof window !== 'undefined' ? window : null);
const readStoredActiveProject = () => {
    try {
        return storageWindow()?.localStorage.getItem(ACTIVE_PROJECT_STORAGE_KEY) || null;
    } catch {
        return null;
    }
};
const rememberActiveProject = (id) => {
    try {
        if (id) storageWindow()?.localStorage.setItem(ACTIVE_PROJECT_STORAGE_KEY, String(id));
    } catch {
        // Sin storage la preferencia simplemente no persiste.
    }
};
const readStoredActiveScreens = () => {
    try {
        return JSON.parse(storageWindow()?.localStorage.getItem(ACTIVE_SCREENS_STORAGE_KEY) || '{}');
    } catch {
        return {};
    }
};
const rememberActiveScreen = (projectId, screenId) => {
    try {
        if (!projectId || !screenId) return;
        const screens = readStoredActiveScreens();
        screens[projectId] = screenId;
        storageWindow()?.localStorage.setItem(ACTIVE_SCREENS_STORAGE_KEY, JSON.stringify(screens));
    } catch {
        // Sin storage la preferencia simplemente no persiste.
    }
};
export const SCREEN_SELECTION_ID = '__screen__';

let store = null;
let loading = false;
let hydrated = false;
let unloadGuardInstalled = false;

const getStore = () => {
    if (!store) {
        store = {
            projects: useState('builder.projects', DEFAULT_PROJECTS),
            active: useState('builder.activeProject', DEFAULT_PROJECTS[0].id),
            canvas: useState('builder.canvas', []),
            selected: useState('builder.selected', null),
            screenLayout: useState('builder.screenLayout', {}),
            showAppBar: useState('builder.showAppBar', false),
            showBottomNav: useState('builder.showBottomNav', false),
            // Contenido aislado: id del widget cuyos hijos ocupan el lienzo
            // entero (el editor de contenido de un Carousel, Tabs, Modal…).
            contentTarget: useState('builder.contentTarget', ''),
            // Escenario de aviso/mensaje del tab Modales: también pertenece a
            // la pantalla abierta y se limpia al cambiar de pantalla.
            overlayStage: useState('builder.overlayStage', ''),
            dirty: useState('builder.dirty', false)
        };
        store.canvas[2](persistCanvasChanges);
        store.active[2](() => rememberActiveProject(read(store.active)));
    }
    return store;
};

// `value` es el getter público que añadió el framework: leer `hook[0].valueOf()`
// era válido, pero `tuple.valueOf()` devolvía la tupla entera y era fácil caer
// en ese error. El getter funciona igual para la tupla y para el valor reactivo.
const read = (hook) => hook.value;
const asArray = (value, fallback) => Array.isArray(value) ? value : fallback;

const normalizeScreenLayout = (layout = {}) => {
    const next = /** @type {any} */ ({ ...(layout || {}) });
    const paddingSides = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
    if (paddingSides.every((side) => next[side] !== undefined) && paddingSides.every((side) => next[side] === next[paddingSides[0]])) {
        next.padding = next[paddingSides[0]];
        paddingSides.forEach((side) => delete next[side]);
    }
    return next;
};

const unwrapLegacyScreenRoot = (nodes) => {
    let result = asArray(nodes, []);
    let changed = false;
    while (result.length === 1) {
        const wrapper = result[0];
        const props = wrapper?.props || {};
        const children = asArray(wrapper?.children, []);
        const isGeneratedShell = (wrapper?.type || wrapper?.name) === 'Column'
            && Object.keys(props).length === 1
            && props.gap === 0
            && children.length === 1
            && (children[0]?.type || children[0]?.name) === 'Column';
        if (!isGeneratedShell) break;
        result = children;
        changed = true;
    }
    return { nodes: result, changed };
};

const persistCanvasChanges = () => {
    if (loading) return;
    saveCanvas();
    persist();
};

const snapshot = () => serializeState(getProjects(), getActiveProjectId());

const setDirty = (value) => {
    if (read(getStore().dirty) === value) return;
    getStore().dirty[1](value);
    if (value && !unloadGuardInstalled && typeof window !== 'undefined') {
        unloadGuardInstalled = true;
        window.addEventListener('beforeunload', (event) => {
            if (!isDirty()) return;
            event.preventDefault();
            event.returnValue = '';
        });
    }
};

export const isDirty = () => Boolean(read(getStore().dirty));
export const useDirty = () => getStore().dirty[0];

// Revisión de cambios sin guardar: writeNow solo limpia el dirty si nadie
// editó mientras el PUT estaba en vuelo. Sin esto, una edición durante el
// guardado quedaba marcada como guardada (y el aviso de cierre no saltaba)
// aunque nunca llegó al servidor.
let saveRevision = 0;

const writeNow = async() => {
    const revisionAtSnapshot = saveRevision;
    try {
        const response = await fetch(API_STATE, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(snapshot())
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (revisionAtSnapshot === saveRevision) setDirty(false);
        return true;
    } catch (error) {
        // Sin servidor la app sigue funcionando en memoria: es el modo que
        // teníamos antes y el que usa quien abre la SPA con un servidor estático.
        console.warn('No se pudo guardar el proyecto en el servidor:', error);
        return false;
    }
};

// Guardado manual: las mutaciones solo marcan el proyecto como sin guardar;
// nada se escribe hasta que el usuario pulsa Guardar (saveNow) o una
// operación explícita escribe con persist(true) — sembrar el primer
// proyecto, exportar o importar.
export const persist = (immediate = false) => {
    if (!immediate) {
        // Cada marca de cambio sube la revisión, aunque el dirty ya fuera
        // true: es lo que permite a writeNow no borrar cambios posteriores.
        saveRevision += 1;
        setDirty(true);
        return undefined;
    }
    return writeNow();
};

export const saveNow = async() => {
    saveCanvas();
    return writeNow();
};

// Captura el lienzo actual antes de exportar, incluso si el usuario no cambió
// de pantalla después de su última edición.
export const prepareProjectForExport = async(projectId) => {
    saveCanvas();
    const project = getProjects().find((entry) => entry.id === projectId) || null;
    await persist(true);
    return project;
};

// Trae del servidor la estructura ya serializada. Si no hay servidor, mantiene
// los proyectos por defecto en memoria y no rompe la UI.
export const hydrate = async() => {
    // En un host estático (GitHub Pages) no hay servidor detrás: ni se
    // pide /api/state (404 en consola) ni se persiste nada; el Studio
    // arranca con los proyectos por defecto, igual que sin conexión.
    if (typeof location !== 'undefined' && location.hostname.endsWith('.github.io')) {
        loading = true;
        try {
            getStore().projects[1](DEFAULT_PROJECTS);
            getStore().active[1](DEFAULT_PROJECTS[0].id);
            loadScreen(DEFAULT_PROJECTS[0].screens[0]);
            hydrated = true;
            return true;
        } catch {
            hydrated = false;
            return false;
        } finally {
            loading = false;
        }
    }
    try {
        const response = await fetch(API_STATE);
        if (!response.ok) return false;
        const data = await response.json();
        const projects = asArray(data.projects, []);
        loading = true;
        if (projects.length) {
            getStore().projects[1](projects);
            const preferredProjectId = readStoredActiveProject();
            const chosenProjectId = projects.some((project) => project.id === preferredProjectId)
                ? preferredProjectId
                : String(data.activeProject || projects[0].id || '');
            getStore().active[1](chosenProjectId);
            const preferredScreenId = readStoredActiveScreens()[chosenProjectId];
            const preferredScreen = getScreens().find((screen) => screen.id === preferredScreenId);
            if (preferredScreen && preferredScreen.id !== getActiveProject().activeScreen) {
                // La preferida manda también en la copia en memoria: cualquier
                // loadScreen(getActiveScreen()) posterior del arranque debe
                // encontrarla a ella, no la del estado guardado en servidor.
                getStore().projects[1](getProjects().map((project) => project.id === chosenProjectId
                    ? { ...project, activeScreen: preferredScreen.id }
                    : project));
            }
            loadScreen(preferredScreen || getActiveScreen() || getScreens()[0]);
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
    screenModule(screen, getActiveProject().name, getScreens(), getProjectComponents());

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

// Un lienzo nuevo arranca en la esquina superior izquierda, no centrado: el
// usuario coloca cada widget donde quiere y la rejilla de alineación del
// inspector enseña la celda activa (arriba a la izquierda) desde el minuto uno.
const defaultScreenLayout = () => ({
    width: '100%',
    height: '100%',
    gap: 4,
    padding: 8,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    backgroundColor: colors.card
});

export const getActiveScreenLayout = () => normalizeScreenLayout({ ...defaultScreenLayout(), ...(getActiveScreen()?.layout || {}) });

export const updateActiveScreenLayout = (patch = {}) => {
    const { screenLayout } = getStore();
    const nextLayout = normalizeScreenLayout({ ...(read(screenLayout) || {}), ...(patch || {}) });
    screenLayout[1](nextLayout);
    saveCanvas();
    return nextLayout;
};

export const getCanvasFor = (screen) => {
    if (!screen) return [];
    return screen.id === getActiveScreen()?.id
        ? asArray(read(getStore().canvas), [])
        : asArray(screen.canvas, []);
};

// Editor de contenido aislado: el widget cuyo slot ocupa el lienzo. Se
// escribe como estado reactivo para que el lienzo y el catálogo lo vean
// al instante; el nodo se busca siempre en el lienzo vivo (nunca se guarda
// una copia del árbol).
export const getContentTargetId = () => String(read(getStore().contentTarget) || '');
export const useContentTargetId = () => getStore().contentTarget[0];
export const setContentTarget = (id = '') => {
    getStore().contentTarget[1](String(id || ''));
    return String(id || '');
};
export const getContentTargetNode = () =>
    findNode(asArray(read(getStore().canvas), []), getContentTargetId());
// Edita los hijos del widget aislado dentro del árbol completo: el lienzo
// solo los muestra, el proyecto sigue siendo un único árbol serializable.
export const updateContentTargetChildren = (updater) => {
    const id = getContentTargetId();
    if (!id || typeof updater !== 'function') return false;
    const { canvas } = getStore();
    const patch = (nodes) => asArray(nodes, []).map((node) => node.id === id
        ? { ...node, children: updater(asArray(node.children, [])) }
        : { ...node, children: patch(node.children) });
    canvas[1](patch(asArray(read(canvas), [])));
    return true;
};
// Limpiar desde la barra superior en modo contenido vacía el slot, no la
// pantalla: las etiquetas de Tabs/Stepper acompañan a sus paneles.
export const clearContentTargetCanvas = () => {
    const id = getContentTargetId();
    if (!id) return false;
    const { canvas } = getStore();
    const patch = (nodes) => asArray(nodes, []).map((node) => {
        if (node.id !== id) return { ...node, children: patch(node.children) };
        const type = node.type || node.name;
        const props = { ...(node.props || {}) };
        if (type === 'Tabs') props.tabs = [];
        if (type === 'Stepper') props.steps = [];
        return { ...node, props, children: [] };
    });
    canvas[1](patch(asArray(read(canvas), [])));
    return true;
};

export const getSelectedId = () => String(read(getStore().selected) || '');

export const getSelectedNode = () =>
    findNode(asArray(read(getStore().canvas), []), getSelectedId());

export const updateSelectedNodeProps = (patch = {}) => {
    const { canvas } = getStore();
    const id = getSelectedId();
    if (!id) return false;
    const patchTree = (nodes) => asArray(nodes, []).map((node) => {
        if (node.id === id) return { ...node, props: { ...(node.props || {}), ...patch } };
        return { ...node, children: patchTree(node.children) };
    });
    canvas[1](patchTree(asArray(read(canvas), [])));
    return true;
};

// Bloqueo desde el panel Capas: el nodo guarda `_locked` en sus props; el
// lienzo lo dibuja sin arrastre ni selección mientras dura el bloqueo.
export const setNodeLocked = (id, locked) => {
    const { canvas } = getStore();
    if (!id) return false;
    const patchTree = (nodes) => asArray(nodes, []).map((node) => {
        if (node.id === id) return { ...node, props: { ...(node.props || {}), _locked: Boolean(locked) } };
        return { ...node, children: patchTree(node.children) };
    });
    canvas[1](patchTree(asArray(read(canvas), [])));
    return true;
};

const canvasWithScreenCode = (parsedRoot) => {
    const { canvas, selected, screenLayout } = getStore();
    const currentCanvas = asArray(read(canvas), []);
    const chromeNodes = currentCanvas.filter((node) => ['AppBar', 'BottomNavigation'].includes(node?.type || node?.name));
    const isRootColumn = (parsedRoot?.type || parsedRoot?.name) === 'Column';
    const nextCanvas = [...chromeNodes, ...(isRootColumn ? asArray(parsedRoot.children, []) : [parsedRoot])];
    canvas[1](nextCanvas);
    if (isRootColumn) screenLayout[1](normalizeScreenLayout(parsedRoot.props || {}));
    selected[1](SCREEN_SELECTION_ID);
    return nextCanvas;
};

// Vista previa al escribir: solo reemplaza el canvas mientras el módulo tiene
// un árbol estático completo. El hook normal persiste el árbol con su debounce.
export const previewScreenCode = (source) => {
    const code = String(source || '');
    if (getWidgetCodeDiagnostic(code)?.severity === 'error') return false;
    const parsedRoot = parseWidgetTreeFromCode(code);
    if (!parsedRoot) return false;
    const nextCanvas = canvasWithScreenCode(parsedRoot);
    const current = getActiveProject();
    const { projects } = getStore();
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens: asArray(project.screens, []).map((screen) => {
                if (screen.id !== current.activeScreen) return screen;
                const isRootColumn = (parsedRoot.type || parsedRoot.name) === 'Column';
                const updated = {
                    ...screen,
                    canvas: nextCanvas.filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                    layout: isRootColumn ? normalizeScreenLayout(parsedRoot.props || {}) : {},
                    selected: SCREEN_SELECTION_ID
                };
                delete updated.codeOverride;
                return updated;
            })
        }
        : project));
    persist();
    return true;
};

// A manually edited FletBox screen module travels with the project and takes
// precedence over generated screen code in the code viewer and project export.
export const saveScreenCodeOverride = async(source) => {
    const code = String(source || '');
    if (!/(^|\n)\s*export\s+default\b/m.test(code)) return false;
    if (getWidgetCodeDiagnostic(code)?.severity === 'error') return false;
    const parsedRoot = parseWidgetTreeFromCode(code);

    saveCanvas();
    const { projects } = getStore();
    const current = getActiveProject();
    const nextCanvas = parsedRoot ? canvasWithScreenCode(parsedRoot) : asArray(read(getStore().canvas), []);
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens: asArray(project.screens, []).map((screen) => {
                if (screen.id !== current.activeScreen) return screen;
                if (!parsedRoot) return { ...screen, codeOverride: code };
                const isRootColumn = (parsedRoot.type || parsedRoot.name) === 'Column';
                const updated = {
                    ...screen,
                    canvas: nextCanvas.filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                    layout: isRootColumn ? normalizeScreenLayout(parsedRoot.props || {}) : {},
                    selected: SCREEN_SELECTION_ID
                };
                delete updated.codeOverride;
                return updated;
            })
        }
        : project));
    const saved = await persist(true);
    return { saved, applied: Boolean(parsedRoot) };
};

export const clearScreenCodeOverride = async() => {
    saveCanvas();
    const { projects } = getStore();
    const current = getActiveProject();
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens: asArray(project.screens, []).map((screen) => {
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
    icon: 'view_stream',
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

const makeComponentInstance = (definition) => {
    const root = definition?.tree;
    if (!root || typeof root !== 'object') return null;
    return {
        id: newId('instance'),
        name: root.name || root.type || definition.name || 'Component',
        type: root.type || root.name || 'Container',
        icon: definition.icon || root.icon || 'widgets',
        family: 'Mis componentes',
        componentId: definition.id,
        props: { ...(root.props || {}) },
        children: []
    };
};

export const getProjectComponents = (project = getActiveProject()) => asArray(project?.components, []);

export const addReusableComponentToCanvas = (tree, metadata = {}) => {
    if (!tree || typeof tree !== 'object') return null;
    const { projects, active, canvas, selected } = getStore();
    const projectId = String(read(active) || '');
    let added = null;
    projects[1](getProjects().map((project) => {
        if (project.id !== projectId) return project;
        const sourceId = String(metadata.sourceId || '');
        const components = asArray(project.components, []);
        let definition = sourceId ? components.find((component) => component.sourceId === sourceId) : null;
        if (!definition) {
            definition = {
                id: newId('component'),
                sourceId: sourceId || null,
                name: String(metadata.name || tree.name || tree.type || 'Componente'),
                description: String(metadata.description || ''),
                icon: String(metadata.icon || tree.icon || 'widgets'),
                tree: cloneTree(tree),
                createdAt: Date.now()
            };
            project = { ...project, components: [...components, definition] };
        }
        added = makeComponentInstance(definition);
        return project;
    }));
    if (!added) return null;
    canvas[1]([...asArray(read(canvas), []), added]);
    selected[1](added.id);
    persist();
    return added;
};

export const addReusableComponentInstanceToCanvas = (componentId) => {
    const definition = getProjectComponents().find((item) => item.id === componentId);
    const instance = makeComponentInstance(definition);
    if (!instance) return null;
    const { canvas, selected } = getStore();
    canvas[1]([...asArray(read(canvas), []), instance]);
    selected[1](instance.id);
    persist();
    return instance;
};

// Guarda el lienzo visible dentro del screen activo del proyecto activo antes de
// cambiar de proyecto o de screen. Sin esto el trabajo anterior se perdería.
const saveCanvas = () => {
    const { projects, active, canvas, selected, screenLayout, showAppBar, showBottomNav } = getStore();
    const id = String(read(active) || '');
    if (!id) return;
    const next = getProjects().map((project) => project.id === id
        ? {
            ...project,
            chrome: {
                ...(project.chrome || {}),
                appBar: asArray(read(canvas), []).find((node) => node?.type === 'AppBar') || project.chrome?.appBar || null,
                bottomNav: asArray(read(canvas), []).find((node) => node?.type === 'BottomNavigation') || project.chrome?.bottomNav || null
            },
            screens: asArray(project.screens, []).map((screen) => screen.id === project.activeScreen
                ? {
                    ...screen,
                    layout: normalizeScreenLayout(read(screenLayout) || {}),
                    canvas: asArray(read(canvas), []).filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                    chrome: {
                        ...(screen.chrome || {}),
                        // Usamos el valor del switch global si el usuario lo tocó, o mantenemos el estado del nodo
                        showAppBar: read(showAppBar) !== false, // Si es false/undefined, ponemos false
                        showBottomNav: read(showBottomNav) !== false
                    },
                    selected: read(selected) ?? null
                }
                : screen)
        }
        : project);
    projects[1](next);
};

const loadScreen = (screen) => {
    const { canvas, selected, screenLayout, showAppBar, showBottomNav, contentTarget, overlayStage, projects } = getStore();
    // El contenido aislado pertenece a la pantalla abierta: al cambiar de
    // pantalla o proyecto se vuelve al lienzo completo. El escenario de
    // aviso/mensaje (tab Modales) se limpia igual: si quedaba, reaparecía
    // al volver a la pantalla anterior o se aplicaba a un id de otra.
    contentTarget[1]('');
    overlayStage[1]('');
    const activeProject = getActiveProject();
    if (screen?.id) rememberActiveScreen(activeProject.id, screen.id);
    const rawNodes = asArray(screen?.canvas, []);
    const nodes = rawNodes;
    const normalized = unwrapLegacyScreenRoot(nodes.filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'));
    const normalizedLayout = normalizeScreenLayout(screen?.layout || {});
    const layoutChanged = Boolean(screen?.layout) && JSON.stringify(normalizedLayout) !== JSON.stringify(screen.layout);
    const legacyAppBar = nodes.find((node) => node?.type === 'AppBar') || null;
    const legacyBottomNav = nodes.find((node) => node?.type === 'BottomNavigation') || null;
    const appBar = activeProject.chrome?.appBar || legacyAppBar;
    const bottomNav = activeProject.chrome?.bottomNav || screen?.chrome?.bottomNav || legacyBottomNav;
    loading = true;
    canvas[1]([
        ...(appBar ? [appBar] : []),
        ...normalized.nodes,
        ...(bottomNav ? [bottomNav] : [])
    ]);
    const storedSelection = screen?.selected ?? null;
    selected[1](normalized.changed && storedSelection && !findNode(normalized.nodes, String(storedSelection))
        ? SCREEN_SELECTION_ID
        : storedSelection);
    screenLayout[1](normalizeScreenLayout({ ...defaultScreenLayout(), ...(screen?.layout || {}) }));
    showAppBar[1](screen?.chrome?.showAppBar === true);
    showBottomNav[1](screen?.chrome?.showBottomNav === true);
    if (legacyAppBar || legacyBottomNav || !activeProject.chrome) {
        projects[1](getProjects().map((project) => project.id === activeProject.id
            ? {
                ...project,
                chrome: { ...(project.chrome || {}), appBar: appBar || null, bottomNav: bottomNav || null },
                screens: asArray(project.screens, []).map((entry) => entry.id === screen?.id
                    ? {
                        ...entry,
                        canvas: asArray(entry.canvas, []).filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                        chrome: { ...(entry.chrome || {}), showAppBar: entry.chrome?.showAppBar === true, showBottomNav: entry.chrome?.showBottomNav === true }
                    }
                    : entry)
            }
            : project));
    }
    loading = false;
    if (normalized.changed || layoutChanged) {
        projects[1](getProjects().map((project) => project.id === activeProject.id
            ? {
                ...project,
                screens: asArray(project.screens, []).map((entry) => entry.id === screen?.id
                    ? {
                        ...entry,
                        ...(normalized.changed ? { canvas: normalized.nodes } : {}),
                        ...(layoutChanged ? { layout: normalizedLayout } : {})
                    }
                    : entry)
            }
            : project));
        persist();
    }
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

// Vacía el cuerpo del lienzo y conserva el chrome (AppBar/Navbar). El borrado
// de una pantalla completa no debe obligar a reconstruir la navegación.
export const clearActiveScreenCanvas = () => {
    const { canvas, selected } = getStore();
    const chromeNodes = asArray(read(canvas), [])
        .filter((node) => ['AppBar', 'BottomNavigation'].includes(String(node?.type || node?.name || '')));
    canvas[1](chromeNodes);
    selected[1](null);
    persist();
    return true;
};

export const setActiveChromeWidget = (slot, value) => { if (!['appBar', 'bottomNav', 'fab', 'drawer'].includes(slot)) return false;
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
                    : { ...(project.chrome || {}), bottomNav: value || null },
                screens: asArray(project.screens, []).map((screen) => screen.id === current.activeScreen
                    ? {
                        ...screen,
                        canvas: next.filter((node) => node?.type !== 'AppBar' && node?.type !== 'BottomNavigation'),
                        chrome: {
                            ...(screen.chrome || {}),
                            ...(slot === 'appBar' ? { showAppBar: show } : { showBottomNav: show })
                        },
                        selected: read(selected) ?? null
                    }
                    : { ...screen, chrome: { ...(screen.chrome || {}), [slot === 'appBar' ? 'showAppBar' : 'showBottomNav']: show } })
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
    const project = getActiveProject();
    const sharedAppBar = project.chrome?.appBar || null;
    const sharedBottomNav = project.chrome?.bottomNav || screen?.chrome?.bottomNav || null;
    return {
        appBar: sharedAppBar,
        bottomNav: sharedBottomNav,
        fab: screen?.chrome?.fab || null,
        drawer: screen?.chrome?.drawer || null,
        showAppBar: screen?.chrome?.showAppBar === true,
        showBottomNav: screen?.chrome?.showBottomNav === true,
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

// El icono original optimizado viaja con el proyecto; las versiones PWA y
// maskable se generan al exportar para no duplicar imágenes en el estado.
export const updateProjectIcon = (id, source) => {
    const { projects } = getStore();
    const data = String(source || '');
    if (data && (!/^data:image\/webp;base64,/.test(data) || data.length > 450_000)) return false;
    projects[1](getProjects().map((project) => project.id === id
        ? { ...project, appIcon: data ? { source: data } : null }
        : project));
    persist();
    return true;
};

export const updateProjectExportSettings = (id, settings) => {
    const { projects } = getStore();
    const current = getProjects().find((project) => project.id === id);
    if (!current) return false;
    projects[1](getProjects().map((project) => project.id === id
        ? { ...project, exportSettings: { ...(project.exportSettings || {}), ...settings } }
        : project));
    persist();
    return true;
};

export const getProjectDatasets = (project = getActiveProject()) =>
    asArray(project?.datasets, []);

// Un dataset vive en el proyecto: nombre, las claves detectadas y las filas.
// Guardar con el mismo nombre lo reemplaza; es la unidad que un widget puede
// cablear después.
/**
 * @param {{ name?: string, keys?: any[], rows?: any[] }} [dataset]
 */
export const saveProjectDataset = ({ name, keys = [], rows = [] } = {}) => {
    const { projects } = getStore();
    const project = getActiveProject();
    const cleanName = String(name || '').trim();
    if (!project || !cleanName || !Array.isArray(rows) || !rows.length) return false;
    const next = [
        ...getProjectDatasets(project).filter((entry) => entry.name !== cleanName),
        { name: cleanName, keys: asArray(keys, []), rows }
    ];
    projects[1](getProjects().map((entry) => entry.id === project.id
        ? { ...entry, datasets: next }
        : entry));
    persist();
    return true;
};

export const deleteProjectDataset = (name) => {
    const { projects } = getStore();
    const project = getActiveProject();
    if (!project) return false;
    const key = String(name || '');
    const rest = getProjectDatasets(project).filter((entry) => entry.name !== key);
    if (rest.length === getProjectDatasets(project).length) return false;
    projects[1](getProjects().map((entry) => entry.id === project.id
        ? { ...entry, datasets: rest }
        : entry));
    persist();
    return true;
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
    entry.chrome.showAppBar = Boolean(current.chrome?.appBar);
    entry.chrome.showBottomNav = Boolean(current.chrome?.bottomNav || current.screens?.some((screen) => screen?.chrome?.bottomNav));
    projects[1](getProjects().map((project) => project.id === current.id
        ? { ...project, screens: [...asArray(project.screens, []), entry], activeScreen: entry.id }
        : project));
    loadScreen(entry);
    return entry;
};

// Una plantilla del marketplace es una pantalla completa: se aplica creando un
// screen nuevo (nunca pisando el actual) y soltando el árbol clonado en su
// lienzo, con el chrome AppBar/Navbar del proyecto conservado fuera del cuerpo.
export const applyTemplateToScreen = (tree, metadata = {}) => {
    if (!tree || typeof tree !== 'object') return null;
    const baseName = String(metadata.name || tree.name || 'Plantilla').trim() || 'Plantilla';
    const taken = new Set(getScreens().map((screen) => String(screen?.name || '')));
    let name = baseName;
    for (let copy = 2; taken.has(name); copy += 1) name = `${baseName} ${copy}`;
    const screen = addScreen(name);
    if (!screen) return null;
    const root = cloneTree(tree);
    const { canvas, selected, screenLayout } = getStore();
    const current = asArray(read(canvas), []);
    const appBar = current.find((node) => (node?.type || node?.name) === 'AppBar') || null;
    const bottomNav = current.find((node) => (node?.type || node?.name) === 'BottomNavigation') || null;
    const isRootColumn = (root?.type || root?.name) === 'Column';
    const body = (isRootColumn ? asArray(root.children, []) : [root])
        .filter((node) => node && !['AppBar', 'BottomNavigation'].includes(node?.type || node?.name));
    canvas[1]([
        ...(appBar ? [appBar] : []),
        ...body,
        ...(bottomNav ? [bottomNav] : [])
    ]);
    if (isRootColumn) {
        screenLayout[1](normalizeScreenLayout({ ...defaultScreenLayout(), ...(root.props || {}) }));
    }
    selected[1](body[0]?.id || SCREEN_SELECTION_ID);
    persist();
    return screen;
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
        ? { ...project, activeScreen: screen.id }
        : project));
    loadScreen(screen);
    goTo('/home');
};

registerReusableComponentResolver((componentId) => {
    const components = getProjectComponents();
    return componentId == null
        ? components
        : components.find((component) => component.id === componentId) || null;
});

export const renameScreen = (id, rawName) => {
    const name = String(rawName || '').trim();
    if (!name) return;
    const { projects } = getStore();
    const current = getActiveProject();
    projects[1](getProjects().map((project) => project.id === current.id
        ? {
            ...project,
            screens: asArray(project.screens, []).map((screen) => screen.id === id ? { ...screen, name } : screen)
        }
        : project));
};

export const deleteScreen = (id) => {
    const { projects } = getStore();
    const current = getActiveProject();
    const screens = asArray(current.screens, []);
    // La primera pantalla es la root: es la ruta "/" de la app exportada, así
    // que se conserva siempre. Las demás se pueden borrar aunque quede sola.
    const root = screens[0];
    if (!root || !id || id === root.id || !screens.some((screen) => screen.id === id)) return;
    saveCanvas();
    const fresh = getActiveProject();
    const rest = asArray(fresh.screens, []).filter((screen) => screen.id !== id);
    const nextActive = rest.find((screen) => screen.id === fresh.activeScreen) || rest[0];
    projects[1](getProjects().map((project) => project.id === fresh.id
        ? { ...project, screens: rest, activeScreen: nextActive?.id || '' }
        : project));
    if (id === fresh.activeScreen) loadScreen(nextActive);
};

// La copia de trabajo y el disco se mantienen sincronizados sin que cada
// componente tenga que acordarse de guardar: cualquier cambio de proyecto,
// pantalla activa o lienzo termina en un único PUT al servidor.
const installSync = () => {
    const { projects, active, canvas, screenLayout, showAppBar, showBottomNav } = getStore();
    projects[2](() => { if (!loading) persist(); });
    active[2](() => { if (!loading) persist(); });
    canvas[2](() => {
        if (loading) return;
        saveCanvas();
    });
    showAppBar[2](() => { if (!loading) saveCanvas(); });
    showBottomNav[2](() => { if (!loading) saveCanvas(); });
    screenLayout[2](() => { if (!loading) saveCanvas(); });
};

installSync();
