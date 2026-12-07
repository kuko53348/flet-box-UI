// components/editors/ColorEditor.js
// One color prop -> a token field plus a palette button. The button opens
// the shared modal picker (HEX + RGB sliders + framework palettes) instead
// of painting a row of swatches under every field, which ate the panel.
import { Button, Column, Container, Input, Modal, Row, Slider, Text, colors, palettes, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';
import { t } from '../../database/i18n.js';

const parseColor = (value) => {
    const text = String(value || '').trim();
    if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const token = /^colors\.([A-Za-z0-9_]+)$/.exec(text);
    if (token) return parseColor(colors[token[1]]);
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
    if (hex) {
        const raw = hex[1];
        const pairs = raw.length <= 4
            ? raw.split('').map((channel) => channel + channel)
            : raw.match(/../g);
        return {
            r: parseInt(pairs[0], 16),
            g: parseInt(pairs[1], 16),
            b: parseInt(pairs[2], 16),
            a: pairs[3] === undefined ? 1 : parseInt(pairs[3], 16) / 255
        };
    }
    const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(text);
    if (rgba) return { r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]), a: rgba[4] === undefined ? 1 : Number(rgba[4]) };
    return null;
};

const toCssColor = ( /** @type {any} */state) => {
    const alpha = Math.round(Number(state.a || 0) * 100) / 100;
    return alpha < 1
        ? `rgba(${state.r}, ${state.g}, ${state.b}, ${alpha})`
        : `#${[state.r, state.g, state.b].map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`;
};

const PALETTE_VALUES = [...new Set([
    ...Object.values(palettes?.light || {}),
    ...Object.values(palettes?.dark || {})
].filter((value) => typeof value === 'string' && parseColor(value)))];

let colorModal = null;
let pendingPick = null;

export const openColorPicker = ( /** @type {any} */initialValue, /** @type {any} */onPick) => {
    pendingPick = onPick;
    const state = parseColor(initialValue) || parseColor(colors.primary) || { r: 24, g: 24, b: 27, a: 1 };
    /** @type {any} */
    const refs = {};
    const syncSliders = () => {
        try {
            refs.r?.update?. ({ value: state.r });
            refs.g?.update?. ({ value: state.g });
            refs.b?.update?. ({ value: state.b });
            refs.a?.update?. ({ value: Math.round(state.a * 100) });
        } catch {
            // Un slider sin update deja su posición anterior; el valor aplicado manda.
        }
    };
    const paint = () => {
        if (refs.preview) refs.preview.style.backgroundColor = toCssColor(state);
        refs.hex?.setValue?. (toCssColor(state));
    };
    const setChannel = ( /** @type {string} */key, /** @type {any} */value, /** @type {number} */scale = 1) => {
        const numeric = Number(value);
        if (!Number.isFinite(numeric)) return;
        if (key === 'a') state.a = Math.min(1, Math.max(0, numeric / scale));
        else state[key] = Math.round(Math.min(255, Math.max(0, numeric)));
        paint();
    };
    const channelRow = ( /** @type {string} */key, /** @type {string} */label, /** @type {number} */max) => Row({
        gap: 8,
        alignItems: 'center',
        width: '100%',
        children: [
            Text({ text: label, size: 14, weight: '600' }),
            Container({
                flexGrow: 1,
                minWidth: 0,
                child: Slider({
                    value: key === 'a' ? Math.round(state.a * 100) : state[key],
                    min: 0,
                    max,
                    width: '100%',
                    minHeight: 40,
                    onPress: ( /** @type {any} */next) => setChannel(key, next, key === 'a' ? 100 : 1),
                    onChangeEnd: ( /** @type {any} */next) => setChannel(key, next, key === 'a' ? 100 : 1),
                    ref: ( /** @type {any} */element) => { refs[key] = element; }
                })
            })
        ]
    });
    const content = Column({
        gap: 12,
        width: '100%',
        children: [
            Container({
                height: 64,
                width: '100%',
                borderRadius: 12,
                border: `1px solid ${colors.border}`,
                ref: ( /** @type {any} */element) => {
                    refs.preview = element;
                    if (element) element.style.backgroundColor = toCssColor(state);
                }
            }),
            Row({
                gap: 8,
                alignItems: 'center',
                width: '100%',
                children: [
                    Text({ text: '#', size: 16, weight: '700' }),
                    Container({
                        flexGrow: 1,
                        minWidth: 0,
                        child: Input({
                            value: toCssColor(state),
                            placeholder: '#rrggbb',
                            width: '100%',
                            height: 40,
                            boxSizing: 'border-box',
                            borderRadius: 8,
                            ref: ( /** @type {any} */element) => { refs.hex = element; },
                            onChange: ( /** @type {any} */next) => {
                                const parsed = parseColor(next);
                                if (parsed) {
                                    Object.assign(state, parsed);
                                    paint();
                                    syncSliders();
                                }
                            }
                        })
                    })
                ]
            }),
            channelRow('r', 'R', 255),
            channelRow('g', 'G', 255),
            channelRow('b', 'B', 255),
            Row({
                gap: 8,
                alignItems: 'center',
                width: '100%',
                children: [
                    Text({ text: t('colorPickerAlpha'), size: 14, weight: '600' }),
                    Container({
                        flexGrow: 1,
                        minWidth: 0,
                        child: Slider({
                            value: Math.round(state.a * 100),
                            min: 0,
                            max: 100,
                            width: '100%',
                            minHeight: 40,
                            onPress: ( /** @type {any} */next) => setChannel('a', next, 100),
                            onChangeEnd: ( /** @type {any} */next) => setChannel('a', next, 100),
                            ref: ( /** @type {any} */element) => { refs.a = element; }
                        })
                    })
                ]
            }),
            Row({
                gap: 8,
                wrap: 'wrap',
                width: '100%',
                children: PALETTE_VALUES.map((hex) => Container({
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    backgroundColor: hex,
                    border: `1px solid ${colors.border}`,
                    onPress: () => {
                        const parsed = parseColor(hex);
                        if (parsed) {
                            Object.assign(state, parsed);
                            paint();
                            syncSliders();
                        }
                    }
                }))
            }),
            Row({
                gap: 8,
                justifyContent: 'flex-end',
                children: [
                    Button({
                        text: t('colorPickerCancel'),
                        variant: 'text',
                        onPress: () => colorModal?.close()
                    }),
                    Button({
                        text: t('colorPickerApply'),
                        iconLeft: 'check',
                        onPress: () => {
                            const pick = pendingPick;
                            colorModal?.close();
                            pick?. (toCssColor(state));
                        }
                    })
                ]
            })
        ]
    });
    if (!colorModal) {
        colorModal = Modal({
            title: t('colorPickerTitle'),
            content,
            showCloseButton: true,
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 440,
            maxWidth: '92vw',
            maxHeight: '85vh',
            padding: 16,
            borderRadius: 16,
            onClose: () => { pendingPick = null; }
        });
    } else {
        colorModal.updateContent(content);
    }
    colorModal.open();
};

export const ColorEditor = ({ stateKey, label, value, onChange }) => {
    const initial = String(value ?? '');
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    let inputElement = null;

    const apply = (next, syncInput = false) => {
        setCurrent(next);
        if (syncInput) inputElement?.setValue(next);
        onChange(next);
    };

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({
                label,
                action: Container({
                    width: 20,
                    height: 20,
                    borderRadius: 999,
                    backgroundColor: current.valueOf() || colors.surface,
                    border: `1px solid ${colors.border}`,
                    'aria-hidden': 'true'
                })
            }),
            Row({
                gap: 8,
                alignItems: 'center',
                width: '100%',
                children: [
                    Container({
                        flexGrow: 1,
                        minWidth: 0,
                        child: Input({
                            id: `color-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
                            type: 'text',
                            variant: 'filled',
                            validation: 'none',
                            showValidationIcon: false,
                            showValidationMessage: false,
                            value: current,
                            onChange: (next) => apply(next),
                            onEnter: (next) => apply(next),
                            placeholder: 'colors.primary',
                            width: '100%',
                            height: 40,
                            boxSizing: 'border-box',
                            borderRadius: 8,
                            ref: (element) => { inputElement = element; }
                        })
                    }),
                    Button({
                        icon: 'palette',
                        variant: 'outlined',
                        width: 40,
                        height: 40,
                        padding: 0,
                        'aria-label': t('colorPickerOpen'),
                        onPress: () => openColorPicker(String(current.valueOf() || ''), (next) => apply(next, true))
                    })
                ]
            })
        ]
    });
};
