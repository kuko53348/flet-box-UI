import { Input } from 'flet-box';
import { SideDrawer } from './SideDrawer.js';
import { WidgetCatalog } from './WidgetCatalog.js';

let drawer = null;

const getDrawer = () => {
    if (!drawer) {
        drawer = SideDrawer({
            side: 'left',
            subtitle: Input({
                placeholder: 'Search widgets',
                iconLeft: 'search',
                fullWidth: true,
                borderRadius: 8
            }),
            footer: '60 widgets · arrastra al teléfono',
            child: WidgetCatalog({ onPick: () => drawer?.close() })
        });
    }
    return drawer;
};

export const openLeftDrawer = () => getDrawer().open();
