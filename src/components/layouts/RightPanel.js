// components/layouts/RightPanel.js
import { Container, Column, Row, Text, Icon, colors, goTo, getCurrentPath } from 'flet-box';

// Persistent right panel for wide screens, the mirror of Sidebar. Scaffold
// renders it through `rightNavBar` and re-runs it on every route change, so the
// active item can read the current route instead of being rebuilt by the app.
export const RightPanel = ({ items = [] } = {}) => {
    const defaultItems = [
        { icon: 'home', label: 'Start here', route: '/' },
        { icon: 'palette', label: 'Design system', route: '/home' },
        { icon: 'tune', label: 'Preferences', route: '/about' }
    ];
    const menuItems = items.length ? items : defaultItems;
    const currentRoute = getCurrentPath();
    // Like Sidebar, stay in flow: Scaffold puts this in the flex row below the
    // app bar and sizes it with rightNavBarWidth.
    return Column({
        height: '100%',
        backgroundColor: colors.surface,
        borderLeft: `1px solid ${colors.border}`,
        children: [
            Container({
                padding: 24,
                borderBottom: `1px solid ${colors.border}`,
                child: Column({
                    alignItems: 'center',
                    children: [
                        Icon({ name: 'rocket_launch', size: 40, color: colors.primary }),
                        Text({ text: 'FletBox', size: 18, weight: 'bold', color: colors.text, marginTop: 12 }),
                        Text({ text: 'Right panel', size: 12, color: colors.textSecondary })
                    ]
                })
            }),
            ...menuItems.map(item => Container({
                padding: '12px 16px',
                cursor: 'pointer',
                backgroundColor: currentRoute === item.route ? colors.primaryBg : 'transparent',
                borderRight: currentRoute === item.route ? `3px solid ${colors.primary}` : 'none',
                child: Row({
                    gap: 12,
                    alignItems: 'center',
                    children: [
                        Icon({ name: item.icon, size: 20, color: currentRoute === item.route ? colors.primary : colors.textSecondary }),
                        Text({ text: item.label, size: 14, weight: currentRoute === item.route ? 'bold' : 'normal', color: colors.text })
                    ]
                }),
                onclick: () => goTo(item.route)
            }))
        ]
    });
};
