// components/layouts/WidgetCatalog.js
import { Container, Column, Row, Text, Icon, colors } from 'flet-box';

// A FlutterFlow-style widget palette: one section header per widget family and
// a four-column grid of bordered tiles. Tiles are 64px (a scale step) and the
// gap is 8, so four of them plus three gaps are 280px — they fit a 320px panel
// with its 16px gutters and wrap in rows of four.
const GROUPS = [
    {
        title: 'Basic',
        items: [
            { icon: 'crop_square', label: 'Box' },
            { icon: 'text_fields', label: 'Text' },
            { icon: 'image', label: 'Image' },
            { icon: 'smart_button', label: 'Button' }
        ]
    },
    {
        title: 'Layout',
        items: [
            { icon: 'view_column', label: 'Column' },
            { icon: 'view_stream', label: 'Row' },
            { icon: 'layers', label: 'Stack' },
            { icon: 'open_in_full', label: 'Expand' }
        ]
    },
    {
        title: 'Navigation',
        items: [
            { icon: 'web_asset', label: 'App Bar' },
            { icon: 'view_agenda', label: 'Bottom' },
            { icon: 'menu_open', label: 'Drawer' },
            { icon: 'view_sidebar', label: 'Rail' }
        ]
    },
    {
        title: 'Advanced',
        items: [
            { icon: 'view_list', label: 'List' },
            { icon: 'grid_view', label: 'Grid' },
            { icon: 'auto_stories', label: 'Page' },
            { icon: 'insert_chart', label: 'Chart' }
        ]
    }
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
        children: GROUPS.map(group => Column({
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
