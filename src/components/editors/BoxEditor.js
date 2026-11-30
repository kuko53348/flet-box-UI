import { Column, Row, Text, Input, colors, useState } from 'flet-box';

const DEFAULT_LABELS = ['Top', 'Right', 'Bottom', 'Left'];

export const BoxEditor = ({ stateKey, label, sides, labels, values, displayOrder = [0, 1, 2, 3], onChange }) => {
    const captions = labels || DEFAULT_LABELS;
    const order = displayOrder;
    const shortLabels = order[0] === 0 ? captions : ['T', 'R', 'B', 'L'];
    const displayLabel = label.endsWith('Padding') ? 'padding' : label.endsWith('Margin') ? 'margin' : label;
    const labelWidth = displayLabel.length > 8 ? 80 : 64;
    const fields = order.map(sideIndex => {
        const side = sides[sideIndex];
        const initial = String(values[sideIndex] ?? '');
        const [value, setValue] = useState(`${stateKey}.${side}.${initial}`, initial);
        return Column({
            flex: 1,
            minWidth: 0,
            gap: 4,
            alignItems: 'stretch',
            children: [
                Input({
                    type: 'text',
                    variant: 'filled',
                    validation: 'none',
                    showValidationIcon: false,
                    showValidationMessage: false,
                    value,
                    onChange: (next) => {
                        setValue(next);
                        const numeric = label !== 'border' && next.trim() !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(next.trim());
                        onChange({ [side]: numeric ? Number(next) : next });
                    },
                    placeholder: shortLabels[sideIndex],
                    'aria-label': `${displayLabel} ${captions[sideIndex]}`,
                    width: '100%',
                    minWidth: 0,
                    height: 40,
                    padding: 0,
                    boxSizing: 'border-box',
                    borderRadius: 8
                }),
                Text({
                    text: shortLabels[sideIndex],
                    size: 12,
                    color: colors.textSecondary,
                    align: 'center'
                })
            ]
        });
    });

    return Row({
        gap: 4,
        alignItems: 'center',
        width: '100%',
        children: [
            Text({ text: displayLabel, size: 12, weight: 500, color: colors.textSecondary, width: labelWidth, flexShrink: 0 }),
            ...fields
        ]
    });
};
