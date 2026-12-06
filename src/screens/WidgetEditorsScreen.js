// screens/WidgetEditorsScreen.js
// Kit de edición: elige un widget, mira su diseño y ajústalo con controles
// generados a partir de las props reales del framework.
import { Button, Container, Column, Row, Text, Dropdown, colors, goTo, useState } from 'flet-box';
import { t } from '../database/i18n.js';
import { WIDGET_PROPS } from '../database/widgetProps.js';
import { WidgetPlayground } from '../components/WidgetPlayground.js';

const NAMES = Object.keys(WIDGET_PROPS).sort();
const INITIAL = NAMES.includes('Container') ? 'Container' : NAMES[0];

export const WidgetEditorsScreen = () => {
    const [selected, setSelected] = useState('propertySystem.widget', INITIAL);
    const selectedName = String(selected.valueOf() || INITIAL);
    const area = Container({ flex: 1, width: '100%', child: WidgetPlayground(selectedName) });

    const selector = Dropdown({
        label: 'Widget',
        options: NAMES,
        value: selectedName,
        onPress: (name) => setSelected(name),
        width: '100%',
        borderRadius: 8
    });

    return Container({
        width: '100%',
        height: '100vh',
        overflow: 'auto',
        padding: 16,
        backgroundColor: colors.background,
        child: Column({
            gap: 16,
            alignItems: 'stretch',
            width: '100%',
            maxWidth: 1440,
            margin: '0 auto',
            children: [
                Row({
                    width: '100%',
                    gap: 16,
                    wrap: true,
                    alignItems: 'center',
                    children: [
                        Column({
                            flex: 1,
                            minWidth: 220,
                            gap: 4,
                            alignItems: 'stretch',
                            children: [
                                Text({ text: t('weTitle'), size: 24, weight: 700, color: colors.text }),
                                Text({
                                    text: `${NAMES.length} widgets · props agrupadas y vista previa en vivo`,
                                    size: 14,
                                    color: colors.textSecondary
                                })
                            ]
                        }),
                        Container({ width: 260, maxWidth: '100%', child: selector }),
                        Button({
                            text: t('weBackCanvas'),
                            iconLeft: 'arrow_back',
                            variant: 'outlined',
                            color: colors.text,
                            onPress: () => goTo('/home')
                        })
                    ]
                }),
                area
            ]
        })
    });
};

export default WidgetEditorsScreen;
