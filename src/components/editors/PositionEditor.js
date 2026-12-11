// components/editors/PositionEditor.js
// Tarjeta "Position" del inspector: el tipo de posicionamiento, un modelo de
// caja para los offsets (top/right/bottom/left alrededor de inset) y z-index.
// Los offsets aceptan numeros (px) y strings CSS como '50%'.
import { Button, Column, Container, Dropdown, Input, Row, Text, colors, useState } from 'flet-box';
import { NumberEditor } from './NumberEditor.js';

const SIDES = ['top', 'right', 'bottom', 'left'];

const parseOffset = (next) => {
    const text = String(next ?? '');
    const numeric = text.trim() !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(text.trim());
    return numeric ? Number(text) : text;
};

const OffsetField = ({ stateKey, label, value, onCommit }) => {
    const initial = String(value ?? '');
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    return Input({
        // Id estable por lado: sin él, el repintado genera otro id y el foco
        // no vuelve a este offset tras la primera tecla.
        id: `offset-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
        type: 'text',
        variant: 'filled',
        validation: 'none',
        showValidationIcon: false,
        showValidationMessage: false,
        value: current,
        onChange: (next) => {
            setCurrent(next);
            onCommit(parseOffset(next));
        },
        onEnter: (next) => onCommit(parseOffset(next)),
        placeholder: label,
        'aria-label': `Offset ${label}`,
        width: 72,
        height: 40,
        padding: 0,
        boxSizing: 'border-box',
        borderRadius: 8
    });
};

// Devuelve las claves que consume la tarjeta. Sin posicionamiento no hay
// tarjeta y el inspector sigue con los campos sueltos.
export const positionSelection = (descriptors) => {
    const find = (name) => descriptors.find((descriptor) => descriptor.name === name);
    const pos = descriptors.find((descriptor) =>
        descriptor.name === 'pos' && Array.isArray(descriptor.options) && descriptor.options.length
    );
    if (!pos) return null;

    const inset = find('inset');
    const z = find('z');
    const sides = {};
    const logical = {};
    const keys = new Set([pos.name]);
    for (const side of SIDES) {
        const descriptor = find(side);
        if (descriptor) {
            sides[side] = descriptor;
            keys.add(descriptor.name);
        }
    }
    if (inset) keys.add(inset.name);
    if (z) keys.add(z.name);
    for (const side of ['start', 'end']) {
        const descriptor = find(side);
        if (descriptor) {
            logical[side] = descriptor;
            keys.add(descriptor.name);
        }
    }
    return { pos, inset, z, sides, logical, keys };
};

export const PositionEditor = ({ position, values, onChange }) => {
    const { pos, inset, z, sides, logical = {} } = position;
    const logicalSides = Object.entries(logical);

    // Un widget es un nodo del DOM: si se reutiliza la misma instancia en dos
    // huecos, el nodo se mueve al ultimo padre en vez de duplicarse y la cruz
    // de offsets se descuadra. Cada hueco pide su propio espaciador.
    const spacer = () => Container({ width: 72, height: 1 });

    const sideField = (side) => sides[side]
        ? OffsetField({
            stateKey: `position.${side}`,
            label: side.charAt(0).toUpperCase() + side.slice(1),
            value: values[sides[side].name],
            onCommit: (next) => onChange({ [sides[side].name]: next }, sides[side])
        })
        : spacer();

    return Column({
        gap: 12,
        width: '100%',
        alignItems: 'stretch',
        children: [
            Row({
                gap: 8,
                alignItems: 'flex-start',
                width: '100%',
                children: [
                    Column({
                        flex: 1,
                        minWidth: 0,
                        alignItems: 'stretch',
                        children: [
                            Dropdown({
                                label: 'Position',
                                options: pos.options.map(String),
                                value: String(values[pos.name] ?? pos.value ?? 'static'),
                                onPress: (next) => onChange({ [pos.name]: next }, pos),
                                width: '100%',
                                borderRadius: 8
                            })
                        ]
                    }),
                    ...(z
                        ? [Column({
                            flex: 1,
                            minWidth: 0,
                            alignItems: 'stretch',
                            children: [
                                NumberEditor({
                                    stateKey: `position.${z.name}`,
                                    label: 'z-index',
                                    value: values[z.name],
                                    onChange: (next) => onChange({ [z.name]: next }, z),
                                    step: 1
                                })
                            ]
                        })]
                        : [])
                ]
            }),
            Column({
                gap: 4,
                alignItems: 'center',
                width: '100%',
                children: [
                    Row({
                        gap: 4,
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '100%',
                        children: [spacer(), sideField('top'), spacer()]
                    }),
                    Row({
                        gap: 4,
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '100%',
                        children: [
                            sideField('left'),
                            inset
                                ? OffsetField({
                                    stateKey: `position.${inset.name}`,
                                    label: 'All',
                                    value: values[inset.name],
                                    onCommit: (next) => onChange({ [inset.name]: next }, inset)
                                })
                                : spacer(),
                            sideField('right')
                        ]
                    }),
                    Row({
                        gap: 4,
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '100%',
                        children: [spacer(), sideField('bottom'), spacer()]
                    }),
                    ...(logicalSides.length ? [Column({
                        gap: 8,
                        alignItems: 'stretch',
                        width: '100%',
                        children: [
                            Text({ text: 'Desplazamiento lógico', size: 12, weight: 600, color: colors.textSecondary }),
                            Row({
                                gap: 8,
                                alignItems: 'center',
                                children: logicalSides.map(([side, descriptor]) => Column({
                                    flex: 1,
                                    minWidth: 0,
                                    alignItems: 'stretch',
                                    children: [OffsetField({
                                        stateKey: `position.${side}`,
                                        label: side === 'start' ? 'Start' : 'End',
                                        value: values[descriptor.name],
                                        onCommit: (next) => onChange({ [descriptor.name]: next }, descriptor)
                                    })]
                                }))
                            })
                        ]
                    })] : []),
                    Text({
                        text: 'All escribe inset; los lados escriben top, right, bottom y left.',
                        size: 12,
                        color: colors.textSecondary,
                        align: 'left',
                        width: '100%'
                    })
                ]
            })
        ]
    });
};
