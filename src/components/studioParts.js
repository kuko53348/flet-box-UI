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
import { CHILD_TYPES, CHILDREN_TYPES, countNodes, createRealWidget, isPlaceholderImageNode, renderNodeWidget } from '../database/widgetPreview.js';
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

const droppedWidgetRow = (item, handlers, selectedId = '', inline = false, depth = 0, fillHeight = false, scope = null) => {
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
    const { onDrop, onSelect, onMove, onReorder, preview = false } = handlers;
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
            ...(opensWidgetDrawer && handlers.onOpenDrawer ? { onPress : handlers.onOpenDrawer } : {})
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
                    name : String(action.icon || 'more_vert'),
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
        context: scope || {}
    });
    // Modo prueba: el lienzo es la app de verdad. Sin marcos, sin bordes de
    // selección y sin arrastre; cada widget con destino navega al tocarlo.
    if (preview) {
        if (isReusable) {
            return renderNodeWidget(item, targetId ? { onPress : () => openScreen(targetId) } : {}, scope || {}, { runActions: true, onOpenScreen: openScreen });
        }
        const previewChildren = (item.children || []).map((child) =>
            droppedWidgetRow(child, handlers, '', ROW_TYPES.has(item.type), depth + 1, false, scope)
        );
        const previewChildProps = CHILDREN_TYPES.has(item.type)
            ? { children : previewChildren }
            : CHILD_TYPES.has(item.type)
                ? { child : previewChildren.length === 1 ? previewChildren[0] : (previewChildren.length ? Column({ children : previewChildren }): null) }
                : {
                    ...(appBarLeading ? { leading : appBarLeading } : {}),
                    ...(appBarActions.length ? { actions : appBarActions } : {})
                };
        return createRealWidget(item.type || item.name, {
            ...(item.props || {}),
            ...previewChildProps,
            ...(actionChain.length ? { onPress : runChain } : targetId ? { onPress : () => openScreen(targetId) } : {})
        }, scope || {});
    }
    const children = (item.children || []).map((child) =>
        droppedWidgetRow(child, handlers, selectedId, ROW_TYPES.has(item.type), depth + 1, false, scope)
    );
    const usesChildren = CHILDREN_TYPES.has(item.type);
    const usesChild = CHILD_TYPES.has(item.type);
    const childProps = usesChildren
        ? { children }
        : usesChild
            ? { child : children.length === 1 ? children[0] : (children.length ? Column({ children }) : null) }
            : {
                ...(appBarLeading ? { leading : appBarLeading } : {}),
                ...(appBarActions.length ? { actions : appBarActions } : {})
            };
    const realWidget = isReusable
        ? renderNodeWidget(item)
        : createRealWidget(item.type || item.name, {
            ...(item.props || {}),
            ...childProps
        }, scope || {});
    const canNest = !isReusable && (usesChildren || usesChild);
    const selected = !preview && selectedId === item.id;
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
    const hugWidget = imagePlaceholder
        || typeof item.props?.width === 'number'
        || item.props?.width === 'fit-content'
        || typeof item.props?.size === 'number';
    // Un solo tirador en la esquina inferior derecha (el puntico): su
    // arrastre horizontal manda el ancho y el vertical manda el alto, así
    // que agranda en ambas direcciones a la vez sin pasos intermedios.
    // El lado opuesto queda fijo. Solo con el widget seleccionado. El punto
    // se dibuja dentro de la esquina (su área de agarre sigue centrada en
    // ella) para que nunca quede recortado por el marco del teléfono.
    const snap4 = (value) => Math.round(value / 4) * 4;
    const attachResizeDrag = (element) => {
        if (!element || element.dataset.fbResizeAttached) return;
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
            const dropBoxEl = wrapperEl?.firstElementChild || null;
            const widgetEl = dropBoxEl?.firstElementChild || null;
            const widgetRect = widgetEl?.getBoundingClientRect() || null;
            const dropRect = dropBoxEl?.getBoundingClientRect() || null;
            const startW = typeof item.props?.width === 'number' ? item.props.width : (widgetRect?.width || dropRect?.width || 0);
            const startH = typeof item.props?.height === 'number' ? item.props.height : (widgetRect?.height || dropRect?.height || 0);
            // En un Divider la línea manda su grosor (`thickness`), no la caja
            // con márgenes: partir de ahí para que el arrastre vertical
            // engorde la línea en vez de inflar una caja vacía.
            const dividerThickness = (item.type || item.name) === 'Divider'
                ? (typeof item.props?.thickness === 'number' ? item.props.thickness : 1)
                : null;
            // Delimitación: el widget no puede salir de su contenedor (el drop
            // padre más cercano, o el cuerpo del teléfono). El máximo es el
            // espacio que queda desde su borde izquierdo/superior hasta el
            // interior de ese contenedor, bordes y padding incluidos.
            const bodyDropEl = element.closest('[data-fb-drop]');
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
            // Durante el arrastre NO se escribe en Ram: cada escritura
            // reconstruía el lienzo y el inspector enteros (lag al soltar y
            // al seleccionar otro widget). Se pinta el tamaño directo en el
            // DOM y la prop se confirma una sola vez al soltar.
            let pendingSize = null;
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
                if (dividerThickness !== null) {
                    const vertical = item.props?.orientation === 'vertical';
                    const raw = dividerThickness + (vertical ? event.clientX - down.clientX : event.clientY - down.clientY);
                    const thick = Math.max(1, Math.floor(Math.min(vertical ? maxW : maxH, Math.max(1, snap4(raw))) / 4) * 4);
                    if (vertical) pendingSize.width = thick;
                    else pendingSize.height = thick;
                }
                if ((item.type || item.name) === 'Icon' && widgetEl) {
                    widgetEl.style.fontSize = `${pendingSize.width}px`;
                }
                for (const target of [widgetEl, dropBoxEl, wrapperEl]) {
                    if (!target) continue;
                    target.style.width = `${pendingSize.width}px`;
                    target.style.height = `${pendingSize.height}px`;
                }
            };
            const up = () => {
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
    const resizeHandle = selected && !fillsHeight
        ? Container({
            pos : 'absolute',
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
                right: 20,
                bottom: 20,
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: colors.primary
            })
        })
        : null;
    // Contorno permanente por tipo: los que admiten children van en azul, los
    // que admiten un child en verde y el resto en gris. El inset de los
    // contenedores evita que el borde del padre y el del hijo se peguen.
    // Contornos de edición casi imperceptibles: solo insinúan dónde
    // empieza y termina cada widget sin confundir el visual. El
    // seleccionado va entero, y el feedback de arrastre (activeBorder)
    // ya marca fuerte la zona destino mientras arrastras.
    const outlineColor = selected
        ? `color-mix(in srgb, ${colors.primary} 16%, transparent)`
        : usesChildren
            ? `color-mix(in srgb, ${colors.info} 12%, transparent)`
            : usesChild
                ? `color-mix(in srgb, ${colors.success} 12%, transparent)`
                : `color-mix(in srgb, ${colors.gray300} 15%, transparent)`;

    // Bloqueado desde Capas: en edición se dibuja como en la app publicada,
    // sin DraggBox ni selección. Se desbloquea desde el panel Capas.
    if (item.props?._locked) {
        return renderNodeWidget(item, {}, scope || {});
    }

    const dropBox = DroppBox({
        acceptGroups: canNest ? ['studio-widgets', 'studio.canvas'] : ['studio.canvas'],
        onDrop: (data, group, event) => {
            // DroppBox ya consume el evento en la zona más interna.
            if (!data) return;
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
        width: hugWidget ? 'fit-content' : inline ? 'auto' : '100%',
        display: fillsHeight ? 'flex' : undefined,
        flexDirection: fillsHeight ? 'column' : undefined,
        flex: fillsHeight ? 1 : undefined,
        height: fillsHeight ? '100%' : undefined,
        // Sin border-box el 100% no cuenta el borde ni el padding de la
        // fila: media 338 dentro de un telefono de 336 y el recorte la
        // pegaba a la derecha.
        boxSizing: 'border-box',
        minWidth: inline && !hugWidget ? 96 : undefined,
        minHeight: canNest ? 48 : undefined,
        padding: canNest ? 4 : 0,
        gap: canNest ? 4 : undefined,
        borderRadius: 8,
        // Fondo transparente: si el widget no trae bgColor, debe verse
        // lo de atrás (su padre/pantalla), como en la app publicada —
        // con fondo opaco del envoltorio se pintaba negro.
        bgColor: 'transparent',
        borderColor: outlineColor,
        borderWidth: selected ? 2 : 1,
        borderStyle: selected ? 'dashed' : 'solid',
        activeBgColor: colors.primaryBg,
        activeBorderColor: colors.primary,
        activeBorderStyle: 'dashed',
        activeBorderWidth: 2,
        showFeedback: true,
        cursor: 'pointer',
        onClick: (event) => {
            if (event && event.stopPropagation) event.stopPropagation();
            // En edición tocar solo selecciona (y abre el inspector):
            // cambiar de pantalla es cosa de la demo (vista previa),
            // donde la cadena corre al tocar. Nada de navegar fuera
            // del lienzo mientras se está editando.
            onSelect(item);
        },
        child: resizeHandle
            ? Container({
                pos : 'relative',
                width: '100%',
                // En widgets vacíos el contenido mide 0 y el envoltorio debe
                // igualar la caja visual del drop (su minHeight), o los
                // tiradores inferiores caen arriba solapados con los otros.
                minHeight: canNest ? 48 : undefined,
                overflow: 'visible',
                children: [realWidget, resizeHandle]
            })
            : realWidget
    });

    // Los tiradores viven dentro del DroppBox, anclados a su envoltorio
    // interno; ese envoltorio lleva el mismo minHeight que el drop (48 en
    // contenedores) para que en un widget vacío los tiradores inferiores no
    // caigan arriba solapados con los superiores.
    return DraggBox({
        group: 'studio.canvas',
        data: { id: item.id, name: item.name, icon: item.icon },
        // En táctil, agarrar al mover (sin long-press) y sin ceder el
        // gesto al scroll del teléfono: si no, el scroll se lo lleva y
        // el widget nunca se levanta. La vista previa no pasa por aquí.
        longPressMs: 0,
        touchAction: 'none',
        cloneOnDrag: false,
        display: fillsHeight ? 'flex' : undefined,
        flexDirection: fillsHeight ? 'column' : undefined,
        flex: fillsHeight ? 1 : undefined,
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
};

const dropZone = ({ items = [], onDrop = (...args) => {}, onSelect = (...args) => {}, onSelectScreen = () => {}, onMove = (...args) => {}, onReorder = (...args) => {}, onResize = (...args) => {}, fill = false, fillHeight = undefined, selectedId = '', preview = false, screenSelected = false, screenLayout = /** @type {any} */ ({}) }) => {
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
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: screenLayout.padding ?? 8,
            backgroundColor: screenLayout.backgroundColor || colors.card,
            ...(screenLayout.bgImage ? { bgImage : screenLayout.bgImage } : {}),
            ...(screenLayout.bgSize ? { bgSize : screenLayout.bgSize } : {}),
            ...(screenLayout.bgPosition ? { bgPosition : screenLayout.bgPosition } : {}),
            ...(screenLayout.bgRepeat ? { bgRepeat : screenLayout.bgRepeat } : {}),
            ...(screenLayout.bgBlur ? { bgBlur : screenLayout.bgBlur } : {}),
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
                        { onDrop, onSelect, onMove, onReorder, onResize, preview },
                        '',
                        false,
                        0,
                        fill && items.length === 1 && item.props?.height === '100%'
                    ))
                })
        });
    }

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
        padding: screenLayout.padding ?? 8,
        gap: screenLayout.gap ?? 4,
        borderRadius: 12,
        bgColor: screenLayout.backgroundColor || colors.card,
        ...(screenLayout.bgImage ? { bgImage : screenLayout.bgImage } : {}),
        ...(screenLayout.bgSize ? { bgSize : screenLayout.bgSize } : {}),
        ...(screenLayout.bgPosition ? { bgPosition : screenLayout.bgPosition } : {}),
        ...(screenLayout.bgRepeat ? { bgRepeat : screenLayout.bgRepeat } : {}),
        ...(screenLayout.bgBlur ? { bgBlur : screenLayout.bgBlur } : {}),
        borderColor: screenSelected && !preview ? colors.primary : colors.border,
        borderWidth: screenSelected && !preview ? 2 : 1,
        borderStyle: screenSelected && !preview ? 'solid' : 'dashed',
        activeBgColor: colors.primaryBg,
        activeBorderColor: colors.primary,
        activeBorderStyle: 'solid',
        activeBorderWidth: 2,
        showFeedback: true,
        onClick: preview ? undefined : onSelectScreen,
        child: items.length === 0
            ? null
            : Column({
                    width: '100%',
                    // minHeight (no height): con más contenido que el marco,
                    // la columna crece y el DroppBox scrollea por dentro.
                    height: fill ? '100%' : undefined,
                    minHeight: fill ? '100%' : undefined,
                    flexDirection: screenLayout.flexDirection || 'column',
                    alignItems: screenLayout.alignItems || 'stretch',
                    justifyContent: screenLayout.justifyContent || 'flex-start',
                    gap: screenLayout.gap ?? 4,
                    children: items.map((item) => droppedWidgetRow(
                        item,
                        { onDrop, onSelect, onMove, onReorder, onResize, preview },
                        selectedId,
                        false,
                        0,
                        fill && items.length === 1 && item.props?.height === '100%'
                    ))
                })
    });
};

// El chrome de la pantalla tiene su lugar fijo: el AppBar vive arriba y la
// navbar abajo, como en la app publicada. El lienzo les reserva su banda y el
// cuerpo queda entre las dos, así que lo que se arma es lo que se exporta.
export const CHROME_SLOT_TYPES = { appBar: 'AppBar', bottomNav: 'BottomNavigation' };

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
            onDrop: (data) => {
                if (!data) return;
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
            child: droppedWidgetRow(item, { ...handlers, preview }, preview ? '' : selectedId, false, 0, false)
        });
    }
    if (preview) return null;
    const copy = CHROME_SLOT_COPY[slot];
    return DroppBox( /** @type {any} */ ({
        acceptGroups: ['studio-widgets', 'studio.canvas'],
        onDrop: (data) => {
            if (!data) return;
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
        ? Text({ text : 'Menú', size: 16, weight: 700, color: colors.text })
        : Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                headerType === 'image'
                    ? (headerImage
                        ? Image({
                            src : headerImage,
                            alt : headerTitle || 'Header del drawer',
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
                headerTitle ? Text({ text : headerTitle, size: 16, weight: 700, color: colors.text }): null,
                headerSubtitle ? Text({ text : headerSubtitle, size: 12, color: colors.textSecondary }): null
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
                ? Text({ text : String(footer.text || 'Footer'), size: 12, color: colors.textSecondary })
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

const phoneStack = ({ items, handlers, selectedId = '', preview = false, showAppBar = false, showBottomNav = false, fab = null, showFab = false, drawer = null, showDrawer = false, screenLayout = {} }) => {
    const { appBar, bottomNav, body } = splitChrome(items);
    const bodyLayer = dropZone({
        items: body,
        onDrop: handlers.onDrop,
        onSelect: handlers.onSelect,
        onSelectScreen: handlers.onSelectScreen,
        onMove: handlers.onMove,
        onReorder: handlers.onReorder,
        onResize: handlers.onResize,
        fill: true,
        selectedId,
        preview,
        screenSelected: selectedId === '__screen__',
        screenLayout
    });
    const fabLayer = showFab && fab
        ? stackPosition(droppedWidgetRow(fab, { ...handlers, preview }, preview ? '' : selectedId, false, 0, false), {
            position : 'stack',
            right: 16,
            bottom: 16
        })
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
                children: [bodyLayer, fabLayer].filter(Boolean)
            }),
            chromeBand({ slot: 'bottomNav', item: bottomNav, handlers, selectedId, preview, enabled: showBottomNav, height: 68 })
        ]
    });
};

export const phoneScreen = ({ items = [], onDrop = (...args) => {}, onSelect = (...args) => {}, onSelectScreen = () => {}, onMove = (...args) => {}, onReorder = (...args) => {}, onResize = (...args) => {}, device = 'Móvil', zoom = 100, selectedId = '', preview = false, fullscreen = false, showAppBar = false, showBottomNav = false, fab = null, showFab = false, drawer = null, showDrawer = false, screenLayout = {} } = {}) => {
    const handlers = { onDrop, onSelect, onSelectScreen, onMove, onReorder, onResize, drawerOpen: false };
    const stackHolder = Stack({ width: '100%', height: '100%', flex: 1, minHeight: 0, overflow: 'hidden' });
    const renderStack = () => {
        const drawerOpen = !!(handlers.drawerOpen && showDrawer && drawer);
        stackHolder.replaceChildren(
            phoneStack({ items, handlers, selectedId, preview, showAppBar, showBottomNav, fab, showFab, drawer, showDrawer, screenLayout }),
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
        child: Container({
            width: '100%',
            height: '100%',
            borderRadius: 20,
            overflow: 'hidden',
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
