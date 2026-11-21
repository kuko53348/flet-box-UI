// components/layouts/RightDrawer.js
import { Drawer, Container, Column, Text, colors } from 'flet-box';
import { WidgetCatalog } from './WidgetCatalog.js';

// The right drawer is the widget palette: a section header per family and a
// four-column grid of widget tiles, the FlutterFlow shape. It is an overlay on
// a phone; on a wide screen RightPanel shows the same catalog in flow.
export const RightDrawer = () => {
    const drawer = Drawer({
        width: 320,
        position: 'right',
        header: Container({
            padding: 16,
            backgroundColor: colors.surface,
            borderBottom: `1px solid ${colors.border}`,
            child: Column({
                gap: 4,
                alignItems: 'stretch',
                children: [
                    Text({ text: 'Widgets', size: 18, weight: 'bold', color: colors.text }),
                    Text({ text: 'Drag & drop, build', size: 12, color: colors.textSecondary })
                ]
            })
        }),
        body: [WidgetCatalog()],
        footer: Container({
            padding: 12,
            borderTop: `1px solid ${colors.border}`,
            child: Text({ text: '16 widgets', size: 12, color: colors.textSecondary, align: 'center' })
        })
    });
    return drawer;
};
