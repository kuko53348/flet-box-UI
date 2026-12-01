// screens/HomeScreen.js
// Lienzo principal: el catálogo de la izquierda arrastra widgets al teléfono
// centrado. Cada widget soltado es un nodo con hijos, así que se pueden soltar
// widgets dentro de otros widgets. El inspector sigue la selección.
import { Column, Container, colors, useState } from 'flet-box';
import { phoneScreen } from '../components/studioParts.js';
import { appendNode, createNode, moveNode, reorderNode } from '../database/widgetPreview.js';

export const HomeScreen = () => {
    const [items, setItems] = useState('builder.canvas', []);
    const [selected, setSelected] = useState('builder.selected', null);
    const [device] = useState('builder.device', 'Móvil');
    const [zoom] = useState('builder.zoom', 100);
    const [grid] = useState('builder.grid', true);
    const [preview] = useState('builder.preview', false);

    const stored = /** @type {any} */ (items.valueOf() || []);
    const list = /** @type {any[]} */ (Array.isArray(stored) ? stored : []);

    const addWidget = (data, parentId = null) => {
        const entry = createNode(data);
        setItems((previous) => appendNode(previous || [], parentId, entry));
        setSelected(entry.id);
    };
    const selectItem = (item) => setSelected(item.id);
    const moveWidget = (sourceId, targetId) => {
        setItems((previous) => moveNode(previous || [], sourceId, targetId));
        setSelected(sourceId);
    };
    const reorderWidgets = (sourceId, targetId) => {
        setItems((previous) => reorderNode(previous || [], sourceId, targetId));
    };

    return Container({
        flex: 1,
        width: '100%',
        minHeight: '100%',
        padding: 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
        bgImage: grid.valueOf() ? `radial-gradient(circle, ${colors.border} 1px, transparent 1px)` : 'none',
        bgSize: '16px 16px',
        child: Column({
            width: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            children: [phoneScreen({
                items: list,
                onDrop: addWidget,
                onSelect: selectItem,
                onMove: moveWidget,
                onReorder: reorderWidgets,
                selectedId: String(selected.valueOf() || ''),
                device: String(device.valueOf() || 'Móvil'),
                zoom: Number(zoom.valueOf() || 100),
                preview: !!preview.valueOf()
            })]
        })
    });
};

export default HomeScreen;
