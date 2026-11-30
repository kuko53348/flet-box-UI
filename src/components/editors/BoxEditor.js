// components/editors/BoxEditor.js
// One box prop -> either four side fields or a single value applied to the
// four sides. The link toggle is the same idea a design tool uses: most of the
// time padding is uniform, and editing it four times is noise.
import { Button, Column, Input, Row, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

const DEFAULT_LABELS = ['Top', 'Right', 'Bottom', 'Left'];

export const BoxEditor = ({ stateKey, label, sides, labels, values, displayOrder = [0, 1, 2, 3], onChange }) => {
    const captions = labels || DEFAULT_LABELS;
    const order = displayOrder;
    const displayLabel = label.endsWith('Padding') ? 'padding' : label.endsWith('Margin') ? 'margin' : label;
    const allEqual = sides.every((_, index) => String(values[index] ?? '') === String(values[0] ?? ''));
    const [uniform, setUniform] = useState(`${stateKey}.uniform`, allEqual);
    const [linkValue, setLinkValue] = useState(`${stateKey}.link`, String(values[0] ?? ''));
    const inputElements = [];

    const parse = (next) => {
        const numeric = label !== 'border' && next.trim() !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(next.trim());
        return numeric ? Number(next) : next;
    };

    const applyAll = (next) => {
        setLinkValue(next);
        inputElements.forEach((element) => element?.setValue(next));
        onChange(Object.fromEntries(sides.map((side) => [side, parse(next)])));
    };

    const linkButton = Button({
        icon: uniform.valueOf() ? 'link' : 'link_off',
        variant: 'text',
        width: 40,
        minWidth: 40,
        height: 40,
        padding: 0,
        color: uniform.valueOf() ? colors.primary : colors.textSecondary,
        'aria-label': uniform.valueOf() ? 'Editar los cuatro lados por separado' : 'Editar los cuatro lados a la vez',
        'aria-pressed': uniform.valueOf() ? 'true' : 'false',
        onPress: () => {
            const next = !uniform.valueOf();
            setUniform(next);
            if (next) applyAll(String(values[0] ?? ''));
        }
    });

    if (uniform.valueOf()) {
        return Column({
            gap: 8,
            width: '100%',
            alignItems: 'stretch',
            children: [
                FieldHeader({ label: displayLabel, action: linkButton }),
                Input({
                    type: 'text',
                    variant: 'filled',
                    validation: 'none',
                    showValidationIcon: false,
                    showValidationMessage: false,
                    value: linkValue,
                    onChange: applyAll,
                    onEnter: applyAll,
                    placeholder: displayLabel,
                    'aria-label': `${displayLabel}, todos los lados`,
                    width: '100%',
                    height: 40,
                    padding: 0,
                    boxSizing: 'border-box',
                    borderRadius: 8
                }),
                Text({
                    text: 'Aplica a los cuatro lados',
                    size: 12,
                    color: colors.textSecondary
                })
            ]
        });
    }

    const fields = order.map((sideIndex) => {
        const side = sides[sideIndex];
        const initial = String(values[sideIndex] ?? '');
        const [sideValue, setSideValue] = useState(`${stateKey}.${side}.${initial}`, initial);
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
                    value: sideValue,
                    onChange: (next) => {
                        setSideValue(next);
                        onChange({ [side]: parse(next) });
                    },
                    onEnter: (next) => onChange({ [side]: parse(next) }),
                    placeholder: captions[sideIndex],
                    'aria-label': `${displayLabel} ${captions[sideIndex]}`,
                    ref: (element) => inputElements.push(element),
                    width: '100%',
                    minWidth: 0,
                    height: 40,
                    padding: 0,
                    boxSizing: 'border-box',
                    borderRadius: 8
                }),
                Text({
                    text: captions[sideIndex],
                    size: 12,
                    color: colors.textSecondary,
                    align: 'center'
                })
            ]
        });
    });

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label: displayLabel, action: linkButton }),
            Row({
                gap: 4,
                alignItems: 'flex-start',
                width: '100%',
                children: fields
            })
        ]
    });
};
