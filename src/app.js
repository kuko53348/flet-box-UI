// app.js - Adaptive template (mobile + desktop)
import { runApp, Scaffold, Input, colors, useState, atLeast, onBreakpointChange } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { BottomNav } from './components/layouts/BottomNav.js';
import { SideDrawer } from './components/layouts/SideDrawer.js';
import { SidePanel } from './components/layouts/SidePanel.js';
import { WidgetCatalog } from './components/layouts/WidgetCatalog.js';
import { WidgetEditor } from './components/layouts/WidgetEditor.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';
import { WidgetEditorsScreen } from './screens/WidgetEditorsScreen.js';
import { StudioScreen } from './screens/StudioScreen.js';

const routes = {
    '/': { body: RootScreen, appBar: false, bottomBar: false },
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/profile': ProfileScreen,
    '/editors': WidgetEditorsScreen,
    // El Studio trae su propio AppBar, paneles y barra inferior: el shell de la
    // app se oculta en esta ruta para no duplicar chrome.
    '/studio': {
        body: StudioScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: false
    }
};

// Drawers append themselves to document.body, so they are created once for the
// life of the app: rebuilding one on every render would stack duplicate panels.
// Left is the widget catalog, right is the editor for the selected widget.
let leftDrawerInstance = null;
let rightDrawerInstance = null;

const getLeftDrawer = () => {
    if (!leftDrawerInstance) {
        leftDrawerInstance = SideDrawer({
            side: 'left',
            subtitle: Input({
                placeholder: 'Search widgets',
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8
            }),
            footer: '54 widgets',
            child: WidgetCatalog()
        });
    }
    return leftDrawerInstance;
};

const getRightDrawer = () => {
    if (!rightDrawerInstance) {
        rightDrawerInstance = SideDrawer({
            side: 'right',
            title: 'Properties',
            subtitle: 'Container',
            child: WidgetEditor()
        });
    }
    return rightDrawerInstance;
};

const MyApp = () => {
    const [isWide, setIsWide] = useState('isWide', atLeast('md'));
    onBreakpointChange(() => setIsWide(atLeast('md')));

    const menu = [
        { icon: 'home', label: 'Start', route: '/' },
        { icon: 'palette', label: 'System', route: '/home' },
        { icon: 'tune', label: 'Preferences', route: '/about' },
        { icon: 'build', label: 'Editors', route: '/editors' },
        { icon: 'dashboard', label: 'Studio', route: '/studio' },
        { icon: 'person', label: 'Profile', route: '/profile' }
    ];

    const isMobile = !isWide.valueOf();
    return Scaffold({
        routes,
        appBar: AppBarComponent({
            title: 'FletBox',
            isMobile,
            onMenu: () => getLeftDrawer().open(),
            onEdit: () => getRightDrawer().open()
        }),
        drawer: isMobile ? getLeftDrawer() : null,
        bottomBar: isMobile ? () => BottomNav({ items : menu }): null,
        leftNavBar: !isMobile ? () => SidePanel({
            side : 'left',
            subtitle: Input({
                placeholder: 'Search widgets',
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8
            }),
            footer: '54 widgets',
            child: WidgetCatalog()
        }): null,
        rightNavBar: !isMobile ? () => SidePanel({
            side : 'right',
            title: 'Properties',
            subtitle: 'Container',
            child: WidgetEditor()
        }): null,
        leftNavBarWidth: 320,
        rightNavBarWidth: 320,
        backgroundColor: colors.background
    });
};

runApp(MyApp, 'root');
