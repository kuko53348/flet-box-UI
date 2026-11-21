// screens/WidgetEditorsScreen.js
// Kit de edición: elige un widget, mira su diseño y ajústalo con controles
// generados a partir de las props reales del framework.
import { Container, Column, Text, Dropdown, colors } from 'flet-box';
import { WIDGET_PROPS } from '../database/widgetProps.js';
import { WidgetPlayground } from '../components/WidgetPlayground.js';

const NAMES = Object.keys(WIDGET_PROPS).sort();
const INITIAL = NAMES.includes('Container') ? 'Container' : NAMES[0];

export const WidgetEditorsScreen = () => {
    const area = Container({ child: WidgetPlayground(INITIAL) });

    const selector = Dropdown({
        label: 'Widget',
        options: NAMES,
        value: INITIAL,
        onChange: (name) => area.update({ child: WidgetPlayground(name) }),
        fullWidth: true,
        height: 40,
        borderRadius: 8
    });

    return Container({
        maxWidth: 480,
        padding: 16,
        child: Column({
            gap: 24,
            alignItems: 'stretch',
            children: [
                Column({
                    gap: 4,
                    alignItems: 'stretch',
                    children: [
                        Text({ text: 'Widget editors', size: 24, weight: 700, color: colors.text }),
                        Text({ text: 'Edita las props reales y mira el resultado en vivo', size: 14, color: colors.textSecondary })
                    ]
                }),
                selector,
                area
            ]
        })
    });
};

export default WidgetEditorsScreen;
