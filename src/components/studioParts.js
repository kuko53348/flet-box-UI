// components/studioParts.js
// Piezas reutilizables del Studio: chips, filas de propiedades, árbol de
// widgets y la maqueta del teléfono. Todo usa tokens del tema y un recurso
// local, así que la pantalla funciona sin red.
import {
    Button,
    Column,
    Container,
    Divider,
    DraggBox,
    DroppBox,
    Image,
    Stack,
    Row,
    Text,
    Icon,
    Chip,
    colors,
    stackPosition,
    useState,
    interpolate,
    getRam,
    runActions,
    goTo,
    SnackBar
} from 'flet-box';
import { t } from '../database/i18n.js';
import { CHILD_TYPES, CHILDREN_TYPES, CONTENT_SLOTS, childPropsFor, closeOverlayById, countNodes, createRealWidget, findNode, isPlaceholderImageNode, openOverlayById, registerOverlay, renderNodeWidget, resolveWidgetName } from '../database/widgetPreview.js';
import { getProjectDatasets } from '../database/projects/index.js';
import { clearActiveScreenCanvas, getScreens, openScreen } from '../database/projects/index.js';
import { confirmAction } from './layouts/ConfirmDialog.js';

// Widgets que disponen sus hijos en filas. El resto de conjuntos viven en
// widgetPreview.js para que el lienzo y el serializador no se separen.
const ROW_TYPES = new Set(['Row', 'GridView', 'Carousel', 'Menu', 'Stepper', 'Tabs']);

export const studioChip = ({ label, icon = null, active = false, size = 12, onPress = null }) =>
    Chip({
        label: label,
        icon: icon,
        size: size,
        onPress: onPress,
        variant: active ? 'filled' : 'outlined',
        bgColor: active ? colors.primaryBg : colors.card,
        color: active ? colors.primary : colors.textSecondary,
        textColor: active ? colors.primary : colors.textSecondary,
        borderColor: colors.border
    });

export const sectionLabel = (text) =>
    Text({ text: text, size: 12, weight: 700, color: colors.textSecondary });

export const hint = (text) =>
    Text({ text: text, size: 12, color: colors.textSecondary });

// Etiqueta flotante con la medición real durante un arrastre (redimensionar
// o mover en Stack): píxeles del marco tal como se ven, sin salir del lienzo
// a buscar el valor en el inspector.
const makeMeasurementLabel = () => {
    const label = document.createElement('div');
    label.dataset.fbMeasure = '1';
    label.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;background:${colors.primary};color:${colors.onPrimary};font:600 11px/1.4 sans-serif;padding:3px 8px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 14px ${colors.shadow};display:none;`;
    document.body.appendChild(label);
    return label;
};

export const swatches = (list) =>
    Row({
        gap: 8,
        children: list.map((swatch) => Container({
            width: 16,
            height: 16,
            borderRadius: 8,
            bgColor: swatch,
            border: `1px solid ${colors.border}`
        }))
    });

export const propRow = (title, control) =>
    Row({
        width: '100%',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        children: [
            Text({ text: title, size: 12, color: colors.textSecondary }),
            control
        ]
    });

export const widgetTile = ({ icon, name, active = false, onPress = null }) =>
    Container({
        width: '100%',
        padding: 8,
        gap: 8,
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        cursor: 'pointer',
        bgColor: active ? colors.primaryBg : colors.surface,
        border: `1px solid ${active ? colors.primary : colors.border}`,
        onClick: onPress,
        children: [
            Icon({ name: icon, size: 18, color: active ? colors.primary : colors.textSecondary }),
            Text({ text: name, size: 12, weight: 600, color: colors.text })
        ]
    });

export const actionRow = (icon, text) =>
    Container({
        width: '100%',
        padding: 8,
        gap: 8,
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        bgColor: colors.primaryBg,
        children: [
            Icon({ name: icon, size: 16, color: colors.primary }),
            Text({ text: text, size: 12, color: colors.text })
        ]
    });

const treeRow = (icon, text, depth = 0) =>
    Container({
        width: '100%',
        paddingTop: 4,
        paddingBottom: 4,
        paddingLeft: depth,
        gap: 8,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        children: [
            Icon({ name: icon, size: 16, color: colors.textSecondary }),
            Text({ text: text, size: 12, color: colors.text })
        ]
    });

export const widgetTree = (items = []) =>
    Container({
        width: '100%',
        padding: 8,
        gap: 4,
        borderRadius: 8,
        border: `1px solid ${colors.border}`,
        bgColor: colors.surface,
        children: [
            treeRow('smartphone', 'Pantalla · Inicio'),
            ...(items.length === 0
                ? [
                        treeRow('crop_square', 'Container', 8),
                        treeRow('view_agenda', 'Column', 16),
                        treeRow('text_fields', 'Text · Explora Chile', 24),
                        treeRow('image', 'Image · hero', 24),
                        treeRow('smart_button', 'ElevatedButton', 24)
                    ]
                : items.map((item) => treeRow(item.icon || 'widgets', item.name, 8)))
        ]
    });

const droppedWidgetRow = (item, handlers, selectedId = '', inline = false, depth = 0, fillHeight = false, scope = null, parentType = null) => {
    // `repeat` en el lienzo de edición: se dibuja una copia por entrada y dentro
    // de cada una las props pueden leer {{item}}, {{index}} y {{number}}. La
    // vista previa ya lo hacía en renderNodeWidget; sin esto, editar mostraba
    // una sola tarjeta con los placeholders sin resolver.
    const repeatSource = item?.props?.repeat;
    if (repeatSource) {
        const datasets = Object.fromEntries(
            getProjectDatasets().map((entry) => [entry.name, { keys: entry.keys || [], rows: entry.rows || [] }])
        );
        const resolved = typeof repeatSource === 'string'
            ? interpolate(repeatSource, { datasets, ...(scope || {}) })
            : repeatSource;
        const entries = Array.isArray(resolved) ? resolved : resolved ? [resolved] : [];
        const { repeat, repeatAs, ...restProps } = item.props;
        void repeat;
        void repeatAs;
        // El lienzo de edición dibuja como máximo 20 entradas: cada una es
        // un subárbol con DraggBox/DroppBox y listeners, y una API de 100
        // ítems reconstruidos en cada repintado (soltar, seleccionar…)
        // congelaba la pestaña. La app exportada y la vista previa llevan
        // la lista entera; aquí se avisa de las que faltan.
        const EDIT_REPEAT_LIMIT = 20;
        // Pausar para editar (por defecto en edición): el lienzo dibuja
        // una sola copia-con-la-primera-entrada para poder tocar el
        // widget sin perseguirlo entre cien clones; la lista completa
        // se corre en vista previa (y al exportar). El botón de la
        // tarjeta Repetición puede ejecutarla también aquí (false).
        const paused = !handlers.preview && getRam(`builder.repeatPaused.${item.id}`) !== false;
        const visible = paused ? entries.slice(0, 1) : entries.slice(0, EDIT_REPEAT_LIMIT);
        return Column({
            gap: 8,
            children: [
                ...visible.map((entry, index) => {
                    // Niveles de iteración como bucles anidados: item es la
                    // entrada actual, nested la del repeat padre y
                    // subnested la del abuelo (for x / for y in x / for d in y).
                    // Al entrar un nivel, cada nombre baja uno.
                    const parentScope = scope || {};
                    return droppedWidgetRow(
                        { ...item, props: restProps },
                        handlers,
                        selectedId,
                        inline,
                        depth,
                        fillHeight,
                        {
                            ...parentScope,
                            subnested: parentScope.nested,
                            nested: parentScope.item,
                            item: entry,
                            subnestedIndex: parentScope.nestedIndex,
                            nestedIndex: parentScope.index,
                            index,
                            subnestedNumber: parentScope.nestedNumber,
                            nestedNumber: parentScope.number,
                            number: index + 1
                        }
                    );
                }),
                // Sin avisos dentro del lienzo: el estado de la iteración
                // se cuenta en la tarjeta Repetición del inspector, no como
                // un widget más en la pantalla que se está diseñando.
            ]
        });
    }
    const { onDrop, onSelect, onMove, onReorder, onEditText, preview = false } = handlers;
    const isReusable = Boolean(item.componentId);
    const targetId = String(item.props?._navigationTarget || '');
    const leadingNode = item.type === 'AppBar' ? item.children?.[0] : null;
    const leadingProps = leadingNode?.props || {};
    const opensWidgetDrawer = leadingNode?.type === 'Icon'
        && ['menu', 'menu_open'].includes(String(leadingProps.name || ''))
        && !leadingProps.onPress && !leadingProps.onClick && !leadingProps.onclick;
    const appBarLeading = leadingNode
        ? createRealWidget(leadingNode.type || leadingNode.name, {
            ...leadingProps,
            ...(opensWidgetDrawer && handlers.onOpenDrawer ? { onPress: handlers.onOpenDrawer } : {})
        })
        : null;
    const rightActions = Array.isArray(item.props?.rightActions) ? item.props.rightActions : [];
    const appBarActions = item.type === 'AppBar'
        ? rightActions
            .filter((action) => action && typeof action === 'object')
            .map((action) => {
                const actionValue = String(action.action || action._action?.config?.screenId ? `screen:${action._action?.config?.screenId}` : action.route || '');
                const screenId = action.screenId || (actionValue.startsWith('screen:') ? actionValue.slice('screen:'.length) : action.route || '');
                const onPress = screenId ? () => openScreen(screenId) : undefined;
                return createRealWidget('Icon', {
                    name: String(action.icon || 'more_vert'),
                    size: 24,
                    color: item.props?.iconColor || item.props?.color || colors.onPrimary,
                    'aria-label': String(action.label || action.icon || 'Acción'),
                    ...(onPress ? { onPress } : {})
                });
            })
        : [];
    // La cadena de acciones del widget: en vista previa corre al tocar
    // (como en la app publicada) y en edición corre con el segundo toque,
    // igual que el destino de navegación directo que ya existía.
    const actionChain = Array.isArray(item.props?._actions)
        ? item.props._actions
        : item.props?._action ? [item.props._action] : [];
    const runChain = () => runActions(actionChain, {
        onNavigate: ( /** @type {any} */target) => {
            if (getScreens().some((screen) => screen.id === target)) openScreen(target);
            else goTo(target);
        },
        onSnack: ( /** @type {any} */message, /** @type {any} */type) => SnackBar({ message, type }).show(),
        onOpenOverlay: ( /** @type {any} */id) => openOverlayById(id),
        onCloseOverlay: ( /** @type {any} */id) => closeOverlayById(id),
        context: scope || {}
    });
    // Modo prueba: el lienzo es la app de verdad. Sin marcos, sin bordes de
    // selección y sin arrastre; cada widget con destino navega al tocarlo.
    if (preview) {
        if (isReusable) {
            return renderNodeWidget(item, targetId ? { onPress: () => openScreen(targetId) } : {}, scope || {}, { runActions: true, onOpenScreen: openScreen });
        }
        const previewChildren = (item.children || []).map((child) =>
            droppedWidgetRow(child, handlers, '', ROW_TYPES.has(item.type), depth + 1, false, scope, item.type)
        );
        const previewChildProps = item.type === 'AppBar'
            ? {
                ...(appBarLeading ? { leading: appBarLeading } : {}),
                ...(appBarActions.length ? { actions: appBarActions } : {})
            }
            : childPropsFor(item.type, previewChildren, item.props || {});
        // Overlay/feedback en preview: controlador real oculto y registrado
        // por id (lo abre una acción Abrir ventana); nada de representantes
        // apilados en el lienzo.
        if (['Modal', 'BottomSheet', 'AlertDialog', 'SnackBar'].includes(String(item.type || item.name || ''))) {
            const controller = createRealWidget(item.type || item.name, { ...(item.props || {}), ...previewChildProps }, scope || {}, { realOverlay: true });
            if (controller && (typeof controller.open === 'function' || typeof controller.show === 'function')) {
                registerOverlay(item.id, controller);
                const placeholder = Container({ width: 0, height: 0, overflow: 'visible' });
                // El overlay nace en document.body (pantalla completa): se
                // reparenta dentro del teléfono y el marco es su bloque
                // contenedor (ver phoneScreen), así al ejecutarlo se muestra
                // dentro del teléfono, no tapando todo el navegador.
                const rootEl = typeof controller.getElement === 'function'
                    ? controller.getElement()
                    : controller.modal?.getElement?. ();
                if (rootEl instanceof HTMLElement) placeholder.appendChild(rootEl);
                return placeholder;
            }
        }
        return createRealWidget(item.type || item.name, {
            ...(item.props || {}),
            ...previewChildProps,
            ...(actionChain.length ? { onPress: runChain } : targetId ? { onPress: () => openScreen(targetId) } : {})
        }, scope || {});
    }
    const children = (item.children || []).map((child) =>
        droppedWidgetRow(child, handlers, selectedId, ROW_TYPES.has(item.type), depth + 1, false, scope, item.type)
    );
    const usesChildren = CHILDREN_TYPES.has(item.type);
    const usesChild = CHILD_TYPES.has(item.type);
    const childProps = item.type === 'AppBar'
        ? {
            ...(appBarLeading ? { leading: appBarLeading } : {}),
            ...(appBarActions.length ? { actions: appBarActions } : {})
        }
        : childPropsFor(item.type, children, item.props || {});
    // En edición, un hijo de Stack con posición propia la lleva su envoltorio
    // DraggBox (el hijo directo que mide el Stack), no el widget interno:
    // si el widget interno se vuelve absolute, el envoltorio se colapsa a
    // su borde y el Stack automático deja de crecer hasta él. La vista
    // previa/exportación sí escriben pos/top/left en el widget (hijo real).
    const STACK_POSITION_KEYS = ['pos', 'position', 'top', 'right', 'bottom', 'left', 'inset'];
    const stackPositionProps = parentType === 'Stack' && !preview
        ? Object.fromEntries(STACK_POSITION_KEYS
            .filter((key) => item.props && Object.prototype.hasOwnProperty.call(item.props, key))
            .map((key) => [key, item.props[key]]))
        : {};
    const hasStackPosition = Object.keys(stackPositionProps).length > 0;
    const editItemProps = { ...(item.props || {}) };
    if (hasStackPosition) {
        for (const key of STACK_POSITION_KEYS) delete editItemProps[key];
    }
    // Un hijo de GridView se autoajusta a su celda (100% × 100%), igual que
    // en runtime: solo cambia lo pintado en edición, las props del nodo no.
    // Un hijo de Carousel llena su slide entero (la imagen toma toda la
    // pantalla del carrusel), no su tamaño suelto centrado.
    const inGrid = parentType === 'GridView';
    const inCarousel = parentType === 'Carousel';
    if (inGrid || inCarousel) {
        editItemProps.width = '100%';
        editItemProps.height = '100%';
        if (inCarousel && (item.type === 'Image' || item.type === 'Video')) editItemProps.fit = 'cover';
    }
    const editItem = hasStackPosition || inGrid || inCarousel ? { ...item, props: editItemProps } : item;
    const realWidget = isReusable
        ? renderNodeWidget(editItem)
        : createRealWidget(item.type || item.name, {
            ...editItemProps,
            ...childProps
        }, scope || {});
    // Widgets que se pintan a todo el ancho por sí mismos (Carousel, ListView,
    // Chart, Video, Maps…): el framework les pone width:100%. En una columna
    // centrada el envoltorio DraggBox se encogía al contenido (un Carousel de
    // 96px con la diapositiva dentro) porque ningún ancestro le daba ancho.
    // Si el widget pide 100%, el envoltorio también.
    const fillsWidth = String(realWidget?.style?.width || '') === '100%';
    const canNest = !isReusable && (usesChildren || usesChild || Boolean(CONTENT_SLOTS[item.type]));
    // Selección múltiple (Shift+clic): el primario es el último tocado y
    // conserva el tirador de tamaño; el resto del grupo comparte el contorno
    // fuerte sin abrir inspector ni ganar tiradores propios.
    const isPrimarySelected = !preview && selectedId === item.id;
    const inSelection = isPrimarySelected
        || (!preview && Array.isArray(handlers.selectedIds) && handlers.selectedIds.includes(item.id));
    const selected = inSelection;
    // Un widget con height:'100%' llena a su padre también cuando va dentro
    // de un Stack (p. ej. la imagen de fondo a pantalla completa): sin esto
    // el envoltorio DraggBox/DroppBox se encoge a su contenido y el 100%
    // del widget se resuelve contra la nada, dejando la imagen en una banda.
    const fillsHeight = Boolean(fillHeight) || item.props?.height === '100%';
    // Una imagen placeholder se dibuja como su caja 4x4 (el tamaño del propio
    // widget), no estirada a todo el ancho del padre: al presionarla se
    // cambia desde la galería (ver selectItem en HomeScreen).
    const imagePlaceholder = isPlaceholderImageNode(item);
    // Con ancho propio (numérico o fit-content) el envoltorio abraza al
    // widget: si no, ocupa todo el ancho del padre y la línea del tirador
    // derecho no sigue al widget al agrandar en horizontal. Un `size`
    // propio (Avatar/Icon) también abraza: su caja es ese tamaño, no la fila.
    // Ojo: en Text y similares `size` es la fuente, no la caja — solo abrazan
    // los tipos cuyo `size` ES el tamaño de su caja.
    const BOX_SIZE_TYPES = new Set(['Avatar', 'Icon', 'CircularBar', 'CircularChart', 'Gauge', 'Rings']);
    const hugWidget = !inCarousel && (imagePlaceholder
        || typeof item.props?.width === 'number'
        || item.props?.width === 'fit-content'
        || (BOX_SIZE_TYPES.has(String(item.type || item.name || '')) && typeof item.props?.size === 'number'));
    // Un solo tirador en la esquina inferior derecha (el puntico): su
    // arrastre horizontal manda el ancho y el vertical manda el alto, así
    // que agranda en ambas direcciones a la vez sin pasos intermedios.
    // El lado opuesto queda fijo. Solo con el widget seleccionado. El punto
    // se dibuja dentro de la esquina (su área de agarre sigue centrada en
    // ella) para que nunca quede recortado por el marco del teléfono.
    const snap4 = (value) => Math.round(value / 4) * 4;
    const attachResizeDrag = (element) => {
        if (!element) return;
        element.dataset.fbResizeHandle = '1';
        if (element.dataset.fbResizeAttached) return;
        element.dataset.fbResizeAttached = '1';
        element.style.touchAction = 'none';
        element.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
        });
        element.addEventListener('pointerdown', (down) => {
            if (down.button !== undefined && down.button !== 0) return;
            down.preventDefault();
            down.stopPropagation();
            // Tamaño de partida: la prop si es numérica; si no, el rect del
            // propio widget (no el del drop del cuerpo, que inflaba widgets
            // de ancho automático como una Column al primer arrastre).
            const wrapperEl = element.parentElement || null;
            const widgetEl = wrapperEl?.firstElementChild || null;
            const dropBoxEl = wrapperEl?.closest('[data-fb-drop]') || null;
            const widgetRect = widgetEl?.getBoundingClientRect() || null;
            const dropRect = dropBoxEl?.getBoundingClientRect() || null;
            const isDividerNode = (item.type || item.name) === 'Divider';
            const dividerVerticalNode = isDividerNode && item.props?.orientation === 'vertical';
            const startW = typeof item.props?.width === 'number' ? item.props.width : (dividerVerticalNode && dropRect ? dropRect.width : (widgetRect?.width || dropRect?.width || 0));
            const startH = typeof item.props?.height === 'number' ? item.props.height : (isDividerNode && !dividerVerticalNode && dropRect ? dropRect.height : (widgetRect?.height || dropRect?.height || 0));
            // Delimitación: el widget no puede salir de su contenedor (el drop
            // padre más cercano, o el cuerpo del teléfono). El máximo es el
            // espacio que queda desde su borde izquierdo/superior hasta el
            // interior de ese contenedor, bordes y padding incluidos.
            // Dentro de un Stack se delimita contra el contenedor de ARRIBA
            // del Stack, no contra el propio Stack: agrandar un hijo debe
            // agrandar el Stack (su tamaño sigue al mayor), no topar en su
            // caja actual.
            const stackDropEl = parentType === 'Stack'
                ? (element.closest('[data-fb-stack]')?.closest('[data-fb-drop]') || null)
                : null;
            let bodyDropEl = (stackDropEl || dropBoxEl)?.parentElement || null;
            while (bodyDropEl && !bodyDropEl.hasAttribute('data-fb-drop')) bodyDropEl = bodyDropEl.parentElement;
            const bodyRect = bodyDropEl?.getBoundingClientRect() || null;
            const bodyStyle = bodyDropEl ? getComputedStyle(bodyDropEl) : null;
            const insetOf = (style, side) => style
                ? (parseFloat(style[`padding${side}`]) || 0) + (parseFloat(style[`border${side}Width`]) || 0)
                : 0;
            const maxW = bodyRect && dropRect
                ? Math.max(24, bodyRect.right - insetOf(bodyStyle, 'Right') - dropRect.left)
                : Infinity;
            const maxH = bodyRect && dropRect
                ? Math.max(24, bodyRect.bottom - insetOf(bodyStyle, 'Bottom') - dropRect.top)
                : Infinity;
            // El tope medido puede no ser múltiplo de 4: tras limitar se baja
            // a la rejilla para no escribir tamaños fuera de escala.
            const clampSize = (raw, max) => {
                const clamped = Math.max(24, snap4(raw));
                return Number.isFinite(max)
                    ? Math.max(24, Math.floor(Math.min(max, clamped) / 4) * 4)
                    : clamped;
            };
            // Igual que en el movimiento libre: el Stack se pinta creciendo
            // durante el arrastre para que al soltar no salte si su padre
            // lo centra.
            const stackGrowEl = parentType === 'Stack' ? (element.closest('[data-fb-stack]') || null) : null;
            const stackGrowRect = stackGrowEl?.getBoundingClientRect() || null;
            const childWrapEl = dropBoxEl?.parentElement || null;
            let resizeSiblingMaxW = 0;
            let resizeSiblingMaxH = 0;
            if (stackGrowEl) {
                for (const sibling of stackGrowEl.children) {
                    if (sibling === childWrapEl || sibling.offsetLeft < 0 || sibling.offsetTop < 0) continue;
                    const siblingStyle = getComputedStyle(sibling);
                    resizeSiblingMaxW = Math.max(resizeSiblingMaxW, sibling.offsetLeft + sibling.offsetWidth + (parseFloat(siblingStyle.marginRight) || 0));
                    resizeSiblingMaxH = Math.max(resizeSiblingMaxH, sibling.offsetTop + sibling.offsetHeight + (parseFloat(siblingStyle.marginBottom) || 0));
                }
            }
            const dropRelLeft = dropRect && stackGrowRect ? dropRect.left - stackGrowRect.left : 0;
            const dropRelTop = dropRect && stackGrowRect ? dropRect.top - stackGrowRect.top : 0;
            // Durante el arrastre NO se escribe en Ram: cada escritura
            // reconstruía el lienzo y el inspector enteros (lag al soltar y
            // al seleccionar otro widget). Se pinta el tamaño directo en el
            // DOM y la prop se confirma una sola vez al soltar.
            let pendingSize = null;
            let measureLabel = null;
            const move = (event) => {
                // Si el botón se soltó fuera de la ventana, el pointerup no
                // llega: sin esta guarda el tirador se queda pegado al cursor
                // y sigue agrandando con cada movimiento sin pulsar.
                if (event.buttons === 0) {
                    up();
                    return;
                }
                pendingSize = {
                    width: clampSize(startW + event.clientX - down.clientX, maxW),
                    height: clampSize(startH + event.clientY - down.clientY, maxH)
                };
                if (!measureLabel) measureLabel = makeMeasurementLabel();
                measureLabel.textContent = `${pendingSize.width} × ${pendingSize.height}`;
                measureLabel.style.display = 'block';
                measureLabel.style.left = `${event.clientX + 14}px`;
                measureLabel.style.top = `${event.clientY - 30}px`;
                if ((item.type || item.name) === 'Icon' && widgetEl) {
                    widgetEl.style.fontSize = `${pendingSize.width}px`;
                }
                for (const target of [widgetEl, dropBoxEl, wrapperEl]) {
                    if (!target) continue;
                    // En un Divider el arrastre solo agranda su envoltorio: la
                    // línea no se pinta más gruesa en vivo (su grosor se
                    // cambia a mano en las props); pintarla aquí la deformaba
                    // en un rectángulo grueso hasta soltar.
                    const isDivider = (item.type || item.name) === 'Divider';
                    const dividerVertical = isDivider && item.props?.orientation === 'vertical';
                    if (!(target === widgetEl && dividerVertical)) {
                        target.style.width = `${pendingSize.width}px`;
                    }
                    if (!(target === widgetEl && isDivider && !dividerVertical)) {
                        target.style.height = `${pendingSize.height}px`;
                    }
                }
                if (stackGrowEl) {
                    stackGrowEl.style.minWidth = `${Math.max(resizeSiblingMaxW, dropRelLeft + pendingSize.width)}px`;
                    stackGrowEl.style.minHeight = `${Math.max(resizeSiblingMaxH, dropRelTop + pendingSize.height)}px`;
                }
            };
            const up = () => {
                measureLabel?.remove();
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', up);
                window.removeEventListener('blur', up);
                if (pendingSize) handlers.onResize?. (item.id, pendingSize);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
            window.addEventListener('blur', up);
        });
    };
    const resizeHandle = isPrimarySelected && !fillsHeight
        ? Container({
            pos: 'absolute',
            zIndex: 6,
            cursor: 'nwse-resize',
            width: 40,
            height: 40,
            right: -20,
            bottom: -20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            'aria-hidden': 'true',
            ref: attachResizeDrag,
            child: Container({
                pos: 'absolute',
                right: 18,
                bottom: 18,
                // Puntico visible sobre cualquier fondo: 12px con anillo de
                // superficie (el de 8px blanco se perdía sobre fotos claras).
                width: 12,
                height: 12,
                borderRadius: 999,
                border: `2px solid ${colors.surface}`,
                backgroundColor: colors.primary
            })
        })
        : null;
    // Dentro de un Stack el widget se coloca como en un lienzo: arrastrarlo
    // mueve su posición libremente (top/left acotados al contenedor de
    // arriba del Stack, que crece hasta contener al mayor) en vez de
    // reordenarlo en el flujo. La vista previa se pinta con transform y las
    // props se escriben una sola vez al soltar.
    const inStack = parentType === 'Stack' && !preview;
    const attachFreeDrag = (element) => {
        if (!element || !inStack) return;
        element.dataset.fbFreeDragRoot = '1';
        if (element.dataset.fbFreeDragAttached) return;
        element.dataset.fbFreeDragAttached = '1';
        element.style.touchAction = 'none';
        element.addEventListener('click', (event) => {
            if (element.dataset.fbFreeDragged) {
                delete element.dataset.fbFreeDragged;
                event.preventDefault();
                event.stopPropagation();
            }
        }, { capture: true });
        element.addEventListener('pointerdown', (down) => {
            if (down.button !== undefined && down.button !== 0) return;
            // La bolita de redimensionar manda sobre el movimiento libre:
            // sin esto, este handler en captura se la quedaba y agrandar
            // movía el widget en vez de redimensionarlo.
            if (down.target?.closest?. ('[data-fb-resize-handle]')) return;
            const dragOwner = down.target?.closest?. ('[data-fb-free-drag-root]');
            if (dragOwner && dragOwner !== element) return;
            // Sin esto, el arrastre nativo HTML5 se queda con el gesto tras
            // unos píxeles (el DraggBox ancestro —el Stack— sigue draggable
            // aunque este envoltorio se apague) y el widget apenas se mueve:
            // los pointermove dejan de llegar. Cancelar el pointerdown
            // evita el mousedown de compatibilidad que inicia ese arrastre.
            down.preventDefault();
            down.stopPropagation();
            down.stopImmediatePropagation?. ();
            const stackEl = element.closest('[data-fb-stack]');
            if (!stackEl) return;
            const wasDraggable = element.draggable;
            element.draggable = false;
            // Respaldo de lo anterior: ningún ancestro draggable (el
            // DraggBox del Stack, el del cuerpo…) puede quedarse con el
            // gesto nativo mientras dura este arrastre libre.
            const disabledAncestors = [];
            for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
                if (ancestor.draggable) {
                    disabledAncestors.push(ancestor);
                    ancestor.draggable = false;
                }
            }
            const startRect = element.getBoundingClientRect();
            const stackRect = stackEl.getBoundingClientRect();
            const relLeft0 = startRect.left - stackRect.left;
            const relTop0 = startRect.top - stackRect.top;
            // Límite del movimiento libre: el contenedor de ARRIBA del Stack
            // (su drop padre o el cuerpo), no la caja actual del Stack: al
            // colocar el widget más allá, el Stack crece hasta contenerlo.
            const stackDropEl = stackEl.closest('[data-fb-drop]');
            let limitEl = stackDropEl?.parentElement || null;
            while (limitEl && !limitEl.hasAttribute('data-fb-drop')) limitEl = limitEl.parentElement;
            const limitRect = limitEl?.getBoundingClientRect() || stackRect;
            const limitStyle = limitEl ? getComputedStyle(limitEl) : null;
            const limitInsetR = limitStyle ? (parseFloat(limitStyle.paddingRight) || 0) + (parseFloat(limitStyle.borderRightWidth) || 0) : 0;
            const limitInsetB = limitStyle ? (parseFloat(limitStyle.paddingBottom) || 0) + (parseFloat(limitStyle.borderBottomWidth) || 0) : 0;
            const maxLeft = Math.max(0, limitRect.right - limitInsetR - startRect.width - stackRect.left);
            const maxTop = Math.max(0, limitRect.bottom - limitInsetB - startRect.height - stackRect.top);
            // El Stack se pinta creciendo durante el arrastre (hasta el
            // borde lejano del widget, sin bajar del mayor hermano): si
            // creciera recién al soltar, un padre que lo centra desplazaría
            // su origen y el widget daría un salto al quedar colocado.
            let siblingMaxW = 0;
            let siblingMaxH = 0;
            for (const sibling of stackEl.children) {
                if (sibling === element || sibling.offsetLeft < 0 || sibling.offsetTop < 0) continue;
                const siblingStyle = getComputedStyle(sibling);
                siblingMaxW = Math.max(siblingMaxW, sibling.offsetLeft + sibling.offsetWidth + (parseFloat(siblingStyle.marginRight) || 0));
                siblingMaxH = Math.max(siblingMaxH, sibling.offsetTop + sibling.offsetHeight + (parseFloat(siblingStyle.marginBottom) || 0));
            }
            // Arrastrar un miembro de la multiselección mueve al grupo
            // entero dentro del Stack (mismo delta); al soltar se confirma
            // la posición de cada hermano, no solo la del agarrado.
            const groupSiblings = [];
            const selectedGroup = Array.isArray(handlers.selectedIds) ? handlers.selectedIds : [];
            if (selectedGroup.includes(item.id) && selectedGroup.length > 1) {
                for (const sibling of stackEl.children) {
                    const siblingId = sibling.dataset?.fbNodeId;
                    if (sibling === element || !siblingId || siblingId === item.id || !selectedGroup.includes(siblingId)) continue;
                    const siblingRect = sibling.getBoundingClientRect();
                    groupSiblings.push({
                        el: sibling,
                        id: siblingId,
                        relLeft: siblingRect.left - stackRect.left,
                        relTop: siblingRect.top - stackRect.top,
                        width: siblingRect.width,
                        height: siblingRect.height
                    });
                }
            }
            // Guías inteligentes: al arrastrar, el widget se ajusta a los
            // bordes y centros de sus hermanos y del propio Stack (con una
            // línea visible en el punto de ajuste), además del tope de 4px
            // del redimensionado. Afinar la posición deja de ser a ojo.
            const snapDistance = 6;
            const stackW = stackEl.clientWidth || stackRect.width;
            const stackH = stackEl.clientHeight || stackRect.height;
            const guideXs = [0, stackW / 2, stackW];
            const guideYs = [0, stackH / 2, stackH];
            for (const sibling of stackEl.children) {
                if (sibling === element || sibling.offsetLeft < 0 || sibling.offsetTop < 0) continue;
                guideXs.push(sibling.offsetLeft, sibling.offsetLeft + sibling.offsetWidth / 2, sibling.offsetLeft + sibling.offsetWidth);
                guideYs.push(sibling.offsetTop, sibling.offsetTop + sibling.offsetHeight / 2, sibling.offsetTop + sibling.offsetHeight);
            }
            const makeGuide = (vertical) => {
                const guide = document.createElement('div');
                guide.dataset.fbGuide = vertical ? 'x' : 'y';
                guide.style.cssText = `position:absolute;${vertical ? 'top:0;bottom:0;width:1px;' : 'left:0;right:0;height:1px;'}background:${colors.primary};opacity:.85;pointer-events:none;z-index:60;display:none;`;
                stackEl.appendChild(guide);
                return guide;
            };
            const guideX = makeGuide(true);
            const guideY = makeGuide(false);
            const clearGuides = () => {
                guideX.remove();
                guideY.remove();
            };
            let measureLabel = null;
            const snapAxis = (value, size, candidates, guide, horizontal) => {
                for (const target of candidates) {
                    for (const edge of [value, value + size / 2, value + size]) {
                        if (Math.abs(target - edge) <= snapDistance) {
                            if (horizontal) guide.style.left = `${target}px`;
                            else guide.style.top = `${target}px`;
                            guide.style.display = 'block';
                            return value + (target - edge);
                        }
                    }
                }
                guide.style.display = 'none';
                return value;
            };
            let movedFar = false;
            let lastLeft = null;
            let lastTop = null;
            const move = (event) => {
                if (event.buttons === 0) {
                    up();
                    return;
                }
                const dx = event.clientX - down.clientX;
                const dy = event.clientY - down.clientY;
                if (Math.hypot(dx, dy) > 4) movedFar = true;
                lastLeft = Math.min(maxLeft, Math.max(0, relLeft0 + dx));
                lastTop = Math.min(maxTop, Math.max(0, relTop0 + dy));
                lastLeft = snapAxis(lastLeft, startRect.width, guideXs, guideX, true);
                lastTop = snapAxis(lastTop, startRect.height, guideYs, guideY, false);
                lastLeft = Math.min(maxLeft, Math.max(0, lastLeft));
                lastTop = Math.min(maxTop, Math.max(0, lastTop));
                element.style.transform = `translate(${lastLeft - relLeft0}px, ${lastTop - relTop0}px)`;
                for (const sibling of groupSiblings) {
                    sibling.el.style.transform = `translate(${lastLeft - relLeft0}px, ${lastTop - relTop0}px)`;
                }
                if (!measureLabel) measureLabel = makeMeasurementLabel();
                measureLabel.textContent = `x ${Math.round(lastLeft)} · y ${Math.round(lastTop)} · ${Math.round(startRect.width)} × ${Math.round(startRect.height)}`;
                measureLabel.style.display = 'block';
                measureLabel.style.left = `${event.clientX + 14}px`;
                measureLabel.style.top = `${event.clientY - 30}px`;
                stackEl.style.minWidth = `${Math.max(siblingMaxW, lastLeft + startRect.width)}px`;
                stackEl.style.minHeight = `${Math.max(siblingMaxH, lastTop + startRect.height)}px`;
            };
            const up = () => {
                clearGuides();
                measureLabel?.remove();
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', up);
                window.removeEventListener('blur', up);
                element.draggable = wasDraggable;
                for (const ancestor of disabledAncestors) ancestor.draggable = true;
                if (!movedFar || lastLeft === null) {
                    element.style.transform = '';
                    for (const sibling of groupSiblings) sibling.el.style.transform = '';
                    return;
                }
                element.dataset.fbFreeDragged = '1';
                // pos absolute siempre: sin él, top/left sobre un hijo static
                // no mueven nada (el primer hijo va en flujo y los demás los
                // absolutiza la regla del Stack, pero el rect del widget
                // interno sigue static y los offsets se ignoran).
                const patch = {
                    top: Math.round(lastTop),
                    left: Math.round(lastLeft),
                    pos: 'absolute',
                    _measureWidth: Math.round(startRect.width),
                    _measureHeight: Math.round(startRect.height)
                };
                handlers.onSetProps?. (item.id, patch);
                // El resto del grupo confirmado con el mismo delta.
                for (const sibling of groupSiblings) {
                    handlers.onSetProps?. (sibling.id, {
                        top: Math.round(sibling.relTop + (lastTop - relTop0)),
                        left: Math.round(sibling.relLeft + (lastLeft - relLeft0)),
                        pos: 'absolute',
                        _measureWidth: Math.round(sibling.width),
                        _measureHeight: Math.round(sibling.height)
                    });
                }
                // El transform se limpia DESPUÉS del commit: quitarlo antes
                // dejaba ver el widget en su posición anterior durante el
                // frame que tarda el repintado (un fantasma parpadeante en
                // el último punto). Tras el commit, el elemento viejo ya
                // salió del árbol o ya repintó en su nuevo sitio.
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    element.style.transform = '';
                    for (const sibling of groupSiblings) sibling.el.style.transform = '';
                }));
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
            window.addEventListener('blur', up);
        }, { capture: true });
    };
    // Contorno permanente por tipo: los que admiten children van en azul, los
    // que admiten un child en verde y el resto en gris. El inset de los
    // contenedores evita que el borde del padre y el del hijo se peguen.
    // Contornos de edición casi imperceptibles: solo insinúan dónde
    // empieza y termina cada widget sin confundir el visual. El
    // seleccionado va entero, y el feedback de arrastre (activeBorder)
    // ya marca fuerte la zona destino mientras arrastras.
    const outlineColor = isPrimarySelected
        ? colors.primary
        : inSelection
            ? `color-mix(in srgb, ${colors.primary} 55%, transparent)`
            : usesChildren
                ? `color-mix(in srgb, ${colors.info} 7%, transparent)`
                : usesChild
                    ? `color-mix(in srgb, ${colors.success} 8%, transparent)`
                    : `color-mix(in srgb, ${colors.gray300} 9%, transparent)`;

    // Overlay/feedback (Modal, BottomSheet, AlertDialog, SnackBar): en el
    // lienzo principal no se dibujan — solo existen al ejecutarlos (preview).
    // Se crean y modifican desde el tab Modales (o Capas), sin ocupar sitio.
    if (['Modal', 'BottomSheet', 'AlertDialog', 'SnackBar'].includes(String(item.type || item.name || '')) && !preview) {
        return Container({ width: 0, height: 0, 'aria-hidden': 'true' });
    }

    // Bloqueado desde Capas: en edición se dibuja como en la app publicada,
    // sin DraggBox ni selección. Se desbloquea desde el panel Capas.
    if (item.props?._locked) {
        return renderNodeWidget(item, {}, scope || {});
    }

    // El contorno de edición sigue el radio del propio widget: si la imagen
    // va a 32, su borde interior también va a 32 en vez de quedarse en 8. Un
    // contenedor sin radio propio hereda el mayor de sus hijos directos: el
    // contorno de la fila que envuelve imágenes a 32 va a 32, y sus curvas
    // siguen a las de las fotos en vez de cruzarlas en líneas picadas.
    const ownRadius = Number(item.props?.borderRadius ?? item.props?.rounded);
    const childRadius = (item.children || []).reduce((max, child) => {
        const r = Number(child?.props?.borderRadius ?? child?.props?.rounded);
        return Number.isFinite(r) && r > max ? r : max;
    }, 0);
    const wrapRadius = Number.isFinite(ownRadius) && ownRadius > 0
        ? ownRadius
        : (childRadius > 0 ? childRadius : 8);
    // Una imagen no lleva borde de color en el lienzo cuando no está
    // seleccionada: sin anillo de edición alrededor; manda el radio de la
    // propia foto. Al seleccionarla, su borde SÍ aparece (primario entero,
    // 2px sólido) junto al puntico de redimensionar.
    const isImageNode = String(item.type || item.name || '') === 'Image';
    // Ancho del envoltorio de drop, decidido una sola vez: el DraggBox externo
    // lo comparte (abajo). Sin compartirlo, el DraggBox se encoge al contenido
    // en columnas alineadas al inicio y el 100% interior se resuelve contra
    // nada: Box/Text/Card/Checkbox… salían de 40-140px en vez de full width.
    const dropWidth = inGrid
        ? '100%'
        : hasStackPosition && item.props?.width !== '100%'
            ? 'fit-content'
            : hugWidget ? 'fit-content' : inline ? 'auto' : '100%';

    const dropBox = DroppBox({
        // Dentro de una banda de chrome la zona interna acepta también el
        // catálogo: si lo soltado es la pieza de la banda, onDrop delega en
        // ella (sustituir); si no, anida/reordena como siempre. Sin esto la
        // zona interna rechazaba el grupo y el drop se perdía en silencio.
        acceptGroups: canNest || handlers.inChromeBand ? ['studio-widgets', 'studio.canvas'] : ['studio.canvas'],
        onDrop: (data, group, event) => {
            // DroppBox ya consume el evento en la zona más interna.
            if (!data) return;
            // Dentro de una banda de chrome ocupada, la zona interna suele
            // ganar al punto y se quedaba el drop (anidar en el AppBar).
            // Si lo soltado ES la pieza de la banda, se delega en la banda
            // para que sustituya, como manda el slot; el resto anida igual.
            if (!preview && handlers.inChromeBand && handlers.onChromeDrop
                && chromeAccepts(handlers.inChromeBand, data, handlers)) {
                handlers.onChromeDrop(handlers.inChromeBand, data);
                return;
            }
            if (data.id) {
                if (data.id === item.id) return;
                // Soltar sobre un contenedor lo mete dentro; soltar sobre un
                // widget simple solo cambia su posición entre hermanos.
                if (canNest) onMove(data.id, item.id);
                else onReorder(data.id, item.id);
            } else if (canNest) {
                onDrop(data, item.id);
            }
        },
        width: dropWidth,
        display: fillsHeight ? 'flex' : undefined,
        flexDirection: fillsHeight ? 'column' : undefined,
        flex: fillsHeight ? 1 : undefined,
        height: fillsHeight || inGrid || inCarousel ? '100%' : undefined,
        // Sin border-box el 100% no cuenta el borde ni el padding de la
        // fila: media 338 dentro de un telefono de 336 y el recorte la
        // pegaba a la derecha.
        boxSizing: 'border-box',
        // Sin suelo de ancho: el mínimo de 96 en hijos de fila y el
        // min-content del DraggBox impedían encoger como en la vista
        // previa (donde el widget es el hijo flex con minWidth 0), y la
        // fila desbordaba su ancho real en edición.
        minWidth: 0,
        minHeight: canNest ? 48 : undefined,
        // Sin padding interior: cada nivel de envoltorio encogía el widget
        // frente a la vista previa (donde no hay envoltorio). El borde de
        // edición sigue marcando la zona; el feedback de arrastre pinta
        // el fondo activo, así que el aire interior no hace falta.
        padding: 0,
        gap: canNest ? 4 : undefined,
        borderRadius: wrapRadius,
        // Fondo transparente: si el widget no trae bgColor, debe verse
        // lo de atrás (su padre/pantalla), como en la app publicada —
        // con fondo opaco del envoltorio se pintaba negro.
        bgColor: 'transparent',
        // Marco por sombra interior y solo en selección: en reposo el
        // lienzo no dibuja nada alrededor de los widgets, para que la
        // edición sea visualmente la app (la simulación del teléfono).
        // El feedback de arrastre sigue pintando el fondo activo.
        shadow: inSelection ? `inset 0 0 0 2px ${isImageNode ? colors.primary : outlineColor}` : 'none',
        borderColor: outlineColor,
        borderWidth: 0,
        borderStyle: 'solid',
        activeBgColor: colors.primaryBg,
        activeBorderColor: colors.primary,
        activeBorderStyle: 'dashed',
        activeBorderWidth: 0,
        showFeedback: true,
        cursor: 'pointer',
        onClick: (event) => {
            if (event && event.stopPropagation) event.stopPropagation();
            // En edición tocar solo selecciona (y abre el inspector):
            // cambiar de pantalla es cosa de la demo (vista previa),
            // donde la cadena corre al tocar. Nada de navegar fuera
            // del lienzo mientras se está editando. Con Shift el clic
            // suma/quita de la selección múltiple (lo decide HomeScreen).
            onSelect(item, event);
        },
        child: resizeHandle
            ? Container({
                pos: 'relative',
                width: '100%',
                height: inGrid || inCarousel ? '100%' : undefined,
                // En widgets vacíos el contenido mide 0 y el envoltorio debe
                // igualar la caja visual del drop (su minHeight), o los
                // tiradores inferiores caen arriba solapados con los otros.
                minHeight: canNest ? 48 : undefined,
                overflow: 'visible',
                children: [realWidget, resizeHandle]
            })
            : realWidget
    });

    // Doble clic: editar el texto principal sin buscar el campo en el
    // inspector (el handler abre el inspector y enfoca ese campo).
    if (onEditText) {
        dropBox.addEventListener('dblclick', (event) => {
            if (event && event.stopPropagation) event.stopPropagation();
            onEditText(item);
        });
    }

    // Los tiradores viven dentro del DroppBox, anclados a su envoltorio
    // interno; ese envoltorio lleva el mismo minHeight que el drop (48 en
    // contenedores) para que en un widget vacío los tiradores inferiores no
    // caigan arriba solapados con los superiores.
    const dragBoxEl = DraggBox({
        group: 'studio.canvas',
        data: { id: item.id, name: item.name, icon: item.icon },
        // En táctil, agarrar al mover (sin long-press) y sin ceder el
        // gesto al scroll del teléfono: si no, el scroll se lo lleva y
        // el widget nunca se levanta. La vista previa no pasa por aquí.
        longPressMs: 0,
        touchAction: 'none',
        cloneOnDrag: false,
        ...(inStack ? { ref: attachFreeDrag } : {}),
        ...stackPositionProps,
        // Todo widget cuyo drop va a full width ocupa todo el ancho también
        // en edición (Box, Text, Card, Checkbox…): sin esto el envoltorio se
        // encoge al contenido en columnas alineadas al inicio.
        width: dropWidth === '100%' || fillsWidth ? '100%' : undefined,
        // Sin suelo min-content: como hijo flex debe poder encoger igual
        // que el widget en vista previa (minWidth 0 del framework).
        minWidth: 0,
        minHeight: 0,
        // El flex del nodo manda en su envoltorio, no solo dentro: sin
        // reenviar flex/flexGrow/alignSelf, el DraggBox (hijo flex real)
        // se encoge a su contenido y cada nivel anidado pierde ancho
        // frente a la vista previa, donde el widget sí es el hijo flex.
        ...(item.props?.flexGrow !== undefined ? { flexGrow: item.props.flexGrow } : {}),
        ...(item.props?.flexShrink !== undefined ? { flexShrink: item.props.flexShrink } : {}),
        ...(item.props?.alignSelf !== undefined ? { alignSelf: item.props.alignSelf } : {}),
        display: fillsHeight ? 'flex' : undefined,
        flexDirection: fillsHeight ? 'column' : undefined,
        flex: fillsHeight ? 1 : item.props?.flex,
        height: fillsHeight ? '100%' : undefined,
        opacity: 0.4,
        dragBorderColor: colors.primary,
        dragOverlayColor: colors.primaryBg,
        onDragStart: (event) => {
            // El widget más interno gana: sin esto el dragstart burbujea al
            // contenedor padre y sustituye el payload por el del padre.
            if (event && event.stopPropagation) event.stopPropagation();
        },
        onDragEnd: (event) => {
            if (event && event.stopPropagation) event.stopPropagation();
        },
        child: dropBox
    });
    // El arrastre libre en grupo (multiselección) reconoce a los hermanos
    // por este id en el DOM al moverlos juntos dentro de un Stack.
    if (dragBoxEl) dragBoxEl.dataset.fbNodeId = item.id;
    return dragBoxEl;
};

const dropZone = ({ items = [], onDrop = (...args) => {}, onSelect = (...args) => {}, onEditText = null, onSelectScreen = () => {}, onMove = (...args) => {}, onReorder = (...args) => {}, onResize = (...args) => {}, onSetProps = (...args) => {}, fill = false, fillHeight = undefined, selectedId = '', selectedIds = [], preview = false, screenSelected = false, screenLayout = /** @type {any} */ ({}), isolateOverlay = null }) => {
    // Modo prueba: el lienzo no es una zona de drop, es la app. Sin borde
    // discontinuo, sin rejilla y sin capturar el arrastre.
    if (preview) {
        return Container({
            width: '100%',
            minHeight: fill ? undefined : 72,
            display: 'flex',
            flex: fill ? 1 : undefined,
            height: fill ? fillHeight : undefined,
            minWidth: 0,
            boxSizing: 'border-box',
            // El cuerpo scrollea como en un teléfono real: sin esto, el
            // contenido más alto que el marco se recortaba sin acceso.
            // Sin scrollbar visible: el teléfono la superpone y la oculta.
            overflowY: 'auto',
            overflowX: 'hidden',
            scrollbarWidth: 'none',
            padding: screenLayout.padding ?? 8,
            backgroundColor: screenLayout.backgroundColor || colors.card,
            ...(screenLayout.bgImage ? { bgImage: screenLayout.bgImage } : {}),
            ...(screenLayout.bgSize ? { bgSize: screenLayout.bgSize } : {}),
            ...(screenLayout.bgPosition ? { bgPosition: screenLayout.bgPosition } : {}),
            ...(screenLayout.bgRepeat ? { bgRepeat: screenLayout.bgRepeat } : {}),
            ...(screenLayout.bgBlur ? { bgBlur: screenLayout.bgBlur } : {}),
            flexDirection: screenLayout.flexDirection || 'column',
            justifyContent: screenLayout.justifyContent || 'flex-start',
            alignItems: screenLayout.alignItems || 'stretch',
            child: items.length === 0
                ? null
                : Column({
                    width: '100%',
                    // minHeight (no height): con más contenido que el marco,
                    // la columna crece y el contenedor scrollea.
                    height: fill ? '100%' : undefined,
                    minHeight: fill ? '100%' : undefined,
                    flexDirection: screenLayout.flexDirection || 'column',
                    alignItems: screenLayout.alignItems || 'stretch',
                    justifyContent: screenLayout.justifyContent || 'flex-start',
                    gap: screenLayout.gap ?? 4,
                    children: items.map((item) => droppedWidgetRow(
                        item,
                        { onDrop, onSelect, onMove, onReorder, onResize, onSetProps, onEditText, preview, selectedIds },
                        '',
                        false,
                        0,
                        fill && items.length === 1 && item.props?.height === '100%'
                    ))
                })
        });
    }

    // Lienzo de un overlay (Modal/BottomSheet): se visualiza como se ejecutará
    // dentro del teléfono — scrim en el cuerpo y panel (centrado, o la hoja
    // abajo) con título y el contenido editable dentro, no widgets sueltos
    // flotando sobre el fondo de la pantalla.
    const stageProps = isolateOverlay?.props || {};
    const stageColumn = Column({
        width: '100%',
        height: !isolateOverlay && fill ? '100%' : undefined,
        minHeight: !isolateOverlay && fill ? '100%' : (isolateOverlay ? 48 : undefined),
        flexDirection: screenLayout.flexDirection || 'column',
        alignItems: isolateOverlay ? 'stretch' : (screenLayout.alignItems || 'stretch'),
        justifyContent: isolateOverlay ? 'flex-start' : (screenLayout.justifyContent || 'flex-start'),
        gap: screenLayout.gap ?? 4,
        children: items.map((item) => droppedWidgetRow(
            item,
            { onDrop, onSelect, onMove, onReorder, onResize, onSetProps, onEditText, preview, selectedIds },
            selectedId,
            false,
            0,
            fill && items.length === 1 && item.props?.height === '100%'
        ))
    });
    const stageTitle = stageProps.title
        ? Text({ text: String(stageProps.title), size: 18, weight: 'bold', color: stageProps.headerTextColor || colors.text })
        : null;
    const stageChild = !isolateOverlay
        ? (items.length === 0 ? null : stageColumn)
        : isolateOverlay.type === 'BottomSheet'
            ? Column({
                width: '100%',
                bgColor: stageProps.backgroundColor || colors.card,
                borderRadius: '16px 16px 0 0',
                padding: 16,
                gap: 12,
                alignItems: 'stretch',
                children: [
                    Row({ justifyContent: 'center', children: [Container({ width: 40, height: 4, borderRadius: 999, bgColor: colors.border })] }),
                    stageTitle,
                    stageColumn
                ].filter(Boolean)
            })
            : Column({
                width: typeof stageProps.width === 'number' || typeof stageProps.width === 'string' ? stageProps.width : 320,
                maxWidth: '92%',
                bgColor: stageProps.backgroundColor || colors.card,
                borderRadius: typeof stageProps.borderRadius === 'number' ? stageProps.borderRadius : 16,
                padding: typeof stageProps.padding === 'number' ? stageProps.padding : 16,
                gap: 12,
                alignItems: 'stretch',
                boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
                children: [stageTitle, stageColumn].filter(Boolean)
            });

    return DroppBox({
        acceptGroups: ['studio-widgets', 'studio.canvas'],
        onDrop: (data, group, event) => {
            if (!data) return;
            if (data.id) onMove(data.id, null);
            else onDrop(data, null);
        },
        width: '100%',
        minHeight: 72,
        display: fill ? 'flex' : undefined,
        flexDirection: fill ? 'column' : undefined,
        // El panel del overlay va centrado (modal) o abajo (hoja) en el cuerpo.
        alignItems: isolateOverlay ? 'center' : undefined,
        justifyContent: isolateOverlay ? (isolateOverlay.type === 'BottomSheet' ? 'flex-end' : 'center') : undefined,
        flex: fill ? 1 : undefined,
        height: fill ? fillHeight : undefined,
        minWidth: 0,
        boxSizing: 'border-box',
        // El cuerpo del teléfono scrollea: sin esto el contenido alto se
        // recortaba contra el marco (overflow visible + marco hidden).
        overflowY: 'auto',
        overflowX: 'hidden',
        // Un margen interior real: sin el, los widgets tocaban el marco del
        // telefono y su borde se confundia con el de la zona de drop.
        // En el lienzo de una hoja el panel va pegado al borde inferior.
        padding: isolateOverlay?.type === 'BottomSheet' ? 0 : (screenLayout.padding ?? 8),
        gap: screenLayout.gap ?? 4,
        borderRadius: 12,
        // En el lienzo de un overlay el cuerpo es el scrim del diálogo.
        bgColor: isolateOverlay ? (stageProps.overlayColor || colors.overlay) : (screenLayout.backgroundColor || colors.card),
        ...(!isolateOverlay && screenLayout.bgImage ? { bgImage: screenLayout.bgImage } : {}),
        ...(!isolateOverlay && screenLayout.bgSize ? { bgSize: screenLayout.bgSize } : {}),
        ...(!isolateOverlay && screenLayout.bgPosition ? { bgPosition: screenLayout.bgPosition } : {}),
        ...(!isolateOverlay && screenLayout.bgRepeat ? { bgRepeat: screenLayout.bgRepeat } : {}),
        ...(!isolateOverlay && screenLayout.bgBlur ? { bgBlur: screenLayout.bgBlur } : {}),
        borderColor: screenSelected && !preview ? colors.primary : colors.border,
        // Marco por sombra interior también en el cuerpo: el borde le
        // quitaba 2px al ancho útil frente a la vista previa. En reposo no
        // se dibuja (el lienzo es la simulación del teléfono); solo aparece
        // con la pantalla seleccionada.
        borderWidth: 0,
        shadow: screenSelected && !preview ? `inset 0 0 0 2px ${colors.primary}` : 'none',
        scrollbarWidth: 'none',
        // Sólido también en reposo: el dashed del cuerpo se veía picado.
        borderStyle: 'solid',
        activeBgColor: colors.primaryBg,
        activeBorderColor: colors.primary,
        activeBorderStyle: 'solid',
        activeBorderWidth: 0,
        showFeedback: true,
        onClick: preview ? undefined : onSelectScreen,
        child: stageChild
    });
};

// El chrome de la pantalla tiene su lugar fijo: el AppBar vive arriba y la
// navbar abajo, como en la app publicada. El lienzo les reserva su banda y el
// cuerpo queda entre las dos, así que lo que se arma es lo que se exporta.
export const CHROME_SLOT_TYPES = { appBar: 'AppBar', bottomNav: 'BottomNavigation' };

// Tipo de widget que trae un arrastre (catálogo por nombre, lienzo por id) y
// si cabe en la banda dada. Lo usan el predicado `accept` de las bandas (sin
// resaltar ni aceptar lo que no cabe) y la delegación de la zona interna.
function chromeTypeOf(data, handlers) {
    if (!data) return '';
    if (data.id) {
        const found = findNode(handlers?.canvasItems || [], data.id);
        return String(found?.type || found?.name || '');
    }
    return resolveWidgetName(data.name || data.type);
}

function chromeAccepts(slot, data, handlers) {
    return chromeTypeOf(data, handlers) === CHROME_SLOT_TYPES[slot];
}

// Separa el chrome del cuerpo. Un AppBar o una navbar nunca son contenido:
// aunque el nodo viva en el mismo array del lienzo, se dibujan en su banda.
export const splitChrome = (items = []) => {
    const list = Array.isArray(items) ? items : [];
    return {
        appBar: list.find((item) => item?.type === CHROME_SLOT_TYPES.appBar) || null,
        bottomNav: list.find((item) => item?.type === CHROME_SLOT_TYPES.bottomNav) || null,
        body: list.filter((item) => item?.type !== CHROME_SLOT_TYPES.appBar && item?.type !== CHROME_SLOT_TYPES.bottomNav)
    };
};

const CHROME_SLOT_COPY = {
    appBar: { icon: 'web_asset', label: 'AppBar', hint: 'banda superior' },
    // `bottom_navigation` no existe en la fuente de Material Icons que carga
    // el framework: se pintaba como texto de 112px y descentraba la banda.
    bottomNav: { icon: 'dock', label: 'Navbar', hint: 'banda inferior' }
};

/**
 * Una banda del chrome. Con widget dibuja el widget real (seleccionable); sin
 * widget y en edición deja un hueco que explica qué va ahí y acepta el drop;
 * en modo prueba, sin chrome no hay banda: la app se ve como se publica.
 */
const chromeBand = ({ slot, item, handlers, selectedId = '', preview = false, enabled = false, height = 60 }) => {
    if (!enabled) return null;
    if (item) {
        return DroppBox({
            acceptGroups: ['studio-widgets', 'studio.canvas'],
            // Resaltado honesto: la banda solo se enciende con su propia pieza.
            accept: (data) => chromeAccepts(slot, data, handlers),
            onDrop: (data) => {
                if (!data) return;
                // La banda solo admite su pieza: lo demás se rechaza con
                // aviso en vez de caer en silencio al final del cuerpo.
                if (handlers.onChromeDrop) {
                    handlers.onChromeDrop(slot, data);
                    return;
                }
                if (data.id) handlers.onMove(data.id, null);
                else handlers.onDrop(data);
            },
            width: '100%',
            height,
            flexShrink: 0,
            padding: 0,
            borderWidth: 0,
            borderStyle: 'solid',
            overflow: 'hidden',
            bgColor: 'transparent',
            activeBgColor: colors.primaryBg,
            activeBorderColor: colors.primary,
            activeBorderStyle: 'dashed',
            activeBorderWidth: 2,
            showFeedback: true,
            child: droppedWidgetRow(item, { ...handlers, preview, inChromeBand: slot }, preview ? '' : selectedId, false, 0, false)
        });
    }
    if (preview) return null;
    const copy = CHROME_SLOT_COPY[slot];
    return DroppBox( /** @type {any} */ ({
        acceptGroups: ['studio-widgets', 'studio.canvas'],
        // Resaltado honesto: la banda solo se enciende con su propia pieza.
        accept: (data) => chromeAccepts(slot, data, handlers),
        onDrop: (data) => {
            if (!data) return;
            // La banda solo admite su pieza: lo demás se rechaza con
            // aviso en vez de caer en silencio al final del cuerpo.
            if (handlers.onChromeDrop) {
                handlers.onChromeDrop(slot, data);
                return;
            }
            if (data.id) handlers.onMove(data.id, null);
            else handlers.onDrop(data);
        },
        width: '100%',
        height,
        flexShrink: 0,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderStyle: 'dashed',
        activeBgColor: colors.primaryBg,
        activeBorderColor: colors.primary,
        activeBorderStyle: 'dashed',
        activeBorderWidth: 2,
        showFeedback: true,
        child: Row({
            gap: 4,
            alignItems: 'center',
            justifyContent: 'center',
            children: [
                Icon({ name: copy.icon, size: 14, color: colors.textSecondary }),
                Text({ text: copy.label, size: 12, weight: 600, color: colors.textSecondary }),
                Text({ text: copy.hint, size: 12, color: colors.textSecondary })
            ]
        })
    }));
};

// La pantalla completa: banda del AppBar, cuerpo y banda de la navbar. El
// cuerpo se queda con el espacio que sobra, como el `body` del Scaffold.
const previewDrawer = (drawerConfig, onClose) => {
    const items = Array.isArray(drawerConfig?.items) ? drawerConfig.items : [];
    const position = drawerConfig?.position === 'right' ? 'right' : 'left';
    const width = Math.min(Number(drawerConfig?.width) || 280, 360);
    const blur = drawerConfig?.blur !== false;
    const blurIntensity = Number(drawerConfig?.blurIntensity) || 4;
    const margin = Number(drawerConfig?.margin) || 0;
    const radius = Number(drawerConfig?.borderRadius ?? 24);
    const elevation = Number(drawerConfig?.elevation ?? 4);
    const radiusStyle = position === 'right'
        ? `${radius}px 0 0 ${radius}px`
        : `0 ${radius}px ${radius}px 0`;

    const header = drawerConfig?.header || {};
    const headerType = ['text', 'image'].includes(header.type) ? header.type : 'none';
    const headerTitle = String(header.title || '');
    const headerSubtitle = String(header.subtitle || '');
    const headerImage = String(header.image || '');
    const headerBlock = headerType === 'none'
        ? Text({ text: 'Menú', size: 16, weight: 700, color: colors.text })
        : Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                headerType === 'image'
                    ? (headerImage
                        ? Image({
                            src: headerImage,
                            alt: headerTitle || 'Header del drawer',
                            width: '100%',
                            height: 120,
                            fit: 'cover',
                            borderRadius: 12
                        })
                        : Container({
                            height: 96,
                            borderRadius: 12,
                            backgroundColor: colors.background,
                            border: `1px dashed ${colors.border}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            child: Icon({ name: 'image', size: 28, color: colors.textSecondary })
                        }))
                    : null,
                headerTitle ? Text({ text: headerTitle, size: 16, weight: 700, color: colors.text }) : null,
                headerSubtitle ? Text({ text: headerSubtitle, size: 12, color: colors.textSecondary }) : null
            ].filter(Boolean)
        });

    const footer = drawerConfig?.footer || {};
    const footerType = ['text', 'button'].includes(footer.type) ? footer.type : 'none';
    const footerTarget = String(footer.screenId || '');
    const footerBlock = footerType === 'none' ? null : Column({
        gap: 8,
        alignItems: 'stretch',
        children: [
            Divider({ thickness: 1, color: colors.textSecondary }),
            footerType === 'text'
                ? Text({ text: String(footer.text || 'Footer'), size: 12, color: colors.textSecondary })
                : Button( /** @type {any} */ ({
                    text: String(footer.label || 'Acción'),
                    icon: String(footer.icon || 'arrow_forward'),
                    variant: 'text',
                    justifyContent: 'flex-start',
                    fullWidth: true,
                    color: colors.primary,
                    onPress: () => {
                        if (footerTarget) openScreen(footerTarget.replace(/^\/+/, ''));
                        onClose?. ();
                    }
                }))
        ]
    });

    return stackPosition(Container({
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: position === 'right' ? 'flex-end' : 'flex-start',
        zIndex: 200,
        backgroundColor: colors.overlay,
        backdropFilter: blur ? `blur(${blurIntensity}px)` : 'none',
        onClick: (event) => {
            if (event?.target === event?.currentTarget) onClose?. ();
        },
        child: Container({
            width,
            height: margin ? `calc(100% - ${margin * 2}px)` : '100%',
            margin,
            backgroundColor: colors.surface,
            borderRadius: radiusStyle,
            boxShadow: `${position === 'right' ? -elevation : elevation}px 0 ${elevation * 2}px ${colors.shadow}`,
            padding: 16,
            boxSizing: 'border-box',
            child: Column({
                gap: 12,
                height: '100%',
                alignItems: 'stretch',
                children: [
                    headerBlock,
                    Container({
                        flex: 1,
                        minHeight: 0,
                        overflow: 'auto',
                        child: Column({
                            gap: 8,
                            alignItems: 'stretch',
                            children: items.map((item) => Button( /** @type {any} */ ({
                                text: String(item.label || 'Item'),
                                icon: String(item.icon || 'circle'),
                                variant: 'text',
                                justifyContent: 'flex-start',
                                fullWidth: true,
                                color: colors.text,
                                onPress: () => {
                                    const target = item.screenId || item.route;
                                    if (target) openScreen(String(target).replace(/^\/+/, ''));
                                    onClose?. ();
                                }
                            })))
                        })
                    }),
                    footerBlock
                ].filter(Boolean)
            })
        })
    // El AppBar del framework es sticky con zIndex 100; el overlay del drawer
    // tiene que quedar por encima para taparlo mientras el menú está abierto.
    }), { position: 'stack', top: 0, right: 0, bottom: 0, left: 0 });
};

const phoneStack = ({ items, handlers, selectedId = '', preview = false, showAppBar = false, showBottomNav = false, fab = null, showFab = false, drawer = null, showDrawer = false, screenLayout = {}, isolateOverlay = null, overlayStage = null }) => {
    const { appBar, bottomNav, body } = splitChrome(items);
    const bodyLayer = dropZone({
        items: body,
        onDrop: handlers.onDrop,
        onSelect: handlers.onSelect,
        onSelectScreen: handlers.onSelectScreen,
        onMove: handlers.onMove,
        onReorder: handlers.onReorder,
        onResize: handlers.onResize,
        onSetProps: handlers.onSetProps,
        fill: true,
        selectedId,
        selectedIds: handlers.selectedIds || [],
        preview,
        screenSelected: selectedId === '__screen__',
        screenLayout,
        isolateOverlay
    });
    const fabLayer = showFab && fab
        ? stackPosition(droppedWidgetRow(fab, { ...handlers, preview }, preview ? '' : selectedId, false, 0, false), {
            position: 'stack',
            right: 16,
            bottom: 16
        })
        : null;
    // Visualización de un aviso/mensaje dentro del teléfono: capa sobre el
    // cuerpo (diálogo centrado con scrim, o píldora abajo) que no intercepta
    // toques ni drops — se ve como se ejecutará sin salir de la edición.
    const stageLayer = !preview && overlayStage
        ? stackPosition(overlayStage.type === 'SnackBar'
            ? Container({
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                padding: 16,
                ref: (el) => { if (el) el.style.pointerEvents = 'none'; },
                child: Container({
                    bgColor: overlayStage.props?.backgroundColor || overlayStage.props?.bgColor || colors.secondary,
                    borderRadius: 16,
                    padding: '12px 16px',
                    child: Row({
                        gap: 12,
                        alignItems: 'center',
                        children: [
                            Text({ text: String(overlayStage.props?.message ?? 'SnackBar'), size: 14, color: colors.text }),
                            ...((overlayStage.props?.actionLabel || overlayStage.props?.actionText)
                                ? [Text({ text: String(overlayStage.props.actionLabel || overlayStage.props.actionText), size: 14, weight: '600', color: colors.primary })]
                                : []),
                            Icon({ name: 'close', size: 16, color: colors.textSecondary })
                        ]
                    })
                })
            })
            : Container({
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                ref: (el) => { if (el) el.style.pointerEvents = 'none'; },
                bgColor: overlayStage.props?.overlayColor || colors.overlay,
                child: Column({
                    width: typeof overlayStage.props?.width === 'number' ? overlayStage.props.width : 320,
                    maxWidth: '100%',
                    bgColor: overlayStage.props?.backgroundColor || colors.card,
                    borderRadius: typeof overlayStage.props?.borderRadius === 'number' ? overlayStage.props.borderRadius : 24,
                    padding: 16,
                    gap: 12,
                    alignItems: 'stretch',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
                    children: [
                        ...(overlayStage.props?.title ? [Text({ text: String(overlayStage.props.title), size: 18, weight: 'bold', color: colors.text })] : []),
                        ...(overlayStage.props?.message ? [Text({ text: String(overlayStage.props.message), size: 14, color: colors.textSecondary })] : []),
                        Row({
                            justifyContent: 'flex-end',
                            gap: 16,
                            children: [
                                ...(overlayStage.props?.showCancel === false ? [] : [Text({ text: String(overlayStage.props?.cancelText || 'Cancel'), size: 14, weight: '600', color: colors.textSecondary })]),
                                Text({ text: String(overlayStage.props?.confirmText || 'Accept'), size: 14, weight: '600', color: colors.primary })
                            ]
                        })
                    ]
                })
            }), { position: 'stack', top: 0, right: 0, bottom: 0, left: 0 })
        : null;
    return Column({
        width: '100%',
        height: '100%',
        gap: 0,
        display: 'flex',
        flexDirection: 'column',
        children: [
            chromeBand({ slot: 'appBar', item: appBar, handlers, selectedId, preview, enabled: showAppBar, height: 60 }),
            Stack({
                width: '100%',
                flex: 1,
                minHeight: 0,
                overflow: 'visible',
                children: [bodyLayer, stageLayer, fabLayer].filter(Boolean)
            }),
            chromeBand({ slot: 'bottomNav', item: bottomNav, handlers, selectedId, preview, enabled: showBottomNav, height: 68 })
        ]
    });
};

export const phoneScreen = ({ items = [], onDrop = (...args) => {}, onSelect = (...args) => {}, onEditText = null, onSelectScreen = () => {}, onMove = (...args) => {}, onReorder = (...args) => {}, onResize = (...args) => {}, onSetProps = (...args) => {}, onChromeDrop = null, selectedIds = [], device = 'Móvil', zoom = 100, selectedId = '', preview = false, fullscreen = false, showAppBar = false, showBottomNav = false, fab = null, showFab = false, drawer = null, showDrawer = false, screenLayout = {}, isolateOverlay = null, overlayStage = null } = {}) => {
    const handlers = { onDrop, onSelect, onEditText, onSelectScreen, onMove, onReorder, onResize, onSetProps, onChromeDrop, selectedIds, canvasItems: items, drawerOpen: false };
    const stackHolder = Stack({ width: '100%', height: '100%', flex: 1, minHeight: 0, overflow: 'hidden' });
    const renderStack = () => {
        const drawerOpen = !!(handlers.drawerOpen && showDrawer && drawer);
        stackHolder.replaceChildren(
            phoneStack({ items, handlers, selectedId, preview, showAppBar, showBottomNav, fab, showFab, drawer, showDrawer, screenLayout, isolateOverlay, overlayStage }),
            ...(drawerOpen ? [previewDrawer(drawer, handlers.onCloseDrawer)] : [])
        );
    };
    handlers.onOpenDrawer = () => { handlers.drawerOpen = true; renderStack(); };
    handlers.onCloseDrawer = () => { handlers.drawerOpen = false; renderStack(); };
    renderStack();
    // En móvil no se simula el teléfono: el lienzo es el viewport entero.
    // En escritorio tampoco: el dispositivo «Escritorio» ocupa todo el panel
    // central, sin marco ni esquinas redondeadas.
    if (fullscreen || device === 'Escritorio') {
        return Container({
            width: '100%',
            maxWidth: '100%',
            height: '100%',
            minHeight: '100%',
            padding: 0,
            borderRadius: 0,
            bgColor: colors.background,
            child: Container({
                width: '100%',
                height: '100%',
                borderRadius: 0,
                overflow: 'hidden',
                // En preview el marco es el bloque contenedor de los fixed:
                // los overlays llenan el teléfono, no el viewport entero.
                ...(preview ? { transform: 'translateZ(0)' } : {}),
                bgColor: colors.card,
                display: 'flex',
                flexDirection: 'column',
                child: stackHolder
            })
        });
    }
    const presets = {
        'Móvil': [360, 740],
        // Tablet más grande que el móvil y con proporción de tableta vertical.
        'Tablet': [640, 800]
    };
    const preset = presets[device] || presets['Móvil'];
    const largeScreen = typeof window !== 'undefined' && window.innerWidth >= 1280;
    const baseScale = largeScreen ? 1.03 : 1;
    const scale = Math.max(0.5, Math.min(1.6, ((Number(zoom) || 100) / 100) * baseScale));
    const width = Math.round(preset[0] * scale);
    const height = Math.round(preset[1] * scale);

    return Container({
        width,
        maxWidth: '100%',
        maxHeight: '100%',
        padding: 4,
        height,
        borderRadius: 24,
        bgColor: colors.gray900,
        boxShadow: `0 24px 60px ${colors.shadow}`,
        child: Container({
            width: '100%',
            height: '100%',
            borderRadius: 20,
            overflow: 'hidden',
            // Ídem en el marco con esquinas: en preview los overlays se
            // anclan a este contenedor (dentro del teléfono).
            ...(preview ? { transform: 'translateZ(0)' } : {}),
            bgColor: colors.card,
            display: 'flex',
            flexDirection: 'column',
            child: stackHolder
        })
    });
};

export const canvasToolbar = ({ count = 0, dragging = false, onClear = () => {} } = {}) =>
    Row({
        width: '100%',
        maxWidth: 640,
        wrap: true,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        children: [
            Row({
                gap: 8,
                children: [t('deviceMobile'), t('deviceTablet'), t('deviceDesktop')].map((label, index) =>
                    studioChip({ label: label, active: index === 0 })
                )
            }),
            Row({
                gap: 4,
                children: ['undo', 'redo', 'grid_on', 'zoom_out', 'zoom_in', 'play_circle'].map((name) =>
                    Icon({ name: name, size: 20, color: colors.textSecondary })
                )
            }),
            studioChip({
                label: dragging ? t('dropOnPhone') : t('onCanvas')(count),
                icon: dragging ? 'open_with' : 'widgets',
                active: dragging
            }),
            studioChip({ label: t('clear'), icon: 'delete_sweep', onPress: onClear })
        ]
    });

// Controles del modal «Screen». Comparten estado con el lienzo mediante claves
// useState, así que lo que se cambia aquí se ve enseguida en la pantalla.
export const screenControls = ({ onChange = () => {} } = {}) => {
    const [device, setDevice] = useState('builder.device', 'Móvil');
    const [zoom, setZoom] = useState('builder.zoom', 100);
    const [grid, setGrid] = useState('builder.grid', true);
    const [preview, setPreview] = useState('builder.preview', false);
    const [items, setItems] = useState('builder.canvas', []);
    const [redoStack, setRedoStack] = useState('builder.redo', []);
    const [, setSelected] = useState('builder.selected', null);
    const [dragging] = useState('builder.dragging', false);

    const stored = /** @type {any} */ (items.valueOf() || []);
    const list = /** @type {any[]} */ (Array.isArray(stored) ? stored : []);
    const redo = /** @type {any[]} */ (Array.isArray(redoStack.valueOf()) ? redoStack.valueOf() : []);
    const activeDevice = String(device.valueOf() || 'Móvil');
    const activeZoom = Number(zoom.valueOf() || 100);
    const gridOn = !!grid.valueOf();
    const previewOn = !!preview.valueOf();

    const commit = () => onChange();

    const clearCanvas = () => {
        confirmAction({
            key: 'clear-screen',
            title: 'Limpiar pantalla',
            message: 'Vas a limpiar la pantalla. Se quitarán todos los widgets del lienzo y se conservará la navegación. ¿Deseas continuar?',
            confirmText: 'Limpiar',
            cancelText: 'Cancelar',
            variant: 'danger',
            onConfirm: () => {
                clearActiveScreenCanvas();
                setRedoStack([]);
                commit();
            }
        });
    };
    const undo = () => {
        if (!list.length) return;
        const removed = list[list.length - 1];
        setItems(list.slice(0, -1));
        setRedoStack((previous) => [...( /** @type {any[]} */ (previous) || []), removed]);
        setSelected(null);
        commit();
    };
    const redoLast = () => {
        if (!redo.length) return;
        const restored = redo[redo.length - 1];
        setItems((previous) => [...( /** @type {any[]} */ (previous) || []), restored]);
        setRedoStack(redo.slice(0, -1));
        setSelected(restored.id);
        commit();
    };
    const zoomBy = (delta) => {
        const next = Math.max(50, Math.min(150, activeZoom + delta));
        setZoom(next);
        commit();
    };
    const actionIcon = (name, onPress, active = false) => Container({
        width: 40,
        height: 40,
        borderRadius: 8,
        border: `1px solid ${colors.border}`,
        bgColor: active ? colors.primaryBg : colors.card,
        cursor: 'pointer',
        onClick: onPress,
        child: Icon({ name, size: 20, color: active ? colors.primary : colors.textSecondary })
    });

    return Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Row({
                wrap: true,
                gap: 8,
                children: [t('deviceMobile'), t('deviceTablet'), t('deviceDesktop')].map((label) =>
                    studioChip({
                        label,
                        active: activeDevice === label,
                        onPress: () => {
                            setDevice(label);
                            commit();
                        }
                    })
                )
            }),
            Row({
                gap: 4,
                children: [
                    actionIcon('undo', undo),
                    actionIcon('redo', redoLast),
                    actionIcon('grid_on', () => {
                        setGrid(!gridOn);
                        commit();
                    }, gridOn),
                    actionIcon('zoom_out', () => zoomBy(-10)),
                    actionIcon('zoom_in', () => zoomBy(10)),
                    actionIcon('play_circle', () => {
                        setPreview(!previewOn);
                        commit();
                    }, previewOn)
                ]
            }),
            Row({
                wrap: true,
                gap: 8,
                children: [
                    studioChip({
                        label: !!dragging.valueOf() ? t('dropOnPhone') : `${countNodes(list)} en lienzo`,
                        icon: !!dragging.valueOf() ? 'open_with' : 'widgets',
                        active: !!dragging.valueOf()
                    }),
                    studioChip({ label: t('clear'), icon: 'delete_sweep', onPress: clearCanvas })
                ]
            })
        ]
    });
};
