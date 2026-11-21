// components/editors/BoxEditor.js
// One box prop -> four inputs in a row (top / right / bottom / left).
// Each input writes the individual side prop the engine routes through rem.
import { Column, Row, Text, Input, colors, useState } from 'flet-box';

const DEFAULT_LABELS = ['Top', 'Right', 'Bottom', 'Left'];

export const BoxEditor = ({ stateKey, label, sides, labels, values, onChange }) => {
    const captions = labels || DEFAULT_LABELS;
    const inputs = sides.map((side, index) => {
        const [value, setValue] = useState(`${stateKey}.${side}`, String(values[index] ?? 0));
        return Input({
            label: captions[index],
            type: 'text',
            variant: 'filled',
            validation: 'numbers',
            showValidationIcon: false,
            showValidationMessage: false,
            value: value,
            onChange: (next) => {
                setValue(next);
                onChange({ [sides[index]]: Number(next) || 0 });
            },
            minWidth: 56,
            width: 64,
            boxSizing: 'border-box',
            borderRadius: 8
        });
    });

    return Column({
        gap: 8,
        width: 328,
        maxWidth: '100%',
        alignItems: 'stretch',
        children: [
            Text({ text: label, size: 12, weight: 500, color: colors.textSecondary }),
            Row({ gap: 24, wrap: true, alignItems: 'flex-end', children: inputs })
        ]
    });
};
