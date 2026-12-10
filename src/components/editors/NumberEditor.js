// components/editors/NumberEditor.js
// One numeric prop -> a stepper with its value visible, plus optional scale
// presets (fontSize). The stepper uses icons so it reads the same at any zoom.
import { Button, Column, Input, Row, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

export const NumberEditor = ({ stateKey, label, value, onChange, step = 1, scale = null }) => {
    const initial = String(value ?? 0);
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    let inputElement = null;
    const presetButtons = [];

    const apply = (next, syncInput = false) => {
        const text = String(next ?? '');
        setCurrent(text);
        if (syncInput) inputElement?.setValue(text);
        onChange(text.trim() === '' ? 0 : Number(text) || 0);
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

    const paintPresets = (selected) => {
        presetButtons.forEach(([button, size]) => {
            const active = String(size) === String(selected);
            button.style.backgroundColor = active ? colors.primaryBg : 'transparent';
            button.style.color = active ? colors.primary : colors.textSecondary;
            button.style.borderColor = active ? colors.primary : colors.border;
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    };

    const presets = Array.isArray(scale) && scale.length
        ? Row({
            gap: 4,
            wrap: 'wrap',
            width: '100%',
            children: scale.map((size) => Button({
                text: String(size),
                size: 'medium',
                variant: 'outlined',
                width: 40,
                minWidth: 40,
                height: 40,
                padding: 0,
                bgColor: String(current.valueOf()) === String(size) ? colors.primaryBg : 'transparent',
                color: String(current.valueOf()) === String(size) ? colors.primary : colors.textSecondary,
                borderColor: String(current.valueOf()) === String(size) ? colors.primary : colors.border,
                'aria-label': `${label}: ${size}`,
                'aria-pressed': String(current.valueOf()) === String(size) ? 'true' : 'false',
                onPress: () => {
                    apply(String(size), true);
                    paintPresets(size);
                },
                ref: (element) => presetButtons.push([element, size])
            }))
        })
        : null;

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label }),
            ...(presets ? [presets] : []),
            Row({
                gap: 4,
                alignItems: 'center',
                width: '100%',
                children: [
                    Button({
                        icon: 'remove',
                        size: 'medium',
                        variant: 'outlined',
                        width: 40,
                        minWidth: 40,
                        height: 40,
                        padding: 0,
                        color: colors.text,
                        borderColor: colors.border,
                        'aria-label': `Decrease ${label}`,
                        onPress: () => shift(-1)
                    }),
                    Input({
                        id: `num-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
                        type: 'text',
                        variant: 'filled',
                        validation: 'numbers',
                        showValidationIcon: false,
                        showValidationMessage: false,
                        placeholder: label,
                        value: current,
                        onChange: (next) => {
                            apply(next);
                            paintPresets(next);
                        },
                        onEnter: (next) => apply(next),
                        ref: (element) => { inputElement = element; },
                        width: 80,
                        minWidth: 0,
                        flex: 1,
                        height: 40,
                        boxSizing: 'border-box',
                        borderRadius: 8
                    }),
                    Button({
                        icon: 'add',
                        size: 'medium',
                        variant: 'outlined',
                        width: 40,
                        minWidth: 40,
                        height: 40,
                        padding: 0,
                        color: colors.text,
                        borderColor: colors.border,
                        'aria-label': `Increase ${label}`,
                        onPress: () => shift(1)
                    })
                ]
            })
        ]
    });
};
