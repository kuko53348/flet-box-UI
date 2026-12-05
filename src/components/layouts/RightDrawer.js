// components/layouts/RightDrawer.js
import { Drawer, Container, Column, Row, Text, Input, Icon, colors, goTo } from 'flet-box';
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
                    Input({ placeholder: 'Search widgets', iconLeft: 'search', fullWidth: true, borderRadius: 8 }),
                    // El gestor de eventos vive en su propia pantalla: aquí solo
                    // el acceso, porque un panel de 320px no da para editar cadenas.
                    Container({
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 12px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        backgroundColor: colors.primaryBg,
                        onPress: () => goTo('/events'),
                        child: Row({
                            gap: 8,
                            alignItems: 'center',
                            children: [
                                Icon({ name: 'bolt', size: 18, color: colors.primary }),
                                Text({ text: 'Eventos y datos', size: 14, weight: 600, color: colors.primary })
                            ]
                        })
                    })
                ]
            })
        }),
        body: [WidgetCatalog()],
        footer: Container({
            padding: 12,
            borderTop: `1px solid ${colors.border}`,
            child: Text({ text: '54 widgets', size: 12, color: colors.textSecondary, align: 'center' })
        })
    });
    return drawer;
};
