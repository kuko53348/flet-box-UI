import { Container, Icon, Input, Row, Text, colors } from 'flet-box';
import { SideDrawer } from './SideDrawer.js';
import { WidgetCatalog } from './WidgetCatalog.js';

let drawer = null;

const getDrawer = () => {
    if (!drawer) {
        let query = '';
        const catalogHost = Container({ width: '100%', height: '100%', overflow: 'auto' });
        const renderCatalog = () => catalogHost.replaceChildren(WidgetCatalog({ query, onPick: () => drawer?.close() }));
        renderCatalog();
        drawer = SideDrawer({
            side: 'left',
            title: Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Icon({ name: 'widgets', size: 20, color: colors.primary }),
                    Text({ text: 'flet-box-UI-studio', size: 18, weight: 'bold', color: colors.text })
                ]
            }),
            subtitle: Input({
                placeholder: 'Search widgets',
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8,
                onChange: (value) => { query = String(value || ''); renderCatalog(); }
            }),
            footer: '60 widgets · arrastra al teléfono',
            child: catalogHost
        });
    }
    return drawer;
};

export const openLeftDrawer = () => getDrawer().open();
