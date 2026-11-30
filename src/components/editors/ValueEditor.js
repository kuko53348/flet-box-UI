// components/editors/ValueEditor.js
// One scalar prop -> a labelled Input. Numbers go back as numbers so the
// engine's rem contract applies; text and color props go back as strings.
import { Input, useState } from 'flet-box';

export const ValueEditor = ({ stateKey, label, kind, value, placeholder, onChange }) => {
    const initial = String(value ?? '');
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);

    return Input({
        label: label,
        type: 'text',
        variant: 'filled',
        validation: kind === 'number' ? 'numbers' : 'none',
        showValidationIcon: false,
        showValidationMessage: false,
        value: current,
        onChange: (next) => {
            setCurrent(next);
            const numeric = next.trim() !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(next.trim());
            onChange(kind === 'number'
                ? (Number(next) || 0)
                : kind === 'scalar' && numeric ? Number(next) : next);
        },
        placeholder: placeholder,
        width: '100%',
        alignSelf: 'stretch',
        boxSizing: 'border-box',
        borderRadius: 8
    });
};
