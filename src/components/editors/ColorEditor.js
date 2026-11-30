import { Button, Column, Input, Row, Text, colors, useState } from 'flet-box';

const SWATCHES = [
  ['Primary', colors.primary],
  ['Secondary', colors.secondary],
  ['Success', colors.success],
  ['Warning', colors.warning],
  ['Danger', colors.danger],
  ['Info', colors.info],
  ['Text', colors.text],
  ['Surface', colors.surface],
  ['Border', colors.border]
];

export const ColorEditor = ({ stateKey, label, value, onChange }) => {
    const initial = String(value ?? '');
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    let inputElement = null;
    const buttons = [];
    const apply = (next, syncInput = false) => {
        setCurrent(next);
        if (syncInput) inputElement?.setValue(next);
        onChange(next);
    };

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            Text({ text: label, size: 12, weight: 500, color: colors.textSecondary }),
            Input({
                type: 'text',
                variant: 'filled',
                validation: 'none',
                showValidationIcon: false,
                showValidationMessage: false,
                value: current,
                onChange: (next) => apply(next),
                ref: (element) => { inputElement = element; },
                placeholder: 'colors.primary',
                width: '100%',
                boxSizing: 'border-box',
                borderRadius: 8
            }),
            Row({ gap: 4, wrap: true, alignItems: 'center', children: SWATCHES.map(([name, color]) => Button({
                text: '',
                size: 'medium',
                width: 40,
                minWidth: 40,
                height: 40,
                padding: 0,
                bgColor: color,
                borderColor: String(value) === color ? colors.text : colors.border,
                'aria-label': `${label}: ${name}`,
                onPress: () => {
                    apply(color, true);
                    buttons.forEach(([swatch, selected]) => {
                        swatch.style.borderColor = selected ? colors.text : colors.border;
                        swatch.style.borderWidth = selected ? '2px' : '1px';
                    });
                },
                ref: (element) => buttons.push([element, String(value) === color])
            })) })
        ]
    });
};
