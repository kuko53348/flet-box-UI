// components/layouts/RightPanel.js
import { Container, Column, Input, colors } from 'flet-box';
import { WidgetCatalog } from './WidgetCatalog.js';

// Persistent right panel for wide screens, the mirror of Sidebar. Scaffold
// renders it through `rightNavBar`; it shows the same widget palette the right
// drawer shows on a phone, so the two never disagree.
export const RightPanel = () => Column({
    height: '100%',
    backgroundColor: colors.surface,
    borderLeft: `1px solid ${colors.border}`,
    children: [
        Container({
            padding: 16,
            borderBottom: `1px solid ${colors.border}`,
            child: Column({
                gap: 4,
                alignItems: 'stretch',
                children: [
                    Input({ placeholder: 'Search widgets', iconLeft: 'search', fullWidth: true, borderRadius: 8 })
                ]
            })
        }),
        Container({
            flex: 1,
            overflow: 'auto',
            child: WidgetCatalog()
        })
    ]
});
