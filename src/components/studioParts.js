// components/studioParts.js
// Piezas reutilizables del Studio: chips, filas de propiedades, árbol de
// widgets y la maqueta del teléfono. Todo usa tokens del tema y un recurso
// local, así que la pantalla funciona sin red.
import {
    Column,
    Container,
    DraggBox,
    DroppBox,
    Row,
    Text,
    Icon,
    Chip,
    colors,
    useState
} from 'flet-box';
import { CHILD_TYPES, CHILDREN_TYPES, countNodes, createRealWidget } from '../database/widgetPreview.js';
import { openScreen } from '../database/projects/index.js';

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

const droppedWidgetRow = (item, handlers, selectedId = '', inline = false, depth = 0, fillHeight = false) => {
    const { onDrop, onSelect, onMove, onReorder, preview = false } = handlers;
    const targetId = String(item.props?._navigationTarget || '');
    // Modo prueba: el lienzo es la app de verdad. Sin marcos, sin bordes de
    // selección y sin arrastre; cada widget con destino navega al tocarlo.
    if (preview) {
        const previewChildren = (item.children || []).map((child) =>
            droppedWidgetRow(child, handlers, '', ROW_TYPES.has(item.type), depth + 1)
        );
        const previewChildProps = CHILDREN_TYPES.has(item.type)
            ? { children : previewChildren }
            : CHILD_TYPES.has(item.type)
                ? { child : previewChildren.length === 1 ? previewChildren[0] : (previewChildren.length ? Column({ children : previewChildren }): null) }
                : {};
        return createRealWidget(item.name, {
            ...(item.props || {}),
            ...previewChildProps,
            ...(targetId ? { onPress : () => openScreen(targetId) } : {})
        });
    }
    const children = (item.children || []).map((child) =>
        droppedWidgetRow(child, handlers, selectedId, ROW_TYPES.has(item.type), depth + 1)
    );
    const usesChildren = CHILDREN_TYPES.has(item.type);
    const usesChild = CHILD_TYPES.has(item.type);
    const childProps = usesChildren
        ? { children }
        : usesChild
            ? { child : children.length === 1 ? children[0] : (children.length ? Column({ children }) : null) }
            : {};
    const realWidget = createRealWidget(item.name, {
        ...(item.props || {}),
        ...childProps
    });
    const canNest = usesChildren || usesChild;
    const selected = !preview && selectedId === item.id;
    // Contorno permanente por tipo: los que admiten children van en azul, los
    // que admiten un child en verde y el resto en gris. El inset de los
    // contenedores evita que el borde del padre y el del hijo se peguen.
    const outlineColor = selected
        ? colors.primary
        : usesChildren
            ? colors.info
            : usesChild
                ? colors.success
                : colors.gray300;

    return DraggBox({
        group: 'studio.canvas',
        data: { id: item.id, name: item.name, icon: item.icon },
        cloneOnDrag: false,
        display: fillHeight ? 'flex' : undefined,
        flexDirection: fillHeight ? 'column' : undefined,
        flex: fillHeight ? 1 : undefined,
        height: fillHeight ? '100%' : undefined,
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
        child: DroppBox({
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
            width: inline ? 'auto' : '100%',
            display: fillHeight ? 'flex' : undefined,
            flexDirection: fillHeight ? 'column' : undefined,
            flex: fillHeight ? 1 : undefined,
            height: fillHeight ? '100%' : undefined,
            // Sin border-box el 100% no cuenta el borde ni el padding de la
            // fila: media 338 dentro de un telefono de 336 y el recorte la
            // pegaba a la derecha.
            boxSizing: 'border-box',
            minWidth: inline ? 96 : undefined,
            minHeight: canNest ? 48 : undefined,
            padding: canNest ? 4 : 0,
            gap: canNest ? 4 : undefined,
            borderRadius: 8,
            bgColor: usesChildren ? colors.surface : colors.card,
            borderColor: outlineColor,
            borderWidth: selected ? 2 : 1,
            borderStyle: 'solid',
            activeBgColor: colors.primaryBg,
            activeBorderColor: colors.primary,
            activeBorderStyle: 'dashed',
            activeBorderWidth: 2,
            showFeedback: true,
            cursor: 'pointer',
            onClick: (event) => {
                if (event && event.stopPropagation) event.stopPropagation();
                // El primer toque selecciona; el segundo, sobre el widget ya
                // seleccionado, ejecuta su evento. Así se prueba la navegación
                // sin salir del modo edición.
                if (selectedId === item.id && targetId) openScreen(targetId);
                else onSelect(item);
            },
            child: realWidget
        })
    });
};

const dropZone = ({ items = [], onDrop = (...args) => {}, onSelect = (...args) => {}, onMove = (...args) => {}, onReorder = (...args) => {}, fill = false, fillHeight = undefined, selectedId = '', preview = false }) => {
    // Modo prueba: el lienzo no es una zona de drop, es la app. Sin borde
    // discontinuo, sin rejilla y sin capturar el arrastre.
    if (preview) {
        return Container({
            width: '100%',
            minHeight: fill ? undefined : 72,
            display: 'flex',
            flexDirection: 'column',
            flex: fill ? 1 : undefined,
            height: fill ? fillHeight : undefined,
            minWidth: 0,
            boxSizing: 'border-box',
            bgColor: colors.card,
            overflow: 'hidden',
            child: items.length === 0
                ? null
                : Column({
                    width: '100%',
                    height: fill && items.length === 1 ? '100%' : undefined,
                    flex: fill && items.length === 1 ? 1 : undefined,
                    gap: 4,
                    children: items.map((item) => droppedWidgetRow(
                        item,
                        { onDrop, onSelect, onMove, onReorder, preview },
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
        // Un margen interior real: sin el, los widgets tocaban el marco del
        // telefono y su borde se confundia con el de la zona de drop.
        padding: 8,
        gap: 4,
        borderRadius: 12,
        bgColor: colors.background,
        borderColor: colors.border,
        borderWidth: 1,
        borderStyle: 'dashed',
        activeBgColor: colors.primaryBg,
        activeBorderColor: colors.primary,
        activeBorderStyle: 'solid',
        activeBorderWidth: 2,
        showFeedback: true,
        child: items.length === 0
            ? null
            : Column({
                    width: '100%',
                    height: fill && items.length === 1 ? '100%' : undefined,
                    flex: fill && items.length === 1 ? 1 : undefined,
                    gap: 4,
                    children: items.map((item) => droppedWidgetRow(
                        item,
                        { onDrop, onSelect, onMove, onReorder, preview },
                        selectedId,
                        false,
                        0,
                        fill && items.length === 1 && item.props?.height === '100%'
                    ))
                })
    });
};

export const phoneScreen = ({ items = [], onDrop = (...args) => {}, onSelect = (...args) => {}, onMove = (...args) => {}, onReorder = (...args) => {}, device = 'Móvil', zoom = 100, selectedId = '', preview = false, fullscreen = false } = {}) => {
    // En movil no se simula el telefono: el lienzo es el viewport entero, sin
    // marco ni esquinas redondeadas, y la zona de drop se estira con flex.
    if (fullscreen) {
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
                child: dropZone({
                    items,
                    onDrop,
                    onSelect,
                    onMove,
                    onReorder,
                    fill: true,
                    fillHeight: undefined,
                    selectedId,
                    preview
                })
            })
        });
    }
    const presets = {
        'Móvil': [344, 640],
        'Tablet': [420, 600],
        'Escritorio': [600, 440]
    };
    const preset = presets[device] || presets['Móvil'];
    const scale = Math.max(0.5, Math.min(1.5, (Number(zoom) || 100) / 100));
    const width = Math.round(preset[0] * scale);
    const height = Math.round(preset[1] * scale);

    return Container({
        width,
        maxWidth: '100%',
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
            child: dropZone({
                items,
                onDrop,
                onSelect,
                onMove,
                onReorder,
                fill: true,
                fillHeight: height - 8,
                selectedId,
                preview
            })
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
                children: ['Móvil', 'Tablet', 'Escritorio'].map((label, index) =>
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
                label: dragging ? 'Suelta en el teléfono' : `${count} en lienzo`,
                icon: dragging ? 'open_with' : 'widgets',
                active: dragging
            }),
            studioChip({ label: 'Limpiar', icon: 'delete_sweep', onPress: onClear })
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
        setItems([]);
        setRedoStack([]);
        setSelected(null);
        commit();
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
                children: ['Móvil', 'Tablet', 'Escritorio'].map((label) =>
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
                        label: !!dragging.valueOf() ? 'Suelta en el teléfono' : `${countNodes(list)} en lienzo`,
                        icon: !!dragging.valueOf() ? 'open_with' : 'widgets',
                        active: !!dragging.valueOf()
                    }),
                    studioChip({ label: 'Limpiar', icon: 'delete_sweep', onPress: clearCanvas })
                ]
            })
        ]
    });
};
