// app.js - Adaptive template (mobile + desktop)
import { runApp, Scaffold, Button, Column, Container, Row, Tabs, colors, useState, atLeast, onBreakpointChange, FloatingActionButton, goTo, getCurrentPath, ensureErrorReporter, saveRam } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { getGithubRepo } from './database/supportLinks.js';
import { t } from './database/i18n.js';
import { StudioLeftPanel, saveProjectButton } from './components/layouts/StudioLeftPanel.js';
import { SidePanel } from './components/layouts/SidePanel.js';
import { SideDrawer } from './components/layouts/SideDrawer.js';
import { WidgetEditor, WidgetEditorDeleteAction, WidgetEditorDuplicateAction, WidgetEditorRedoAction, WidgetEditorUndoAction, WidgetEditorUndoRedoAction } from './components/layouts/WidgetEditor.js';
import { NavigationEditor } from './components/layouts/NavigationEditor.js';
import { ModalsEditor } from './components/layouts/ModalsEditor.js';
import { openLeftDrawer } from './components/layouts/LeftDrawerController.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';
import { WidgetEditorsScreen } from './screens/WidgetEditorsScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';
import { DatasetScreen } from './screens/DatasetScreen.js';
import { EventScreen } from './screens/EventScreen.js';
import { MarketplaceScreen } from './screens/MarketplaceScreen.js';
import { PiecesScreen } from './screens/PiecesScreen.js';
import { ImagesScreen } from './screens/ImagesScreen.js';
import { IMAGE_CATEGORIES } from './database/imageGallery.js';
import { ProjectsScreen } from './screens/ProjectsScreen.js';
import { hydrate, clearActiveScreenCanvas, clearContentTargetCanvas, getContentTargetId } from './database/projects/index.js';
import { confirmAction } from './components/layouts/ConfirmDialog.js';


// El FAB y las rutas comparten dos helpers en el objeto global. El cast deja
// claro que es a proposito y evita el TS2339 del chequeo de tipos.
const appWindow = /** @type {any} */ (globalThis);

const IMAGE_CATEGORY_ICONS = {
    all: 'grid_view', hero: 'landscape', producto: 'shopping_bag', comida: 'restaurant',
    personas: 'person', naturaleza: 'nature', tecnologia: 'devices', negocios: 'business_center',
    games: 'sports_esports',
    interiores: 'home', abstracto: 'palette'
};

const routes = {
    '/': { body: RootScreen, appBar: false, bottomBar: false, leftNavBar: false, rightNavBar: false, fab: false },
    '/home': HomeScreen,
    // La pantalla de datos se lee a pantalla completa: el JSON y la tabla
    // necesitan el ancho, no un panel de propiedades al lado.
    // La pantalla de eventos también es a pantalla completa: se edita una
    // cadena de acciones y se mira el diccionario de datos al lado.
    '/events': {
        body: EventScreen,
        leftNavBar: false,
        rightNavBar: false
    },
    '/dataset': {
        body: DatasetScreen,
        leftNavBar: false,
        rightNavBar: false
    },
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
        // La propia pantalla pone el FAB «Crear proyecto»; el Scaffold no
        // necesita otro botón flotante aquí.
        fab: false
    },
    '/settings': {
        body: SettingsScreen,
        leftNavBar: false,
        rightNavBar: false
        // `fab` NO se desactiva: Scaffold renderiza el FAB global `fab`
        // (Volver) en esta pantalla. (Antes `fab: false`.)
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
    // La galería de imágenes de internet: se abre desde la sección Imagen
    // del inspector (con destino marcado) o directa para copiar direcciones.
    '/images': {
        body: ImagesScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: () => FloatingActionButton({
            icon: 'category',
            label: t('openCategories'),
            actionLayout: 'menu',
            actions: [
                ...IMAGE_CATEGORIES.map((entry) => ({
                    icon: IMAGE_CATEGORY_ICONS[entry.id] || 'category',
                    label: entry.label,
                    onPress: () => appWindow.__setImageCategory?. (entry.id)
                })),
                // Volver sin elegir cancela el destino: si quedaba marcado, la
                // próxima visita a la galería (copia directa) pisaba el src
                // del widget anterior y navegaba al lienzo sin pedirlo.
                { icon: 'arrow_back', label: t('backToCanvas'), onPress: () => { saveRam('builder.imageGalleryTarget', null); goTo('/home'); } }
            ]
        })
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
            label: t('marketplaceActions'),
            actionLayout: 'menu',
            actions: [
                { icon: 'refresh', label: t('refresh'), onPress: () => appWindow.__refreshMarketplace?. () },
                { icon: 'arrow_back', label: t('backToCanvas'), onPress: () => goTo('/home') },
                { icon: 'category', label: t('openCategories'), onPress: () => appWindow.__openMarketplaceFilters?. () }
            ]
        })
    },
    // Las plantillas tienen página propia: es la misma galería abriendo en la
    // sección de pantallas completas (con previews reales), no un listado aparte.
    '/templates': {
        body: MarketplaceScreen,
        appBar: false,
        bottomBar: false,
        leftNavBar: false,
        rightNavBar: false,
        fab: () => FloatingActionButton({
            icon: 'grid_view',
            label: t('marketplaceActions'),
            actionLayout: 'menu',
            actions: [
                { icon: 'refresh', label: t('refresh'), onPress: () => appWindow.__refreshMarketplace?. () },
                { icon: 'arrow_back', label: t('backToCanvas'), onPress: () => goTo('/home') },
                { icon: 'category', label: t('openCategories'), onPress: () => appWindow.__openMarketplaceFilters?. () }
            ]
        })
    },
};

// Drawers append themselves to document.body, so they are created once for the
// life of the app: rebuilding one on every render would stack duplicate panels.
// The editor is recreated when opened so it reads the current canvas selection.
let rightDrawerInstance = null;
let rightDrawerMode = 'properties';

// Limpiar el lienzo vive junto al título del panel derecho, al lado del botón
// de eliminar. La acción siempre pasa por un AlertDialog.
const CanvasClearAction = () => Button({
    icon: 'delete_sweep',
    'aria-label': t('clearScreen'),
    variant: 'text',
    width: 40,
    height: 40,
    padding: 0,
    borderRadius: '20px 16px 16px 20px',
    color: colors.dangerStrong,
    onPress: () => {
        // En el editor de contenido «limpiar» vacía el widget aislado, no la
        // pantalla entera que está detrás.
        const isolated = Boolean(getContentTargetId());
        confirmAction({
            key: isolated ? 'clear-content' : 'clear-screen',
            title: isolated ? t('weClearContent') : t('clearScreen'),
            message: isolated ? t('weClearContentMsg') : t('clearScreenMsg'),
            confirmText: t('clear'),
            cancelText: t('cancel'),
            variant: 'danger',
            onConfirm: () => {
                if (isolated) clearContentTargetCanvas();
                else clearActiveScreenCanvas();
            }
        });
    }
});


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
        height: 40,
        borderRadius: 8,
        onPress: () => setMode(value)
    });
    // FASE UX — `Propiedades` / `Navegación` como TABS reales (flet-box Tabs),
    // más intuitivo que dos botones sueltos; `activeIndex` refleja el modo.
    // Menos altura y menos padding: wrapper con padding pequeño arriba/abajo.
    const tabs = Container({ width: '100%', padding: 4, paddingBottom: 0, child: null });

    const renderContent = () => {
        const body = currentMode === 'navigation'
            ? NavigationEditor()
            : currentMode === 'modals'
                ? ModalsEditor()
                : WidgetEditor();
        content.replaceChildren(body);
        const tabWidget = Tabs({
            tabs: [
                { label: t('properties'), icon: 'tune' },
                { label: t('navigation'), icon: 'navigation' },
                { label: t('modalsTab'), icon: 'web_asset' }
            ],
            activeIndex: currentMode === 'navigation' ? 1 : currentMode === 'modals' ? 2 : 0,
            variant: 'pills',
            size: 'small',
            fullWidth: true,
            width: '100%',
            color: colors.primary,
            activeTextColor: colors.onPrimary,
            textColor: colors.textSecondary,
            bgColor: colors.surface,
            onChange: (index) => setMode(Number(index) === 1 ? 'navigation' : Number(index) === 2 ? 'modals' : 'properties'),
            children: []
        });
        tabs.replaceChildren(tabWidget);
    };
    const setMode = (next) => {
        // Siempre re-renderiza: en escritorio el panel derecho está cacheado, así
        // que re-seleccionar el mismo modo (p. ej. Propiedades → Propiedades al
        // pulsar otro widget del lienzo) debe refrescar el contenido con la nueva
        // selección en vez de hacer early-return sobre contenido viejo.
        if (currentMode === next) {
            rightDrawerMode = next;
            onModeChange?. (next);
            renderContent();
            return;
        }
        currentMode = next;
        rightDrawerMode = next;
        onModeChange?. (next);
        renderContent();
    };

    const syncMode = (event) => {
        const next = event?.detail?.mode;
        if (next === 'properties' || next === 'navigation' || next === 'modals') setMode(next);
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
        // Sin título "Properties Inspector": la cabecera solo lleva acciones,
        // para que los botones se expandan correctamente.
        title: '',
        subtitle: '',
        actions: rightPanelActions(),
        child: buildRightInspector(mode, (next) => {
            // Recreate to update drawer header/actions for the selected mode.
            getRightDrawer(next).open();
        })
    });
    return rightDrawerInstance;
};



// Acciones del panel derecho en dos grupos unidos: limpiar, deshacer y
// rehacer a la izquierda; copiar y eliminar a la derecha. Una sola carcasa
// con borde uniforme envuelve cada grupo; los botones van planos dentro.
const actionGroup = ( /** @type {any[]} */children) => Container({
    border: `1px solid ${colors.gray500}`,
    borderRadius: 999,
    overflow: 'hidden',
    bgColor: colors.card,
    child: Row({ gap: '0.125rem', alignItems: 'center', children })
});

const rightPanelActions = () => Row({
    width: '100%',
    gap: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
    children: [
        actionGroup([CanvasClearAction(), WidgetEditorUndoAction(), WidgetEditorRedoAction()]),
        actionGroup([WidgetEditorDuplicateAction(), WidgetEditorDeleteAction()])
    ]
});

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

const getDesktopRightPanel = () => SidePanel({
            side: 'right',
            // En pantalla grande quitamos el texto "Panel / Propiedades y
            // navegación"; la cabecera solo lleva acciones.
            title: '',
            subtitle: '',
            actions: rightPanelActions(),
            child: buildRightInspector(rightDrawerMode)
});

// Sin caché: el Scaffold vuelve a llamar a estas funciones al cambiar de
// tema, y cada llamada debe entregar un panel recién construido con la
// paleta viva en vez de la instancia cacheada con los colores de antes.
const getDesktopLeftPanel = () => StudioLeftPanel();

const MyApp = () => {
    const [isWide, setIsWide] = useState('isWide', atLeast('md'));
    onBreakpointChange(() => setIsWide(atLeast('md')));

    const isMobile = !isWide.valueOf();

    // Estado para configuración de chrome - por defecto valores profesionales
    const [drawerConfig, setDrawerConfig] = useState('drawerConfig', {
        side: 'left',
        width: 280,
        title: t('menu'),
        subtitle: t('mainNav'),
        blur: true,
        blurIntensity: 4
    });

    const [bottomNavConfig, setBottomNavConfig] = useState('bottomNavConfig', {
        items: [
            { icon: 'home', label: t('home'), route: '/home' },
            { icon: 'storage', label: 'Datasets', route: '/dataset' },
            { icon: 'search', label: t('search'), route: '/about' },
            { icon: 'person', label: t('profile'), route: '/profile' }
        ],
        height: 65,
        margin: 0,
        currentIndex: 0
    });

    const [leftNavConfig, setLeftNavConfig] = useState('leftNavConfig', {
        items: [
            { icon: 'home', label: t('home') },
            { icon: 'explore', label: t('search') },
            { icon: 'person', label: t('profile') }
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
            actions: saveProjectButton(),
            width: drawerConfig.width
        });
    };

    return Scaffold({
        routes,
        // En pantalla grande el AppBar se retira: la barra de iconos del panel
        // izquierdo hace su trabajo y el lienzo gana el alto completo.
        appBar: false,
        // Configuración flexible de drawer con props modificables
        drawer: isMobile ? () => getRightDrawer() : null,
        // Configuración flexible de navbar horizontal (desktop)
        leftNavBar: !isMobile ? () => getDesktopLeftPanel() : null,
        rightNavBar: !isMobile ? () => getDesktopRightPanel() : null,
        // 56 de la barra de iconos + 320 del panel.
        leftNavBarWidth: 376,
        rightNavBarWidth: 320,
        backgroundColor: colors.background,
        // FAB `Volver` SOLO en /settings (no en /home ni otras).
        // `fab` en esquina inferior derecha; en /settings el route no desactiva fab.
        fab: () => (['/settings', '/dataset', '/events'].includes(getCurrentPath())
            ? FloatingActionButton({ icon: 'arrow_back', label: t('back'), mini: true, margin: 16, onPress: () => goTo('/home') })
            : null)
    });
};

// Los proyectos se leen del servidor aparte (flet-box-UI-server). Si no está
// levantado, la app sigue con los proyectos por defecto en memoria.
hydrate();

// El modal de reporte ante un error ya viene por defecto desde el framework.

// El modal de errores del framework reporta directo al repo del usuario.
ensureErrorReporter({ githubRepo: () => getGithubRepo() });

runApp(MyApp, 'root');
