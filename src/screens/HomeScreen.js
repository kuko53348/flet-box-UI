// screens/HomeScreen.js
// Lienzo principal: el catálogo de la izquierda arrastra widgets al teléfono
// centrado. Cada widget soltado es un nodo con hijos, así que se pueden soltar
// widgets dentro de otros widgets. El inspector sigue la selección.
import { Chip, Column, Container, FloatingActionButton, Stack, atLeast, colors, goTo, onBreakpointChange, stackPosition, useState } from 'flet-box';
import { phoneScreen } from '../components/studioParts.js';
import { openLeftDrawer } from '../components/layouts/LeftDrawerController.js';
import { openCodeEditor } from '../components/layouts/CodeEditorModal.js';
import { openScreenCode } from '../components/layouts/CodeModal.js';
import { getScreenManagerModal } from '../components/layouts/ScreenManagerModal.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { getPublishModal } from '../components/layouts/MarketplacePublishModal.js';
import { activeScreenChrome, getActiveScreenLayout, SCREEN_SELECTION_ID, setActiveChromeVisibility } from '../database/projects/index.js';
import { appendNode, createNode, moveNode, reorderNode } from '../database/widgetPreview.js';
import { getSelectedNode } from '../database/projects/index.js';
import { nodeModule } from '../database/projects/serialize.js';

export const HomeScreen = () => {
    const [items, setItems] = useState('builder.canvas', []);
    const [selected, setSelected] = useState('builder.selected', null);
    const [screenLayout] = useState('builder.screenLayout', {});
    const [device] = useState('builder.device', 'Móvil');
    const [zoom] = useState('builder.zoom', 100);
    const [grid] = useState('builder.grid', true);
    const [preview, setPreview] = useState('builder.preview', false);
    const [fabPosition, setFabPosition] = useState('builder.homeFabPosition', null);
    const [wide, setWide] = useState('home.wide', atLeast('md'));
    onBreakpointChange(() => setWide(atLeast('md')));
    const isPreview = !!preview.valueOf();
    const chrome = activeScreenChrome();
    // En movil no hay chrome: el lienzo ocupa la pantalla y no se simula un
    // telefono centrado, porque el propio viewport ya es el telefono.
    const isMobile = !wide.valueOf();

    const stored = /** @type {any} */ (items.valueOf() || []);
    const list = /** @type {any[]} */ (Array.isArray(stored) ? stored : []);
    const activeScreenLayout = /** @type {any} */ ({ ...getActiveScreenLayout(), ...(screenLayout.valueOf() || {}) });

    const isNavigationNode = (item) => ['AppBar', 'BottomNavigation', 'NavigationBar', 'NavigationDrawer', 'FloatingActionButton', 'NavigationRail', 'Drawer'].includes(String(item?.type || item?.name || ''));
    const openInspectorFor = (item) => {
        const win = /** @type {any} */ (window);
        if (isNavigationNode(item)) win.__openNavigationEditor?.();
        else win.__openWidgetEditor?.();
    };

    const addWidget = (data, parentId = null) => {
        const entry = createNode(data);
        setItems((previous) => {
            const current = previous || [];
            if (parentId === null && ['AppBar', 'BottomNavigation'].includes(entry.type)) {
                return [...current.filter((item) => item.type !== entry.type), entry];
            }
            return appendNode(current, parentId, entry);
        });
        if (entry.type === 'AppBar') setActiveChromeVisibility('appBar', true);
        if (entry.type === 'BottomNavigation') setActiveChromeVisibility('bottomNav', true);
        setSelected(entry.id);
        openInspectorFor(entry);
    };
    const selectItem = (item) => {
        setSelected(item.id);
        openInspectorFor(item);
    };
    const selectScreen = () => {
        setSelected(SCREEN_SELECTION_ID);
        /** @type {any} */ (window).__openWidgetEditor?.();
    };
    const moveWidget = (sourceId, targetId) => {
        setItems((previous) => moveNode(previous || [], sourceId, targetId));
        setSelected(sourceId);
    };
    const reorderWidgets = (sourceId, targetId) => {
        setItems((previous) => reorderNode(previous || [], sourceId, targetId));
    };

    const selectedNodeForPublish = selected.valueOf() && String(selected.valueOf()) !== SCREEN_SELECTION_ID
        ? getSelectedNode()
        : null;
    const publishSelectedComponent = () => {
        if (!selectedNodeForPublish) return;
        const componentName = selectedNodeForPublish.name || selectedNodeForPublish.type || 'Componente';
        getPublishModal(undefined, {
            name: componentName,
            tree: selectedNodeForPublish,
            code: nodeModule(selectedNodeForPublish, componentName)
        });
        openStudioModal('publish');
    };

    const fab = FloatingActionButton({
        icon: 'grid_view',
        label: 'Acciones del lienzo',
        actionRadius: 88,
        actions: [
            {
                icon: isPreview ? 'stop' : 'play_arrow',
                label: isPreview ? 'Volver a editar' : 'Probar la app',
                onPress: () => setPreview(!isPreview)
            },
            { icon: 'menu_open', label: 'Abrir drawer izquierdo', onPress: openLeftDrawer },
            {
                icon: 'tune',
                label: 'Editar widget',
                onPress: () => /** @type {any} */ (window).__openWidgetEditor?. ()
            },
            { icon: 'edit', label: 'Editar código', onPress: openCodeEditor },
            { icon: 'library_add', label: 'Screens', onPress: () => { getScreenManagerModal(); openStudioModal('screens'); } },
            { icon: 'code', label: 'Ver código screen', onPress: openScreenCode },
            // Ajustes de navegación: AppBar, navbar, FAB y drawer.
            { icon: 'navigation', label: 'Personalizar navegación', onPress: () => /** @type {any} */ (window).__openNavigationEditor?.() },
            { icon: 'widgets', label: 'Galería de navegación', onPress: () => goTo('/pieces') },
            ...(selectedNodeForPublish ? [{ icon : 'publish', label: 'Publicar componente', onPress: publishSelectedComponent }]: []),
            { icon: 'storefront', label: 'Marketplace', onPress: () => goTo('/marketplace') },
            { icon: 'folder_open', label: 'Proyectos', onPress: () => goTo('/projects') }
        ]
    });
    const content = Container({
        flex: 1,
        width: '100%',
        height: isMobile ? '100%' : undefined,
        minHeight: '100%',
        display: 'flex',
        alignItems: isMobile ? 'stretch' : 'center',
        justifyContent: isMobile ? 'flex-start' : 'center',
        backgroundColor: colors.background,
        bgImage: !isMobile && !isPreview && grid.valueOf() ? `radial-gradient(circle, ${colors.border} 1px, transparent 1px)` : 'none',
        bgSize: '16px 16px',
        child: Column({
            width: '100%',
            height: isMobile ? '100%' : undefined,
            alignItems: isMobile ? 'stretch' : 'center',
            justifyContent: isMobile ? 'flex-start' : 'center',
            gap: isMobile ? 0 : 12,
            children: [phoneScreen({
                items: list,
                onDrop: addWidget,
                onSelect: selectItem,
                onSelectScreen: selectScreen,
                onMove: moveWidget,
                onReorder: reorderWidgets,
                selectedId: String(selected.valueOf() || ''),
                device: String(device.valueOf() || 'Móvil'),
                zoom: Number(zoom.valueOf() || 100),
                preview: isPreview,
                fullscreen: isMobile,
                showAppBar: chrome.showAppBar,
                showBottomNav: chrome.showBottomNav,
                fab: chrome.fab,
                showFab: chrome.showFab,
                drawer: chrome.drawer,
                showDrawer: chrome.showDrawer,
                screenLayout: activeScreenLayout
            })]
        })
    });
    const savedPosition = fabPosition.valueOf();
    const initialPosition = savedPosition && Number.isFinite(savedPosition.x) && Number.isFinite(savedPosition.y)
        ? { left : savedPosition.x, top: savedPosition.y }
        : { right: 20, bottom: 20 };
    stackPosition(fab, { position: 'stack', ...initialPosition });
    // Salida visible del modo prueba: mientras se navega no hay chrome, así
    // que el chip evita que el lienzo se quede «atrapado» en la app.
    const previewBadge = stackPosition(Chip({
        label: 'Vista previa · salir',
        icon: 'play_circle',
        bgColor: colors.surface,
        color: colors.primary,
        textColor: colors.text,
        borderColor: colors.border,
        elevation: 2,
        onPress: () => setPreview(false)
    }), { top: 12, right: 12 });

    const canvas = Stack({
        width: '100%',
        height: '100%',
        minHeight: '100%',
        padding: isMobile ? 0 : 8,
        backgroundColor: colors.background,
        bgImage: !isMobile && !isPreview && grid.valueOf() ? `radial-gradient(circle, ${colors.border} 1px, transparent 1px)` : 'none',
        bgSize: '16px 16px',
        children: [content, isPreview ? previewBadge : null, fab]
    });
    fab.style.touchAction = 'none';
    fab.style.cursor = 'grab';
    let drag = null;
    let moved = false;
    fab.addEventListener('pointerdown', (event) => {
        // pointerdown entrega un EventTarget; el navegador siempre es un
        // Element, así que se estrecha el tipo para poder usar closest().
        const origin = /** @type {Element} */ (event.target);
        if (origin.closest?. ('[data-fb-speed-dial-action]')) return;
        const trigger = origin.closest?. ('[data-fb-speed-dial-trigger]');
        if (!trigger) return;
        if (event.button !== undefined && event.button !== 0) return;
        const bounds = canvas.getBoundingClientRect();
        const buttonBounds = fab.getBoundingClientRect();
        drag = {
            pointerId: event.pointerId,
            offsetX: event.clientX - buttonBounds.left,
            offsetY: event.clientY - buttonBounds.top,
            startX: event.clientX,
            startY: event.clientY,
            bounds
        };
        moved = false;
        fab.style.cursor = 'grabbing';
        // Capture on the actual trigger, not the outer Stack. Capturing on the
        // Stack retargets the following click to that wrapper, so the FAB's
        // click handler never receives it and the radial menu stays closed.
        if (trigger.setPointerCapture) trigger.setPointerCapture(event.pointerId);
    });
    fab.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        if (Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 4) moved = true;
        if (!moved) return;
        const x = Math.max(0, Math.min(drag.bounds.width - fab.offsetWidth, event.clientX - drag.bounds.left - drag.offsetX));
        const y = Math.max(0, Math.min(drag.bounds.height - fab.offsetHeight, event.clientY - drag.bounds.top - drag.offsetY));
        fab.style.left = `${x}px`;
        fab.style.top = `${y}px`;
        fab.style.right = 'auto';
        fab.style.bottom = 'auto';
        fab.style.transform = 'none';
        event.preventDefault();
    });
    const endDrag = (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        if (moved) {
            fab.addEventListener('click', (clickEvent) => {
                clickEvent.preventDefault();
                clickEvent.stopImmediatePropagation();
            }, { capture: true, once: true });
            setFabPosition({ x: parseFloat(fab.style.left) || 0, y: parseFloat(fab.style.top) || 0 });
        }
        drag = null;
        moved = false;
        fab.style.cursor = 'grab';
    };
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);

    return canvas;
};

export default HomeScreen;
