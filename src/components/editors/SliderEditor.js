// components/editors/SliderEditor.js
// One bounded numeric prop -> a Slider with its current value written next to
// the label. FletBox's Slider owns the drag state, so a new value goes straight
// to the preview through onChange while the caption keeps its own state.
import { Column, Row, Slider, Text, colors, useState } from 'flet-box';

export const SliderEditor = ({ stateKey, label, min, max, step, value, onChange }) => {
    const initial = Number.isFinite(Number(value)) ? Number(value) : max;
    const [shown, setShown] = useState(`${stateKey}.${initial}`, String(initial));

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            Row({
                gap: 8,
                alignItems: 'center',
                justifyContent: 'space-between',
                children: [
                    Text({ text: label, size: 12, weight: 500, color: colors.textSecondary }),
                    Text({ text: shown, size: 12, weight: 600, color: colors.text })
                ]
            }),
            Slider({
                value: initial,
                min: min,
                max: max,
                step: step,
                width: '100%',
                height: 40,
                onPress: (next) => {
                    const rounded = Math.round(next * 100) / 100;
                    setShown(String(rounded));
                    onChange(rounded);
                }
            })
        ]
    });
};
