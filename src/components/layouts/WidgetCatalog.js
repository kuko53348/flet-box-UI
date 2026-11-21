// components/layouts/WidgetCatalog.js
import { Container, Column, Row, Text, Icon, colors } from 'flet-box';

// WidgetCatalog muestra TODOS los widgets disponibles en el framework FletBox,
// organizados en 6 familias con sus íconos y nombre. Cada familia es una fila
// de `Row({wrap:true,gap:8})` con tiles 64×64 bordeados. El catálogo se usa
// tanto en el drawer izquierdo (móvil) como en el SidePanel (escritorio).
//
// Los íconos vienen de Material Symbols (nombre exacto según la fuente).
// Si algún nombre no aparece como glifo, se ignora silenciosamente.

const FAMILIES = [
    {
        title: 'Basic',
        // Widgets fundamentales: entrada, display, elemento simple
        items: [
            { icon: 'text_fields', label: 'Text' },
            { icon: 'image', label: 'Image' },
            { icon: 'avatar', label: 'Avatar' },
            { icon: 'badge', label: 'Badge' },
            { icon: 'crop_square', label: 'Box' },
            { icon: 'divider', label: 'Divider' },
        ]
    },
    {
        title: 'Layout',
        // Disposición y contenedores
        items: [
            { icon: 'view_column', label: 'Column' },
            { icon: 'view_stream', label: 'Row' },
            { icon: 'stack', label: 'Stack' },
            { icon: 'container', label: 'Container' },
            { icon: 'card', label: 'Card' },
            { icon: 'grid_view', label: 'GridView' },
        ]
    },
    {
        title: 'Form Controls',
        // Entradas y controles de usuario
        items: [
            { icon: 'text_fields', label: 'Input' }, // reuse icon, label distinct
            { icon: 'checkbox', label: 'Checkbox' },
            { icon: 'radio', label: 'Radio' },
            { icon: 'switch', label: 'Switch' },
            { icon: 'select', label: 'Dropdown' },
            { icon: 'slider', label: 'Slider' },
        ]
    },
    {
        title: 'Display',
        // Superficies interactivas y de acción
        items: [
            { icon: 'button', label: 'Button' },
            { icon: 'floating_action_button', label: 'FAB' },
            { icon: 'keyboard_arrow_down', label: 'Dropdown' }, // alternative
            { icon: 'star', label: 'Rating' },
            { icon: 'emoji_emotions', label: 'SnackBar' }, // approximate
        ]
    },
    {
        title: 'Data',
        // Listas, tablas y struktur de datos
        items: [
            { icon: 'list', label: 'ListView' },
            { icon: 'grid_view', label: 'GridView' }, // alternative grid
            { icon: 'format_table', label: 'DataTable' },
            { icon: 'pagination', label: 'Pagination' },
            { icon: 'tree_view', label: 'TreeView' },
        ]
    },
    {
        title: 'Navigation',
        // Superficies de navegación y overlay
        items: [
            { icon: 'app_bar', label: 'AppBar' },
            { icon: 'drawer', label: 'Drawer' },
            { icon: 'bottom_nav', label: 'BottomNav' },
            { icon: 'tab', label: 'Tabs' },
            { icon: 'sidebar', label: 'Sidebar' },
        ]
    },
    {
        title: 'Media',
        // Audio, video y elementos rich
        items: [
            { icon: 'audio', label: 'Audio' },
            { icon: 'video_library', label: 'Video' },
            { icon: 'image', label: 'Image' }, // duplicate ok, different family
            { icon: 'format_paint', label: 'CodeViewer' },
        ]
    },
];

const WidgetTile = (item) => Container({
    width: 64,
    height: 64,
    padding: 8,
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
    child: Column({
        gap: 4,
        alignItems: 'center',
        justifyContent: 'center',
        children: [
            Icon({ name: item.icon, size: 20, color: colors.textSecondary }),
            Text({ text: item.label, size: 12, color: colors.textSecondary, align: 'center' })
        ]
    })
});

export const WidgetCatalog = () => Container({
    padding: 16,
    child: Column({
        gap: 16,
        alignItems: 'stretch',
        children: FAMILIES.map(group => Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                Text({ text: group.title, size: 12, weight: 'bold', color: colors.textSecondary }),
                Row({
                    wrap: true,
                    gap: 8,
                    children: group.items.map(WidgetTile)
                })
            ]
        }))
    })
});
