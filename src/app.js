// app.js - Adaptive template (mobile + desktop)
import { runApp, Scaffold, Input, Column, colors, useState, atLeast, onBreakpointChange, FloatingActionButton } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { BottomNav } from './components/layouts/BottomNav.js';
import { SidePanel } from './components/layouts/SidePanel.js';
import { SideDrawer } from './components/layouts/SideDrawer.js';
import { WidgetCatalog } from './components/layouts/WidgetCatalog.js';
import { WidgetEditor } from './components/layouts/WidgetEditor.js';
import { openLeftDrawer } from './components/layouts/LeftDrawerController.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';
import { WidgetEditorsScreen } from './screens/WidgetEditorsScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';
import { MarketplaceScreen } from './screens/MarketplaceScreen.js';
import { hydrate } from './database/projects/index.js';


// El FAB y las rutas comparten dos helpers en el objeto global. El cast deja
// claro que es a proposito y evita el TS2339 del chequeo de tipos.
const appWindow = /** @type {any} */ (globalThis);

const routes = {
    '/': { body: RootScreen, appBar: false, bottomBar: false },
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/profile': ProfileScreen,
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
    // El marketplace ocupa toda la pantalla y trae su propio menú de
    // categorías y botón de volver, así que se oculta el shell de la app.
    '/marketplace': {
        body: MarketplaceScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        // Dos acciones flotantes: filtros (modal) y editar el widget (drawer
        // derecho). El Column las apila sobre la esquina inferior derecha.
        fab: () => Column({
            gap: 12,
            alignItems: 'flex-end',
            children: [
                FloatingActionButton({
                    icon: 'edit',
                    mini: true,
                    onPress: () => appWindow.__openWidgetEditor?. ()
                }),
                FloatingActionButton({
                    icon: 'tune',
                    onPress: () => appWindow.__openMarketplaceFilters?. ()
                })
            ]
        })
    },
};

// Drawers append themselves to document.body, so they are created once for the
// life of the app: rebuilding one on every render would stack duplicate panels.
// The editor is recreated when opened so it reads the current canvas selection.
let rightDrawerInstance = null;

const getRightDrawer = () => {
    if (rightDrawerInstance) rightDrawerInstance.destroy();
    rightDrawerInstance = SideDrawer({
        side: 'right',
        title: 'Properties',
        subtitle: 'Inspector',
        child: WidgetEditor()
    });
    return rightDrawerInstance;
};

// El FAB del marketplace abre el mismo drawer derecho que el AppBar usa para
// editar el widget; se expone aqui para que la ruta no tenga que duplicarlo.
if (typeof window !== 'undefined') {
    appWindow.__openWidgetEditor = () => getRightDrawer().open();
}

const MyApp = () => {
    const [isWide, setIsWide] = useState('isWide', atLeast('md'));
    onBreakpointChange(() => setIsWide(atLeast('md')));

    const isMobile = !isWide.valueOf();
    return Scaffold({
        routes,
        appBar: AppBarComponent({
            title: 'FletBox',
            isMobile,
            onMenu: openLeftDrawer,
            onEdit: () => getRightDrawer().open()
        }),
        // Los drawers viven fuera del Scaffold para que su cleanup no los borre
        // en cada rerender; el editor se recrea únicamente al abrirlo.
        drawer: null,
        bottomBar: isMobile ? () => BottomNav() : null,
        leftNavBar: !isMobile ? () => SidePanel({
            side : 'left',
            subtitle: Input({
                placeholder: 'Search widgets',
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8
            }),
            footer: '60 widgets · arrastra al teléfono',
            child: WidgetCatalog()
        }): null,
        rightNavBar: !isMobile ? () => SidePanel({
            side : 'right',
            title: 'Properties',
            subtitle: 'Inspector',
            child: WidgetEditor()
        }): null,
        leftNavBarWidth: 320,
        rightNavBarWidth: 320,
        backgroundColor: colors.background
    });
};

// Los proyectos se leen del servidor aparte (flet-box-UI-server). Si no está
// levantado, la app sigue con los proyectos por defecto en memoria.
hydrate();

runApp(MyApp, 'root');
