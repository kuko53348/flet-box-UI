// components/layouts/SidePanel.js
import { Container, Column, Row, Text, colors } from 'flet-box';

// Persistent side panel for wide screens. Scaffold renders it through
// `leftNavBar` or `rightNavBar` and sizes it with the matching width prop, so
// the left panel can hold the widget catalog and the right one the editor.
/**
 * @param {{ side?: string, title?: string, subtitle?: string | HTMLElement, actions?: HTMLElement | null, footer?: string, child?: HTMLElement | null }} [props]
 */
export const SidePanel = ({ side = 'left', title = '', subtitle = '', actions = null, footer = '', child = null } = {}) => {
    const isRight = side === 'right';
    return Column({
        height: '100%',
        backgroundColor: colors.surface,
        borderLeft: isRight ? `1px solid ${colors.border}` : 'none',
        borderRight: isRight ? 'none' : `1px solid ${colors.border}`,
        children: [
            Container({
                padding: 16,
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
            Container({
                flex: 1,
                overflow: 'auto',
                child: child
            }),
            footer ? Container({
                padding : 12,
                borderTop: `1px solid ${colors.border}`,
                child: Text({ text: footer, size: 12, color: colors.textSecondary, align: 'center' })
            }): null
        ].filter(Boolean)
    });
};
