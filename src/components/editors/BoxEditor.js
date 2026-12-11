// components/editors/BoxEditor.js
// One box prop -> three editing modes, cycled by the link button: one
// linked value, two pair values (opposite sides), or four side fields.
// The original editor always showed the four inputs; the linked mode
// arrived later because uniform padding edited four times is noise.
import { Button, Column, Input, Row, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

const DEFAULT_LABELS = ['Top', 'Right', 'Bottom', 'Left'];

export const BoxEditor = ({ stateKey, label, sides, labels, values, displayOrder = [0, 1, 2, 3], onChange, startUnlinked = false }) => {
    const captions = labels || DEFAULT_LABELS;
    const order = displayOrder;
    const displayLabel = label.endsWith('Padding') ? 'padding' : label.endsWith('Margin') ? 'margin' : label;
    const allEqual = sides.every((_, index) => String(values[index] ?? '') === String(values[0] ?? ''));
    const [boxMode, setBoxMode] = useState(`${stateKey}.mode`, startUnlinked ? 'sides' : allEqual ? 'uniform' : 'sides');
    const mode = boxMode.valueOf();
    const [pairValues, setPairValues] = useState(`${stateKey}.pairs`, [String(values[0] ?? ''), String(values[1] ?? '')]);
    const [linkValue, setLinkValue] = useState(`${stateKey}.link`, String(values[0] ?? ''));
    const inputElements = [];

    const parse = (next) => {
        const text = String(next ?? '');
        const numeric = label !== 'border' && text.trim() !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(text.trim());
        return numeric ? Number(text) : text;
    };

    const applyAll = (next) => {
        setLinkValue(next);
        inputElements.forEach((element) => element?.setValue(next));
        onChange(Object.fromEntries(sides.map((side) => [side, parse(next)])));
    };

    const cycleBoxMode = () => {
        const next = mode === 'uniform' ? 'pairs' : mode === 'pairs' ? 'sides' : 'uniform';
        setBoxMode(next);
        if (next === 'pairs') setPairValues([String(values[0] ?? ''), String(values[1] ?? '')]);
        if (next === 'uniform') applyAll(String(values[0] ?? ''));
    };

    const linkButton = Button({
        icon: mode === 'uniform' ? 'link' : mode === 'pairs' ? 'view_agenda' : 'link_off',
        variant: 'text',
        width: 40,
        minWidth: 40,
        height: 40,
        padding: 0,
        color: mode === 'uniform' ? colors.primary : colors.textSecondary,
        'aria-label': mode === 'uniform' ? 'Editar por pares (vertical y horizontal)' : mode === 'pairs' ? 'Editar los cuatro lados por separado' : 'Editar los cuatro lados a la vez',
        'aria-pressed': mode === 'uniform' ? 'true' : 'false',
        onPress: cycleBoxMode
    });

    if (mode === 'uniform') {
        return Column({
            gap: 8,
            width: '100%',
            alignItems: 'stretch',
            children: [
                FieldHeader({ label: displayLabel, action: linkButton }),
                Input({
                    // Id estable: sin él el framework genera uno nuevo en cada
                    // repintado y la restauración de foco no encuentra el campo.
                    id: `box-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}-uniform`,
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

    if (mode === 'pairs') {
        const pairFields = [0, 1].map((pairIndex) => {
            const pairSides = pairIndex === 0 ? [sides[0], sides[2]] : [sides[1], sides[3]];
            const pairCaption = pairIndex === 0 ? `${captions[0]} · ${captions[2]}` : `${captions[1]} · ${captions[3]}`;
            const pairInitial = String(( /** @type {any[]} */ (pairValues.valueOf()))?.[pairIndex] ?? values[pairIndex] ?? '');
            const [pairValue, setPairValue] = useState(`${stateKey}.pair${pairIndex}.${pairInitial}`, pairInitial);
            const emitPair = ( /** @type {any} */next) => {
                setPairValue(next);
                const current = [...(( /** @type {any[]} */ (pairValues.valueOf())) || [])];
                current[pairIndex] = next;
                setPairValues(current);
                onChange(Object.fromEntries(pairSides.map((side) => [side, parse(next)])));
            };
            return Column({
                flex: 1,
                minWidth: 0,
                gap: 4,
                alignItems: 'stretch',
                children: [
                    Input({
                        id: `box-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}-pair${pairIndex}`,
                        type: 'text',
                        variant: 'filled',
                        validation: 'none',
                        showValidationIcon: false,
                        showValidationMessage: false,
                        value: pairValue,
                        onChange: emitPair,
                        onEnter: emitPair,
                        placeholder: pairCaption,
                        'aria-label': `${displayLabel} ${pairCaption}`,
                        width: '100%',
                        minWidth: 0,
                        height: 40,
                        padding: 0,
                        boxSizing: 'border-box',
                        borderRadius: 8
                    }),
                    Text({
                        text: pairCaption,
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
                    children: pairFields
                }),
                Text({
                    text: 'Aplica a los lados opuestos',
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
                    id: `box-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}-${side}`,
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
