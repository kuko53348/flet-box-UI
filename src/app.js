// app.js - Adaptive template (mobile + desktop)
import { runApp, Scaffold, colors, useState, atLeast, onBreakpointChange } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { DrawerMenu } from './components/layouts/DrawerMenu.js';
import { BottomNav } from './components/layouts/BottomNav.js';
import { Sidebar } from './components/layouts/Sidebar.js';
import { RightPanel } from './components/layouts/RightPanel.js';
import { RightDrawer } from './components/layouts/RightDrawer.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';

const routes = {
    '/': { body: RootScreen, appBar: false, bottomBar: false },
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/profile': ProfileScreen
};

// One right drawer for the life of the app: it appends itself to document.body,
// so creating it on every render would stack duplicate panels. The app bar's
// notification icon opens it.
let rightDrawerInstance = null;
const getRightDrawer = () => {
    if (!rightDrawerInstance) rightDrawerInstance = RightDrawer();
    return rightDrawerInstance;
};

const MyApp = () => {
    const [isWide, setIsWide] = useState('isWide', atLeast('md'));
    onBreakpointChange(() => setIsWide(atLeast('md')));

    const menu = [
        { icon: 'home', label: 'Start', route: '/' },
        { icon: 'palette', label: 'System', route: '/home' },
        { icon: 'tune', label: 'Preferences', route: '/about' },
        { icon: 'person', label: 'Profile', route: '/profile' }
    ];

    const isMobile = !isWide.valueOf();
    // On a phone the right side is an overlay drawer opened by the app bar's
    // edit icon. On a wide screen it becomes a second persistent panel, the
    // mirror of the left Sidebar, so the app shows two panels side by side.
    const rightDrawer = isMobile ? getRightDrawer() : null;
    return Scaffold({
        routes,
        appBar: AppBarComponent({
            title: 'FletBox',
            isMobile,
            onNotifications: rightDrawer ? () => rightDrawer.open() : undefined
        }),
        drawer: isMobile ? DrawerMenu({ items : menu }): null,
        bottomBar: isMobile ? () => BottomNav({ items : menu }): null,
        leftNavBar: !isMobile ? () => Sidebar({ items : menu }): null,
        rightNavBar: !isMobile ? () => RightPanel({ items : menu }): null,
        leftNavBarWidth: 240,
        rightNavBarWidth: 240,
        backgroundColor: colors.background
    });
};

runApp(MyApp, 'root');
