// components/layouts/SideDrawer.js
import { Drawer, Container, Column, Row, Text, colors } from 'flet-box';

// Overlay drawer used on a phone: the widget catalog slides in from the left,
// the editor from the right. Same header/footer shape as SidePanel so the two
// surfaces never disagree.
/**
 * @param {{ side?: string, title?: string, subtitle?: string | HTMLElement, actions?: HTMLElement | null, footer?: string, child?: HTMLElement | null, width?: number }} [props]
 */
export const SideDrawer = ({ side = 'left', title = '', subtitle = '', actions = null, footer = '', child = null, width = 320 } = {}) => {
    return Drawer({
        width,
        position: side === 'right' ? 'right' : 'left',
        header: Container({
            padding: 16,
            backgroundColor: colors.surface,
            borderBottom: `1px solid ${colors.border}`,
            child: Row({
                gap: 12,
                alignItems: 'center',
                justifyContent: 'space-between',
                children: [
                    Column({
                        flex: 1,
                        gap: 4,
                        alignItems: 'stretch',
                        children: [
                            title
                                ? typeof title === 'string'
                                    ? Text({ text : title, size : 18, weight: 'bold', color: colors.text })
                                    : title
                                : null,
                            subtitle
                                ? typeof subtitle === 'string'
                                    ? Text({ text : subtitle, size : 12, color: colors.textSecondary })
                                    : subtitle
                                : null
                        ].filter(Boolean)
                    }),
                    actions
                ].filter(Boolean)
            })
        }),
        body: child ? [Container({
            width : '100%',
            boxSizing: 'border-box',
            padding: side === 'right' ? 8 : 0,
            child
        })]: [],
        footer: footer ? Container({
            padding : 12,
            borderTop: `1px solid ${colors.border}`,
            child: Text({ text: footer, size: 12, color: colors.textSecondary, align: 'center' })
        }): undefined
    });
};
