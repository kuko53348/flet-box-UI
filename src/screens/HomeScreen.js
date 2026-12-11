// screens/HomeScreen.js
// Lienzo principal: el catálogo de la izquierda arrastra widgets al teléfono
// centrado. Cada widget soltado es un nodo con hijos, así que se pueden soltar
// widgets dentro de otros widgets. El inspector sigue la selección.
import { Button, Card, Chip, Column, Container, FloatingActionButton, Icon, Row, SnackBar, Stack, Text, atLeast, colors, goTo, onBreakpointChange, saveRam, stackPosition, useState } from 'flet-box';
import { phoneScreen } from '../components/studioParts.js';
import { t } from '../database/i18n.js';
import { openLeftDrawer } from '../components/layouts/LeftDrawerController.js';
import { openCodeEditor } from '../components/layouts/CodeEditorModal.js';
import { openScreenCode } from '../components/layouts/CodeModal.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { getPublishModal } from '../components/layouts/MarketplacePublishModal.js';
import { activeScreenChrome, getActiveScreenLayout, SCREEN_SELECTION_ID, setActiveChromeVisibility } from '../database/projects/index.js';
import { ENTER_CONTENT_ON_DROP, appendNode, createNode, duplicateNode, findNode, isPlaceholderImageNode, moveNode, removeNode, reorderGroup, reorderNode } from '../database/widgetPreview.js';
import { recordUndo, undo as historyUndo, redo as historyRedo } from '../database/projects/history.js';
import { rememberInspector, restoreInspector } from '../components/layouts/inspectorScroll.js';
import { confirmAction } from '../components/layouts/ConfirmDialog.js';

// La prop de texto principal de cada widget: el doble clic la enfoca en el
// inspector en vez de obligar a buscarla entre las tarjetas.
const TEXT_PROP_BY_TYPE = {
    Text: 'text', Button: 'text', Chip: 'label', Input: 'label',
    Checkbox: 'label', Switch: 'label', Radio: 'label',
    ListTile: 'title', Accordion: 'title', AppBar: 'title',
    FloatingActionButton: 'label', Menu: 'label', Icon: 'name'
};
import { getSelectedNode } from '../database/projects/index.js';
import { nodeModule } from '../database/projects/serialize.js';

export const HomeScreen = () => {
    const [items, setItems] = useState('builder.canvas', []);
    const [selected, setSelected] = useState('builder.selected', null);
    // Selección múltiple (Shift+clic): ids sumados al primario. El inspector
    // sigue al primario; el grupo sirve para borrar, duplicar y alinear.
    const [selectedMany, setSelectedMany] = useState('builder.selectedMany', []);
    const [screenLayout] = useState('builder.screenLayout', {});
    const [device] = useState('builder.device', 'Móvil');
    const [zoom] = useState('builder.zoom', 100);
    const [grid] = useState('builder.grid', true);
    const [preview, setPreview] = useState('builder.preview', false);
    // El lienzo lee los flags de pausa de repeat con getRam durante el
    // render; sin suscripción aquí, alternar la pausa no lo repintaba.
    // Este contador es la señal: /WidgetEditor lo sube en cada toggle.
    const [repeatVersion] = useState('builder.repeatVersion', 0);
    void repeatVersion.valueOf();
    // Editor de contenido: cuando hay destino, el lienzo deja de ser la
    // pantalla y pasa a ser SOLO los hijos de ese widget (las diapositivas de
    // un Carousel, los paneles de un Tabs, el cuerpo de un Modal…). Es la
    // forma limpia de rellenar widgets complejos sin soltar dentro de ellos.
    const [contentTarget, setContentTarget] = useState('builder.contentTarget', '');
    // Escenario de aviso/mensaje: id del AlertDialog/SnackBar que se visualiza
    // dentro del teléfono al abrirlo desde el tab Modales (sin bloquear el lienzo).
    const [overlayStage, setOverlayStage] = useState('builder.overlayStage', '');
    const [fabPosition, setFabPosition] = useState('builder.homeFabPosition', null);
    const [wide, setWide] = useState('home.wide', atLeast('md'));
    onBreakpointChange(() => setWide(atLeast('md')));
    const isPreview = !!preview.valueOf();
    const chrome = activeScreenChrome();
    // En movil no hay chrome: el lienzo ocupa la pantalla y no se simula un
    // telefono centrado, porque el propio viewport ya es el telefono.
    const isMobile = !wide.valueOf();

    /**
     * @param {string} message
     * @param {'normal' | 'success' | 'error' | 'warning' | 'info'} [type]
     */
    const notify = (message, type = 'success') =>
        SnackBar({ message, type, duration: 2600 }).show();

    const stored = /** @type {any} */ (items.valueOf() || []);
    const list = /** @type {any[]} */ (Array.isArray(stored) ? stored : []);
    // Un id huérfano (el widget se borró) no debe secuestrar el lienzo: si el
    // nodo ya no existe se vuelve a la pantalla completa.
    const targetId = String(contentTarget.valueOf() || '');
    const targetNode = targetId ? findNode(list, targetId) : null;
    const isolating = Boolean(targetNode);
    const visibleItems = isolating ? (targetNode.children || []) : list;
    const stageId = String(overlayStage.valueOf() || '');
    const stageNode = stageId ? findNode(list, stageId) : null;
    const stageType = String(stageNode?.type || stageNode?.name || '');
    const overlayStageInfo = !isolating && stageNode && ['AlertDialog', 'SnackBar'].includes(stageType)
        ? { type: stageType, props: stageNode.props || {} }
        : null;
    const activeScreenLayout = /** @type {any} */ ({ ...getActiveScreenLayout(), ...(screenLayout.valueOf() || {}) });

    // Toda pieza de navegación (chrome y del cuerpo) abre el tab
    // Navegación del drawer derecho, que se especializa en ella: desde ahí
    // se selecciona para editar su contenido en Propiedades. Un FAB del
    // cuerpo sigue abriendo su inspector (familia Display).
    const isNavigationNode = (item) => ['AppBar', 'BottomNavigation', 'NavigationBar', 'Tabs', 'Sidebar', 'CollapsibleSideBar', 'NavigationRail', 'Drawer', 'DrawerItem', 'Menu'].includes(String(item?.type || item?.name || ''));
    const openInspectorFor = (item) => {
        const win = /** @type {any} */ (window);
        if (isNavigationNode(item)) win.__openNavigationEditor?. ();
        else win.__openWidgetEditor?. ();
    };

    const addWidget = (data, parentId = null) => {
        const entry = createNode(data);
        // En modo contenido, la raíz del lienzo es el widget aislado: soltar
        // en el fondo agrega otro hijo suyo, no otro nivel de la pantalla.
        const effectiveParent = isolating && parentId === null ? targetNode.id : parentId;
        rememberInspector();
        setItems((previous) => {
            const current = previous || [];
            recordUndo(current);
            if (effectiveParent === null && ['AppBar', 'BottomNavigation'].includes(entry.type)) {
                return [...current.filter((item) => item.type !== entry.type), entry];
            }
            return appendNode(current, effectiveParent, entry);
        });
        if (entry.type === 'AppBar') setActiveChromeVisibility('appBar', true);
        if (entry.type === 'BottomNavigation') setActiveChromeVisibility('bottomNav', true);
        // Soltar (o agregar) selecciona el widget pero NO abre el
        // inspector: se abre al volver a presionar el widget en el
        // lienzo (selectItem), no por defecto tras cada drop.
        setSelected(entry.id);
        setSelectedMany([entry.id]);
        if (String(overlayStage.valueOf() || '')) setOverlayStage('');
        // Un overlay recién creado no se ve en el lienzo: el modal/hoja abre
        // su lienzo de contenido y el aviso/mensaje su inspector, para que
        // crearlos desde el catálogo tenga feedback inmediato.
        if (entry.type === 'Modal' || entry.type === 'BottomSheet') {
            setContentTarget(String(entry.id));
        } else if (entry.type === 'AlertDialog' || entry.type === 'SnackBar') {
            requestAnimationFrame(() => setTimeout(() => { /** @type {any} */ (window).__openWidgetEditor?. (); }, 0));
        }
        // Widgets complejos (Carousel, Tabs, Stepper, Modal…): en vez de
        // tragarlo dentro de una diapositiva diminuta, se abre su editor de
        // contenido y lo soltado aparece a tamaño completo. Se sale con
        // «Listo».
        const parent = effectiveParent ? findNode(list, effectiveParent) : null;
        const parentType = String(parent?.type || parent?.name || '');
        if (parent && ENTER_CONTENT_ON_DROP.has(parentType)) {
            setContentTarget(String(parent.id));
        }
        restoreInspector();
    };
    const exitContent = () => {
        const id = String(contentTarget.valueOf() || '');
        setContentTarget('');
        if (id) {
            setSelected(id);
            setSelectedMany([id]);
        }
        requestAnimationFrame(() => setTimeout(() => {
            /** @type {any} */ (window).__openWidgetEditor?. ();
        }, 0));
    };
    const selectItem = (item, event) => {
        if (String(overlayStage.valueOf() || '')) setOverlayStage('');
        // Shift+clic: suma o quita de la selección múltiple. El tocado pasa a
        // ser el primario (el inspector lo sigue al soltar el Shift), pero
        // en el gesto no se abre inspector ni se salta a la galería: el
        // grupo se está componiendo, no editando un widget.
        if (event?.shiftKey) {
            const id = String(item.id || '');
            setSelectedMany((previous) => {
                const current = Array.isArray(previous) ? previous : [];
                return current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
            });
            setSelected(item.id);
            return;
        }
        setSelectedMany([item.id]);
        // Primer toque: seleccionar (se ve el puntico de redimensionar y se
        // abre el inspector). Segundo toque sobre una imagen placeholder
        // (sin src real): cambiarla en la galería, como desde su botón del
        // inspector. Si el primer toque saltara a la galería, el widget
        // nunca se vería seleccionado en el lienzo.
        const wasSelected = String(selected.valueOf() || '') === String(item.id || '');
        setSelected(item.id);
        if (isPlaceholderImageNode(item) && wasSelected) {
            saveRam('builder.imageGalleryTarget', { nodeId: item.id, prop: 'src' });
            goTo('/images');
            return;
        }
        // La selección se pinta al instante; el inspector (caro de
        // construir) se abre tras el siguiente paint para que el contorno
        // no espere a que el panel esté montado.
        requestAnimationFrame(() => setTimeout(() => openInspectorFor(item), 0));
    };
    // Doble clic: seleccionar y dejar el cursor en el campo de texto
    // principal del inspector, sin buscarlo entre tarjetas.
    const editTextOf = (item) => {
        selectItem(item);
        if (isPlaceholderImageNode(item)) return;
        const type = item.type || item.name;
        const props = item.props || {};
        const preferred = TEXT_PROP_BY_TYPE[type];
        const propName = (preferred && preferred in props)
            ? preferred
            : ['text', 'label', 'title', 'value', 'name', 'placeholder'].find((k) => typeof props[k] === 'string');
        if (!propName) return;
        const focusField = () => {
            const el = [...document.querySelectorAll('input')]
                .find((input) => input.id.includes(String(item.id)) && input.id.includes(propName));
            if (el) {
                el.focus();
                el.select?. ();
            }
        };
        requestAnimationFrame(() => setTimeout(focusField, 40));
        setTimeout(focusField, 220);
    };
    // Tiradores del lienzo: escriben width/height del nodo (sin guardar en
    // el servidor hasta pulsar Guardar, como cualquier cambio).
    const resizeWidget = (id, size) => {
        rememberInspector();
        setItems((previous) => {
            recordUndo(previous || []);
            const findInTree = (nodes) => {
                for (const node of nodes || []) {
                    if (node.id === id) return node;
                    const hit = findInTree(node.children);
                    if (hit) return hit;
                }
                return null;
            };
            // Cada widget arrastra en su propia moneda: el Icon escala su
            // glifo (`size` = el mayor lado) y el Avatar acompaña sus
            // iniciales (`size` = el menor lado). El resto (Divider incluido)
            // escribe width/height tal cual, como siempre.
            const current = findInTree(previous || []);
            const type = current?.type || current?.name;
            let patch = { ...size };
            // El arrastre libre en un Stack adjunta su medida pintada para
            // que un Stack explícito crezca al tamaño real del hijo; esa
            // medida no es una prop del widget y no se persiste.
            const measureW = patch._measureWidth;
            const measureH = patch._measureHeight;
            delete patch._measureWidth;
            delete patch._measureHeight;
            if (type === 'Icon') {
                const glyph = Math.max(patch.width ?? 0, patch.height ?? 0);
                if (glyph > 0) patch = { size: glyph };
            } else if (type === 'Avatar') {
                const glyph = Math.min(patch.width ?? Infinity, patch.height ?? Infinity);
                if (Number.isFinite(glyph)) patch = { ...patch, size: Math.max(24, glyph) };
            }
            // Si el padre es un Stack con tamaño explícito y el hijo ya no
            // cabe, el Stack crece hasta contenerlo (al mayor de sus hijos);
            // uno automático ya se ajusta solo vía su min-size del framework.
            const findParentInTree = (nodes, parent = null) => {
                for (const node of nodes || []) {
                    if (node.id === id) return parent;
                    const hit = findParentInTree(node.children, node);
                    if (hit) return hit;
                }
                return null;
            };
            const parentNode = findParentInTree(previous || []);
            let parentPatch = null;
            if (parentNode && (parentNode.type || parentNode.name) === 'Stack') {
                const effW = patch.width ?? patch.size ?? current?.props?.width ?? current?.props?.size ?? measureW ?? 0;
                const effH = patch.height ?? patch.size ?? current?.props?.height ?? current?.props?.size ?? measureH ?? 0;
                let needW = (patch.left ?? current?.props?.left ?? 0) + effW;
                let needH = (patch.top ?? current?.props?.top ?? 0) + effH;
                // El Stack crece hasta el mayor de sus hijos, no solo hasta
                // el que se está arrastrando: un hermano más grande manda.
                for (const sibling of parentNode.children || []) {
                    if (sibling.id === id) continue;
                    const sibW = sibling.props?.width ?? sibling.props?.size ?? 0;
                    const sibH = sibling.props?.height ?? sibling.props?.size ?? 0;
                    needW = Math.max(needW, (sibling.props?.left ?? 0) + sibW);
                    needH = Math.max(needH, (sibling.props?.top ?? 0) + sibH);
                }
                const grow = {};
                if (typeof parentNode.props?.width === 'number' && needW > parentNode.props.width) {
                    grow.width = Math.ceil(needW / 4) * 4;
                }
                if (typeof parentNode.props?.height === 'number' && needH > parentNode.props.height) {
                    grow.height = Math.ceil(needH / 4) * 4;
                }
                if (Object.keys(grow).length) parentPatch = grow;
            }
            const update = (nodes) => (nodes || []).map((node) => {
                if (node.id === id) return { ...node, props: { ...node.props, ...patch } };
                const children = update(node.children);
                return parentPatch && node.id === parentNode.id
                    ? { ...node, props: { ...node.props, ...parentPatch }, children }
                    : { ...node, children };
            });
            return update(previous || []);
        });
        restoreInspector();
    };
    const selectScreen = () => {
        // Editar el fondo del lienzo en modo contenido edita el contenedor
        // dueño del contenido, no la pantalla.
        setSelectedMany([]);
        setSelected(isolating ? targetNode.id : SCREEN_SELECTION_ID);
        /** @type {any} */ (window).__openWidgetEditor?. ();
    };
    const moveWidget = (sourceId, targetId) => {
        // Soltar en el fondo estando aislado mueve dentro del widget dueño.
        const effectiveTarget = isolating && targetId === null ? targetNode.id : targetId;
        rememberInspector();
        setItems((previous) => {
            recordUndo(previous || []);
            return moveNode(previous || [], sourceId, effectiveTarget);
        });
        setSelected(sourceId);
        setSelectedMany([sourceId]);
        restoreInspector();
    };
    const reorderWidgets = (sourceId, targetId) => {
        rememberInspector();
        setItems((previous) => {
            recordUndo(previous || []);
            const current = previous || [];
            // Con multiselección, el arrastre mueve el grupo entero en su
            // orden interno en vez de solo el nodo agarrado.
            if (effectiveMany.length > 1 && effectiveMany.includes(sourceId)) {
                const grouped = reorderGroup(current, effectiveMany, targetId);
                if (grouped) return grouped;
            }
            return reorderNode(current, sourceId, targetId);
        });
        restoreInspector();
    };

    // Grupo vigente: primario + multiselección, solo ids que aún existen
    // (la lista guardada puede arrastrar ids de widgets ya borrados).
    const effectiveMany = /** @type {string[]} */ ([...new Set([
        String(selected.valueOf() || ''),
        ...(( /** @type {any[]} */ (selectedMany.valueOf())) || [])
    ])].filter((id) => id && id !== SCREEN_SELECTION_ID && findNode(list, id)));

    // Soltar sobre una banda del chrome: solo entra su propia pieza (y
    // sustituye a la que haya). Lo demás se rechaza con aviso en vez de
    // caer en silencio al final del cuerpo, que era lo que la banda insinuaba.
    const dropOnChrome = (slot, data) => {
        if (!data) return;
        const expected = slot === 'appBar' ? 'AppBar' : 'BottomNavigation';
        const node = data.id ? findNode(list, data.id) : null;
        const type = node
            ? String(node.type || node.name || '')
            : createNode(data).type;
        if (type !== expected) {
            notify(t(slot === 'appBar' ? 'cvRejectTop' : 'cvRejectBottom'), 'error');
            return;
        }
        if (data.id) {
            moveWidget(data.id, null);
            setActiveChromeVisibility(slot, true);
        } else {
            addWidget(data);
        }
    };

    // Alinear la selección múltiple dentro de su Stack: izquierda, centro o
    // derecha comunes, escribiendo `left` de cada hermano con su ancho.
    const alignSelected = (mode) => {
        const ids = effectiveMany;
        if (ids.length < 2) return;
        const findParent = (nodes, id, parent = null) => {
            for (const node of nodes || []) {
                if (node.id === id) return parent;
                const hit = findParent(node.children, id, node);
                if (hit) return hit;
            }
            return null;
        };
        const parents = new Set(ids.map((id) => findParent(list, id)?.id || '__root__'));
        const parent = parents.size === 1 ? findParent(list, ids[0]) : null;
        const parentType = String(parent?.type || parent?.name || '');
        if (!parent || parentType !== 'Stack') {
            notify(t('cvAlignNeedsStack'), 'warning');
            return;
        }
        const geometry = (parent.children || [])
            .filter((child) => ids.includes(child.id))
            .map((child) => ({
                id: child.id,
                left: Number(child.props?.left) || 0,
                width: Number(child.props?.width) || 0
            }))
            .filter((entry) => entry.width > 0);
        if (geometry.length < 2) {
            notify(t('cvAlignNeedsStack'), 'warning');
            return;
        }
        const minLeft = Math.min(...geometry.map((entry) => entry.left));
        const maxRight = Math.max(...geometry.map((entry) => entry.left + entry.width));
        const center = (minLeft + maxRight) / 2;
        const patchById = new Map(geometry.map((entry) => [entry.id,
            mode === 'left' ? minLeft : mode === 'right' ? maxRight - entry.width : center - entry.width / 2]));
        rememberInspector();
        setItems((previous) => {
            recordUndo(previous || []);
            const update = (nodes) => (nodes || []).map((node) => patchById.has(node.id)
                ? { ...node, props: { ...node.props, left: Math.round(patchById.get(node.id)), pos: 'absolute' } }
                : { ...node, children: update(node.children) });
            return update(previous || []);
        });
        restoreInspector();
    };

    const selectedNodeForPublish = selected.valueOf() && String(selected.valueOf()) !== SCREEN_SELECTION_ID
        ? getSelectedNode()
        : null;
    const publishSelectedComponent = () => {
        if (!selectedNodeForPublish) return;
        const componentName = selectedNodeForPublish.name || selectedNodeForPublish.type || t('component');
        getPublishModal(undefined, {
            name: componentName,
            tree: selectedNodeForPublish,
            code: nodeModule(selectedNodeForPublish, componentName)
        });
        openStudioModal('publish');
    };

    const fab = FloatingActionButton({
        icon: 'grid_view',
        label: t('canvasActions'),
        actionRadius: 88,
        iconSize: 20,
        actionIconSize: 14,
        actions: [
            ...(isolating ? [{
                icon: 'check_circle',
                label: t('weContentDone'),
                onPress: exitContent
            }] : []),
            {
                icon: isPreview ? 'stop' : 'play_arrow',
                label: isPreview ? t('backToEdit') : t('tryApp'),
                onPress: () => setPreview(!isPreview)
            },
            { icon: 'menu_open', label: t('openLeftDrawer'), onPress: openLeftDrawer },
            {
                icon: 'tune',
                label: t('editWidget'),
                onPress: () => /** @type {any} */ (window).__openWidgetEditor?. ()
            },
            { icon: 'edit', label: t('editCode'), onPress: openCodeEditor },
            { icon: 'code', label: t('viewScreenCode'), onPress: openScreenCode },
            // Ajustes de navegación: AppBar, navbar, FAB y drawer.
            { icon: 'navigation', label: t('customizeNav'), onPress: () => /** @type {any} */ (window).__openNavigationEditor?. () },
            { icon: 'widgets', label: t('navGallery'), onPress: () => goTo('/pieces') },
            ...(selectedNodeForPublish ? [{ icon: 'publish', label: t('publishComponent'), onPress: publishSelectedComponent }] : []),
            ...(effectiveMany.length > 1 ? [
                { icon: 'format_align_left', label: t('cvAlignLeft'), onPress: () => alignSelected('left') },
                { icon: 'format_align_center', label: t('cvAlignCenter'), onPress: () => alignSelected('center') },
                { icon: 'format_align_right', label: t('cvAlignRight'), onPress: () => alignSelected('right') },
            ] : []),
            { icon: 'storefront', label: 'Marketplace', onPress: () => goTo('/marketplace') },
            { icon: 'folder_open', label: t('projects'), onPress: () => goTo('/projects') }
        ]
    });
    const content = Container({
        flex: 1,
        width: '100%',
        height: '100%',
        minHeight: '100%',
        display: 'flex',
        alignItems: isMobile ? 'stretch' : 'center',
        justifyContent: isMobile ? 'flex-start' : 'center',
        backgroundColor: colors.background,
        bgImage: !isMobile && !isPreview && grid.valueOf() ? `radial-gradient(circle, ${colors.border} 1px, transparent 1px)` : 'none',
        bgSize: '16px 16px',
        child: Column({
            width: '100%',
            height: '100%',
            alignItems: isMobile ? 'stretch' : 'center',
            justifyContent: isMobile ? 'flex-start' : 'center',
            gap: isMobile ? 0 : 12,
            children: [phoneScreen({
                items: visibleItems,
                onDrop: addWidget,
                onSelect: selectItem,
                onEditText: editTextOf,
                onSelectScreen: selectScreen,
                onMove: moveWidget,
                onReorder: reorderWidgets,
                onResize: resizeWidget,
                onSetProps: resizeWidget,
                onChromeDrop: dropOnChrome,
                selectedIds: effectiveMany,
                selectedId: String(selected.valueOf() || ''),
                device: String(device.valueOf() || 'Móvil'),
                zoom: Number(zoom.valueOf() || 100),
                preview: isPreview && !isolating,
                fullscreen: isMobile,
                // En modo contenido no hay chrome de la pantalla: el lienzo
                // es el contenido del widget, nada más.
                showAppBar: !isolating && chrome.showAppBar,
                showBottomNav: !isolating && chrome.showBottomNav,
                fab: chrome.fab,
                showFab: !isolating && chrome.showFab,
                drawer: chrome.drawer,
                showDrawer: chrome.showDrawer,
                screenLayout: activeScreenLayout,
                // Lienzo de un overlay: el cuerpo se vuelve su escenario
                // (scrim + panel) para verlo como se ejecutará en el teléfono.
                isolateOverlay: isolating && ['Modal', 'BottomSheet'].includes(String(targetNode.type || targetNode.name || ''))
                    ? { type: String(targetNode.type || targetNode.name || ''), props: targetNode.props || {} }
                    : null,
                overlayStage: overlayStageInfo
            })]
        })
    });
    const savedPosition = fabPosition.valueOf();
    const initialPosition = savedPosition && Number.isFinite(savedPosition.x) && Number.isFinite(savedPosition.y)
        ? { left: savedPosition.x, top: savedPosition.y }
        : { right: 20, bottom: 20 };
    stackPosition(fab, { position: 'stack', ...initialPosition });
    // Salida visible del modo prueba: mientras se navega no hay chrome, así
    // que el chip evita que el lienzo se quede «atrapado» en la app.
    const previewBadge = stackPosition(Chip({
        label: t('previewExit'),
        icon: 'play_circle',
        bgColor: colors.surface,
        color: colors.primary,
        textColor: colors.text,
        borderColor: colors.border,
        elevation: 2,
        onPress: () => setPreview(false)
    }), { top: 12, right: 12 });
    // Barra del editor de contenido: dice qué widget se está rellenando y
    // ofrece la salida («Listo») siempre a la vista, también en móvil.
    const contentBadge = isolating
        ? stackPosition(Card({
            maxWidth: 420,
            padding: 8,
            borderRadius: 16,
            bgColor: colors.surface,
            borderColor: colors.primary,
            elevation: 4,
            child: Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Icon({ name: 'dashboard_customize', size: 20, color: colors.primary }),
                    Column({
                        gap: 0,
                        alignItems: 'flex-start',
                        minWidth: 0,
                        flex: 1,
                        children: [
                            Text({
                                text: t('weEditingContent')(String(targetNode.name || targetNode.type)),
                                size: 14,
                                weight: 'bold',
                                color: colors.text,
                                lineClamp: 1,
                                overflow: 'hidden'
                            }),
                            Text({
                                text: t('weEditContentHint'),
                                size: 12,
                                color: colors.textSecondary,
                                lineClamp: 2
                            })
                        ]
                    }),
                    Button({
                        text: t('weContentDone'),
                        iconLeft: 'check',
                        variant: 'filled',
                        size: 'small',
                        onPress: exitContent
                    })
                ]
            })
        // Centrada arriba: es un modo de edición, no un aviso de esquina.
        }), { top: 12, centerX: true })
        : null;

    const canvas = Stack({
        width: '100%',
        height: '100%',
        minHeight: '100%',
        padding: isMobile ? 0 : 8,
        backgroundColor: colors.background,
        bgImage: !isMobile && !isPreview && grid.valueOf() ? `radial-gradient(circle, ${colors.border} 1px, transparent 1px)` : 'none',
        bgSize: '16px 16px',
        children: [content, isolating ? contentBadge : null, isPreview && !isolating ? previewBadge : null, fab]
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
        // Sin esto, en táctil el navegador toma el gesto para scroll o
        // selección antes de que el primer pointermove llegue.
        event.preventDefault();
        const bounds = canvas.getBoundingClientRect();
        const buttonBounds = fab.getBoundingClientRect();
        drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            bounds,
            // Tamaño leído UNA vez: leer offsetWidth en cada movimiento
            // forzaba layout 60 veces/s sobre el lienzo.
            width: buttonBounds.width,
            height: buttonBounds.height,
            originLeft: buttonBounds.left - bounds.left,
            originTop: buttonBounds.top - bounds.top
        };
        moved = false;
        fab.style.cursor = 'grabbing';
        // Capture on the actual trigger, not the outer Stack. Capturing on the
        // Stack retargets the following click to that wrapper, so the FAB's
        // click handler never receives it and the radial menu stays closed.
        // Best-effort: a synthetic/programmatic pointerdown has no active
        // pointer, and setPointerCapture throws NotFoundError for it —
        // capture only keeps fast moves attached, the drag works without.
        try { trigger.setPointerCapture?. (event.pointerId); } catch (e) {}
    });
    fab.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        if (Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 4) moved = true;
        if (!moved) return;
        // Se mueve con transform (compositor, sin layout por movimiento);
        // left/top solo se escriben al soltar, una sola vez.
        const maxX = Math.max(0, drag.bounds.width - drag.width);
        const maxY = Math.max(0, drag.bounds.height - drag.height);
        const x = Math.max(0, Math.min(maxX, drag.originLeft + (event.clientX - drag.startX)));
        const y = Math.max(0, Math.min(maxY, drag.originTop + (event.clientY - drag.startY)));
        fab.style.transform = `translate(${x - drag.originLeft}px, ${y - drag.originTop}px)`;
        event.preventDefault();
    });
    // Safari antiguo toma el gesto como scroll aunque haya touch-action:
    // mientras hay arrastre activo, el scroll se cancela aquí.
    fab.addEventListener('touchmove', (event) => {
        if (drag) event.preventDefault();
    }, { passive: false });
    const endDrag = (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        if (moved) {
            fab.addEventListener('click', (clickEvent) => {
                clickEvent.preventDefault();
                clickEvent.stopImmediatePropagation();
            }, { capture: true, once: true });
            const rect = fab.getBoundingClientRect();
            const x = Math.max(0, Math.min(drag.bounds.width - drag.width, rect.left - drag.bounds.left));
            const y = Math.max(0, Math.min(drag.bounds.height - drag.height, rect.top - drag.bounds.top));
            fab.style.transform = '';
            fab.style.left = `${x}px`;
            fab.style.top = `${y}px`;
            fab.style.right = 'auto';
            fab.style.bottom = 'auto';
            setFabPosition({ x, y });
        } else {
            fab.style.transform = '';
        }
        drag = null;
        moved = false;
        fab.style.cursor = 'grab';
    };
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);

    // Atajos del lienzo: deshacer/rehacer, duplicar y borrar lo seleccionado.
    // Nunca mientras se escribe en un campo (ahí mandan los atajos del texto)
    // ni en vista previa (la app no se edita).
    const onCanvasKeyDown = (event) => {
        const target = /** @type {any} */ (event.target);
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
        if (preview.valueOf()) return;
        const mod = event.metaKey || event.ctrlKey;
        const key = String(event.key || '');
        const currentCanvas = /** @type {any[]} */ (items.valueOf() || []);
        if (mod && key.toLowerCase() === 'z' && !event.shiftKey) {
            const previous = historyUndo(currentCanvas);
            if (previous) {
                event.preventDefault();
                setItems(previous.value);
            }
            return;
        }
        if (mod && (key.toLowerCase() === 'y' || (key.toLowerCase() === 'z' && event.shiftKey))) {
            const next = historyRedo(currentCanvas);
            if (next) {
                event.preventDefault();
                setItems(next.value);
            }
            return;
        }
        const selectedIdNow = String(selected.valueOf() || '');
        if (!selectedIdNow || selectedIdNow === SCREEN_SELECTION_ID) return;
        const groupIds = effectiveMany.length ? effectiveMany : [selectedIdNow];
        if (mod && key.toLowerCase() === 'd') {
            event.preventDefault();
            recordUndo(currentCanvas);
            const collectIds = (nodes, into = new Set()) => {
                for (const node of nodes || []) {
                    into.add(node.id);
                    collectIds(node.children, into);
                }
                return into;
            };
            let next = currentCanvas;
            const addedRoots = [];
            for (const id of groupIds) {
                const before = collectIds(next);
                next = duplicateNode(next, id);
                const walk = (nodes, parentAdded = false) => {
                    for (const node of nodes || []) {
                        const added = !before.has(node.id);
                        if (added && !parentAdded) addedRoots.push(node.id);
                        walk(node.children, added);
                    }
                };
                walk(next);
            }
            setItems(next);
            if (addedRoots.length) {
                setSelected(addedRoots[0]);
                setSelectedMany(addedRoots);
            }
            return;
        }
        if (key === 'Delete' || key === 'Backspace') {
            event.preventDefault();
            confirmAction({
                key: 'delete-widget',
                title: t('weDeleteWidget'),
                message: t('weDeleteConfirm'),
                confirmText: 'Eliminar',
                cancelText: 'Cancelar',
                variant: 'danger',
                onConfirm: () => {
                    const now = /** @type {any[]} */ (items.valueOf() || []);
                    recordUndo(now);
                    let next = now;
                    for (const id of groupIds) next = removeNode(next, id);
                    setItems(next);
                    setSelected(null);
                    setSelectedMany([]);
                }
            });
        }
    };
    canvas.onMount(() => window.addEventListener('keydown', onCanvasKeyDown));
    canvas.onUnmount(async() => window.removeEventListener('keydown', onCanvasKeyDown));

    return canvas;
};

export default HomeScreen;
