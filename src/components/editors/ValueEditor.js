// components/editors/ValueEditor.js
// One scalar prop -> a labelled Input. Numbers go back as numbers so the
// engine's rem contract applies; text and color props go back as strings.
import { Column, Input, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

export const ValueEditor = ({ stateKey, label, kind, value, placeholder, inputType = 'text', hint = '', onChange }) => {
    const initial = String(value ?? '');
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    const commit = (next) => {
        // Enter llega con el currentValue del Input, que puede ser numérico
        // si la prop lo era (p. ej. value=123): sin coerción, .trim() rompe.
        const text = String(next ?? '');
        setCurrent(text);
        const numeric = text.trim() !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(text.trim());
        onChange(kind === 'number'
            ? (Number(text) || 0)
            : kind === 'scalar' && numeric ? Number(text) : text);
    };

    return Column({
        gap: 4,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label, value: String(current.valueOf()) }),
            Input({
                id: `value-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
                type: /** @type {any} */ (inputType),
                variant: 'filled',
                validation: kind === 'number' ? 'numbers' : 'none',
                showValidationIcon: false,
                showValidationMessage: false,
                value: current,
                onChange: commit,
                onEnter: commit,
                placeholder: placeholder,
                width: '100%',
                alignSelf: 'stretch',
                boxSizing: 'border-box',
                height: 40,
                borderRadius: 8,
                borderColor: colors.border
            }),
            hint ? Text({ text: hint, size: 12, color: colors.textSecondary }) : null
        ].filter(Boolean)
    });
};
