// components/editors/ColorEditor.js
// One color prop -> a token field plus the palette swatches. The field accepts
// a token or any CSS color; the swatches are the shortcuts.
import { Button, Column, Container, Input, Row, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

const SWATCHES = [
    ['Primary', colors.primary],
    ['Secondary', colors.secondary],
    ['Success', colors.success],
    ['Warning', colors.warning],
    ['Danger', colors.danger],
    ['Info', colors.info],
    ['Text', colors.text],
    ['Text secondary', colors.textSecondary],
    ['Surface', colors.surface],
    ['Background', colors.background],
    ['Card', colors.card],
    ['Primary soft', colors.primaryBg],
    ['On primary', colors.onPrimary],
    ['Border', colors.border],
    ['Transparent', 'transparent']
];

export const ColorEditor = ({ stateKey, label, value, onChange }) => {
    const initial = String(value ?? '');
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    let inputElement = null;
    const buttons = [];

    const paint = (selected) => {
        buttons.forEach(([button, color]) => {
            const active = String(color) === String(selected);
            button.style.borderColor = active ? colors.primary : colors.border;
            button.style.borderWidth = active ? '2px' : '1px';
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    };

    const apply = (next, syncInput = false) => {
        setCurrent(next);
        if (syncInput) inputElement?.setValue(next);
        paint(next);
        onChange(next);
    };

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({
                label,
                action: Container({
                    width: 20,
                    height: 20,
                    borderRadius: 999,
                    backgroundColor: current.valueOf() || colors.surface,
                    border: `1px solid ${colors.border}`,
                    'aria-hidden': 'true'
                })
            }),
            Input({
                id: `color-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
                type: 'text',
                variant: 'filled',
                validation: 'none',
                showValidationIcon: false,
                showValidationMessage: false,
                value: current,
                onChange: (next) => apply(next),
                onEnter: (next) => apply(next),
                iconLeft: 'palette',
                ref: (element) => { inputElement = element; },
                placeholder: 'colors.primary',
                width: '100%',
                height: 40,
                boxSizing: 'border-box',
                borderRadius: 8
            }),
            Row({
                gap: 4,
                wrap: 'wrap',
                alignItems: 'center',
                width: '100%',
                children: SWATCHES.map(([name, color]) => Button({
                    text: color === 'transparent' ? undefined : '',
                    icon: color === 'transparent' ? 'format_color_reset' : undefined,
                    variant: color === 'transparent' ? 'outlined' : 'filled',
                    size: 'medium',
                    width: 40,
                    minWidth: 40,
                    height: 40,
                    padding: 0,
                    bgColor: color,
                    color: color === 'transparent' ? colors.textSecondary : undefined,
                    borderColor: String(current.valueOf()) === String(color) ? colors.primary : colors.border,
                    borderWidth: String(current.valueOf()) === String(color) ? 2 : 1,
                    'aria-label': `${label}: ${name}`,
                    'aria-pressed': String(current.valueOf()) === String(color) ? 'true' : 'false',
                    onPress: () => apply(String(color), true),
                    ref: (element) => buttons.push([element, color])
                }))
            })
        ]
    });
};
