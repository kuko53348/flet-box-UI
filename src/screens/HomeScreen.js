// screens/HomeScreen.js
// Lienzo principal: el catálogo de la izquierda arrastra widgets al teléfono
// centrado. Cada widget soltado es un nodo con hijos, así que se pueden soltar
// widgets dentro de otros widgets. El inspector sigue la selección.
import { Container, colors, useState } from 'flet-box';
import { phoneScreen } from '../components/studioParts.js';
import { createNode } from '../database/widgetPreview.js';

const appendNode = (nodes, parentId, node) => {
    const current = /** @type {any[]} */ (nodes || []);
    if (!parentId) return [...current, node];
    return current.map((item) => item.id === parentId
        ? { ...item, children : [...(item.children || []), node] }
        : { ...item, children: appendNode(item.children || [], parentId, node) });
};

const reorderNode = (nodes, sourceId, targetId) => {
    const current = /** @type {any[]} */ (nodes || []);
    const from = current.findIndex((item) => item.id === sourceId);
    const to = current.findIndex((item) => item.id === targetId);
    if (from >= 0 && to >= 0 && from !== to) {
        const next = [...current];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
    }
    return current.map((item) => ({ ...item, children: reorderNode(item.children || [], sourceId, targetId) }));
};

export const HomeScreen = () => {
    const [items, setItems] = useState('builder.canvas', []);
    const [selected, setSelected] = useState('builder.selected', null);
    const [device] = useState('builder.device', 'Móvil');
    const [zoom] = useState('builder.zoom', 100);
    const [grid] = useState('builder.grid', true);

    const stored = /** @type {any} */ (items.valueOf() || []);
    const list = /** @type {any[]} */ (Array.isArray(stored) ? stored : []);

    const addWidget = (data, parentId = null) => {
        const entry = createNode(data);
        setItems((previous) => appendNode(previous || [], parentId, entry));
        setSelected(entry.id);
    };
    const selectItem = (item) => setSelected(item.id);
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
        child: phoneScreen({
            items: list,
            onDrop: addWidget,
            onSelect: selectItem,
            onReorder: reorderWidgets,
            selectedId: String(selected.valueOf() || ''),
            device: String(device.valueOf() || 'Móvil'),
            zoom: Number(zoom.valueOf() || 100)
        })
    });
};

export default HomeScreen;
