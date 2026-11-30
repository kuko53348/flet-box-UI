import { Button, Column, Input, Row, Text, colors, useState } from 'flet-box';

export const NumberEditor = ({ stateKey, label, value, onChange, step = 1, scale = null }) => {
    const initial = String(value ?? 0);
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    let inputElement = null;
    const apply = (next, syncInput = false) => {
        setCurrent(next);
        if (syncInput) inputElement?.setValue(next);
        onChange(next.trim() === '' ? 0 : Number(next) || 0);
    };
    const shift = (direction) => {
        const numeric = Number(current.valueOf());
        const base = Number.isFinite(numeric) ? numeric : 0;
        if (Array.isArray(scale) && scale.length) {
            const next = direction > 0
                ? scale.find(size => size > base)
                : [...scale].reverse().find(size => size < base);
            if (next !== undefined) apply(String(next), true);
            return;
        }
        apply(String(base + direction * step), true);
    };

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            Text({ text: label, size: 12, weight: 500, color: colors.textSecondary }),
            Row({ gap: 4, alignItems: 'center', width: '100%', children: [
                Button({
                    text: '−',
                    size: 'medium',
                    variant: 'outlined',
                    width: 40,
                    minWidth: 40,
                    height: 40,
                    padding: 4,
                    'aria-label': `Decrease ${label}`,
                    onPress: () => shift(-1)
                }),
                Input({
                    type: 'text',
                    variant: 'filled',
                    validation: 'numbers',
                    showValidationIcon: false,
                    showValidationMessage: false,
                    placeholder: label,
                    value: current,
                    onChange: (next) => apply(next),
                    ref: (element) => { inputElement = element; },
                    width: 80,
                    minWidth: 0,
                    flex: 1,
                    boxSizing: 'border-box',
                    borderRadius: 8
                }),
                Button({
                    text: '+',
                    size: 'medium',
                    variant: 'outlined',
                    width: 40,
                    minWidth: 40,
                    height: 40,
                    padding: 4,
                    'aria-label': `Increase ${label}`,
                    onPress: () => shift(step)
                })
            ] })
        ]
    });
};
