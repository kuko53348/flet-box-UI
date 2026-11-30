// components/editors/SliderEditor.js
// One bounded numeric prop -> a Slider with its value written next to the
// label, an exact-value field and the range captions. The slider owns the
// drag state; the field is for numbers a drag cannot hit exactly.
import { Column, Input, Row, Slider, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

export const SliderEditor = ({ stateKey, label, min, max, step, value, onChange }) => {
    const initial = Number.isFinite(Number(value)) ? Number(value) : max;
    const [shown, setShown] = useState(`${stateKey}.${initial}`, String(initial));
    const [exact, setExact] = useState(`${stateKey}.exact.${initial}`, String(initial));
    let inputElement = null;

    const commit = (next) => {
        const numeric = Number(next);
        if (!Number.isFinite(numeric)) return;
        const clamped = Math.min(Number(max), Math.max(Number(min), numeric));
        const rounded = Math.round(clamped * 100) / 100;
        setShown(String(rounded));
        setExact(String(rounded));
        inputElement?.setValue(String(rounded));
        onChange(rounded);
    };

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label, value: String(shown.valueOf()) }),
            Row({
                gap: 8,
                alignItems: 'center',
                width: '100%',
                children: [
                    Column({
                        flex: 1,
                        minWidth: 0,
                        alignItems: 'stretch',
                        children: [
                            Slider({
                                value: initial,
                                min: min,
                                max: max,
                                step: step,
                                width: '100%',
                                // En Slider, height es el grosor del riel, no la
                                // altura del control: 40 lo dibujaba como una
                                // barra gorda. El area tactil va en minHeight,
                                // que es la que el gate mide.
                                minHeight: 40,
                                onPress: (next) => {
                                    // Solo la etiqueta: aplicar en cada movimiento
                                    // repintaba el shell decenas de veces por arrastre.
                                    const rounded = Math.round(Number(next) * 100) / 100;
                                    setShown(String(rounded));
                                    setExact(String(rounded));
                                    inputElement?.setValue(String(rounded));
                                },
                                onChangeEnd: (next) => {
                                    const rounded = Math.round(Number(next) * 100) / 100;
                                    setShown(String(rounded));
                                    setExact(String(rounded));
                                    inputElement?.setValue(String(rounded));
                                    onChange(rounded);
                                }
                            })
                        ]
                    }),
                    Input({
                        type: 'text',
                        variant: 'filled',
                        validation: 'numbers',
                        showValidationIcon: false,
                        showValidationMessage: false,
                        value: exact,
                        onChange: (next) => {
                            setExact(next);
                            const numeric = Number(next);
                            if (Number.isFinite(numeric)) {
                                setShown(String(numeric));
                                onChange(numeric);
                            }
                        },
                        onEnter: commit,
                        ref: (element) => { inputElement = element; },
                        'aria-label': `${label} exact value`,
                        placeholder: 'Value',
                        width: 72,
                        minWidth: 0,
                        height: 40,
                        padding: 0,
                        boxSizing: 'border-box',
                        borderRadius: 8
                    })
                ]
            }),
            Row({
                gap: 8,
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                children: [
                    Text({ text: String(min), size: 12, color: colors.textSecondary }),
                    Text({ text: String(max), size: 12, color: colors.textSecondary })
                ]
            })
        ]
    });
};
