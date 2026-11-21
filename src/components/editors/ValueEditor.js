// components/editors/ValueEditor.js
// One scalar prop -> a labelled Input. Numbers go back as numbers so the
// engine's rem contract applies; text and color props go back as strings.
import { Input, useState } from 'flet-box';

export const ValueEditor = ({ stateKey, label, kind, value, placeholder, onChange }) => {
    const [current, setCurrent] = useState(stateKey, String(value ?? ''));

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
            onChange(kind === 'number' ? (Number(next) || 0) : next);
        },
        placeholder: placeholder,
        width: 120,
        alignSelf: 'center',
        boxSizing: 'border-box',
        borderRadius: 8
    });
};
