// app.js - Adaptive template (mobile + desktop)
import { runApp, Scaffold, Input, Button, Column, Container, Icon, Row, Text, colors, useState, atLeast, onBreakpointChange, FloatingActionButton, goTo } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { SidePanel } from './components/layouts/SidePanel.js';
import { SideDrawer } from './components/layouts/SideDrawer.js';
import { WidgetCatalog } from './components/layouts/WidgetCatalog.js';
import { WidgetEditor, WidgetEditorDeleteAction } from './components/layouts/WidgetEditor.js';
import { NavigationEditor } from './components/layouts/NavigationEditor.js';
import { openLeftDrawer } from './components/layouts/LeftDrawerController.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';
import { WidgetEditorsScreen } from './screens/WidgetEditorsScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';
import { MarketplaceScreen } from './screens/MarketplaceScreen.js';
import { PiecesScreen } from './screens/PiecesScreen.js';
import { ProjectsScreen } from './screens/ProjectsScreen.js';
import { hydrate } from './database/projects/index.js';


// El FAB y las rutas comparten dos helpers en el objeto global. El cast deja
// claro que es a proposito y evita el TS2339 del chequeo de tipos.
const appWindow = /** @type {any} */ (globalThis);

const routes = {
    '/': { body: RootScreen, appBar: false, bottomBar: false, leftNavBar: false, rightNavBar: false, fab: false },
    '/home': HomeScreen,
    '/about': {
        body: AboutScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: false
    },
    '/profile': ProfileScreen,
    '/projects': {
        body: ProjectsScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: false
    },
    '/settings': {
        body: SettingsScreen,
        leftNavBar: false,
        rightNavBar: false,
        fab: false
    },
    '/editors': {
        body: WidgetEditorsScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: false
    },
    // Herramientas: el catálogo de piezas prefabricadas (chrome, bloques,
    // layout, contenido, entradas...). Trae su propia cabecera con volver y
    // buscador, así que no lleva el chrome de la app.
    '/pieces': {
        body: PiecesScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: false
    },
    // El marketplace deja la pantalla para la galería; sus acciones viven en
    // el FAB global del Scaffold.
    '/marketplace': {
        body: MarketplaceScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: () => FloatingActionButton({
            icon: 'grid_view',
            label: 'Acciones del marketplace',
            actionLayout: 'menu',
            actions: [
                { icon: 'refresh', label: 'Actualizar', onPress: () => appWindow.__refreshMarketplace?. () },
                { icon: 'arrow_back', label: 'Volver al lienzo', onPress: () => goTo('/home') },
                { icon: 'category', label: 'Abrir categorías', onPress: () => appWindow.__openMarketplaceFilters?. () }
            ]
        })
    },
};

// Drawers append themselves to document.body, so they are created once for the
// life of the app: rebuilding one on every render would stack duplicate panels.
// The editor is recreated when opened so it reads the current canvas selection.
let rightDrawerInstance = null;
let rightDrawerMode = 'properties';

const buildRightInspector = (mode = rightDrawerMode, onModeChange) => {
    let currentMode = mode;
    const content = Container({ width: '100%', height: '100%', overflow: 'auto' });
    const tabButton = (label, icon, value) => Button({
        text: label,
        icon,
        size: 'small',
        variant: currentMode === value ? 'filled' : 'outlined',
        bgColor: currentMode === value ? colors.primary : 'transparent',
        color: currentMode === value ? colors.onPrimary : colors.textSecondary,
        borderColor: currentMode === value ? colors.primary : colors.border,
        height: 36,
        borderRadius: 8,
        onPress: () => setMode(value)
    });
    let propsBtn = tabButton('Propiedades', 'tune', 'properties');
    let navBtn = tabButton('Navegación', 'navigation', 'navigation');
    const tabs = Row({ gap: 8, width: '100%', padding: 12, paddingBottom: 0, children: [propsBtn, navBtn] });

    const renderContent = () => {
        const body = currentMode === 'navigation'
            ? NavigationEditor()
            : WidgetEditor();
        content.replaceChildren(body);
        const nextProps = tabButton('Propiedades', 'tune', 'properties');
        const nextNav = tabButton('Navegación', 'navigation', 'navigation');
        tabs.replaceChildren(nextProps, nextNav);
        propsBtn = nextProps;
        navBtn = nextNav;
    };
    const setMode = (next) => {
        if (currentMode === next) return;
        currentMode = next;
        rightDrawerMode = next;
        onModeChange?.(next);
        renderContent();
    };

    const syncMode = (event) => {
        const next = event?.detail?.mode;
        if (next === 'properties' || next === 'navigation') setMode(next);
    };
    if (typeof window !== 'undefined') window.addEventListener('fb:rightPanelMode', syncMode);

    renderContent();
    return Column({ width: '100%', height: '100%', alignItems: 'stretch', children: [tabs, Container({ flex: 1, overflow: 'auto', child: content })] });
};

const getRightDrawer = (mode = rightDrawerMode) => {
    if (rightDrawerInstance) rightDrawerInstance.destroy();
    rightDrawerMode = mode;
    rightDrawerInstance = SideDrawer({
        side: 'right',
        title: mode === 'navigation' ? 'Navegación' : 'Properties',
        subtitle: mode === 'navigation' ? 'Pantalla activa' : 'Inspector',
        actions: mode === 'navigation' ? null : WidgetEditorDeleteAction(),
        child: buildRightInspector(mode, (next) => {
            // Recreate to update drawer header/actions for the selected mode.
            getRightDrawer(next).open();
        })
    });
    return rightDrawerInstance;
};

// El FAB del marketplace abre el mismo drawer derecho que el AppBar usa para
// editar el widget; se expone aqui para que la ruta no tenga que duplicarlo.
const openRightPanel = (mode = 'properties') => {
    rightDrawerMode = mode;
    if (typeof window === 'undefined') return;
    if (atLeast('md')) {
        window.dispatchEvent(new CustomEvent('fb:rightPanelMode', { detail: { mode } }));
    } else {
        getRightDrawer(mode).open();
    }
};

if (typeof window !== 'undefined') {
    appWindow.__openWidgetEditor = () => openRightPanel('properties');
    appWindow.__openNavigationEditor = () => openRightPanel('navigation');
}

let desktopRightPanel = null;
const getDesktopRightPanel = () => {
    if (!desktopRightPanel) {
        desktopRightPanel = SidePanel({
            side: 'right',
            title: 'Panel',
            subtitle: 'Propiedades y navegación',
            actions: WidgetEditorDeleteAction(),
            child: buildRightInspector(rightDrawerMode)
        });
    }
    return desktopRightPanel;
};

let desktopLeftPanel = null;
const getDesktopLeftPanel = () => {
    if (!desktopLeftPanel) {
        let query = '';
        const catalogHost = Container({ width: '100%', height: '100%', overflow: 'auto' });
        const renderCatalog = () => catalogHost.replaceChildren(WidgetCatalog({ query }));
        const searchInput = Input({
            placeholder: 'Search widgets',
            iconLeft: 'search',
            fullWidth: true,
            borderRadius: 8,
            onChange: (value) => { query = String(value || ''); renderCatalog(); }
        });
        renderCatalog();
        desktopLeftPanel = SidePanel({
            side: 'left',
            title: Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Icon({ name: 'widgets', size: 20, color: colors.primary }),
                    Text({ text: 'flet-box-UI-studio', size: 18, weight: 'bold', color: colors.text })
                ]
            }),
            subtitle: searchInput,
            footer: '60 widgets · arrastra al teléfono',
            child: catalogHost
        });
    }
    return desktopLeftPanel;
};

const MyApp = () => {
    const [isWide, setIsWide] = useState('isWide', atLeast('md'));
    onBreakpointChange(() => setIsWide(atLeast('md')));

    const isMobile = !isWide.valueOf();

    // Estado para configuración de chrome - por defecto valores profesionales
    const [drawerConfig, setDrawerConfig] = useState({
        side: 'left',
        width: 280,
        title: 'Menú',
        subtitle: 'Navegación principal',
        blur: true,
        blurIntensity: 4
    });

    const [bottomNavConfig, setBottomNavConfig] = useState({
        items: [
            { icon: 'home', label: 'Inicio', route: '/home' },
            { icon: 'search', label: 'Buscar', route: '/about' },
            { icon: 'person', label: 'Perfil', route: '/profile' }
        ],
        height: 65,
        margin: 0,
        currentIndex: 0
    });

    const [leftNavConfig, setLeftNavConfig] = useState({
        items: [
            { icon: 'home', label: 'Inicio' },
            { icon: 'explore', label: 'Buscar' },
            { icon: 'person', label: 'Perfil' }
        ],
        height: 56,
        margin: 0,
        currentIndex: 0
    });

    const openLeftDrawer = () => {
        // Toggle drawer state
        setDrawerConfig(prev => ({
            ...prev,
            side: prev.side === 'left' ? 'right' : 'left'
        }));
    };

    const rightDrawerInstance = null;

    const getRightDrawer = () => {
        if (rightDrawerInstance) rightDrawerInstance.destroy();
        return SideDrawer({
            side: drawerConfig.side,
            title: drawerConfig.title,
            subtitle: drawerConfig.subtitle,
            blur: drawerConfig.blur,
            blurIntensity: drawerConfig.blurIntensity,
            width: drawerConfig.width,
            onClose: () => setDrawerConfig(prev => ({ ...prev, side: 'left' }))
        });
    };

    return Scaffold({
        routes,
        appBar: isMobile ? false : AppBarComponent({
            title: 'flet-box-UI-studio',
            isMobile,
            onMenu: openLeftDrawer,
            onEdit: () => getRightDrawer().open()
        }),
        // Configuración flexible de drawer con props modificables
        drawer: isMobile ? () => getRightDrawer() : null,
        // Configuración flexible de navbar horizontal (desktop)
        leftNavBar: !isMobile ? () => getDesktopLeftPanel() : null,
        rightNavBar: !isMobile ? () => getDesktopRightPanel() : null,
        leftNavBarWidth: 320,
        rightNavBarWidth: 320,
        backgroundColor: colors.background
    });
};

// Los proyectos se leen del servidor aparte (flet-box-UI-server). Si no está
// levantado, la app sigue con los proyectos por defecto en memoria.
hydrate();

runApp(MyApp, 'root');
