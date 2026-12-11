// components/editors/LatLngEditor.js
// Maps.center as two numbers (latitud, longitud) instead of a raw
// "[lat, lng]" text. Preserves the caller's shape: array in, array out;
// object in, object out. Commits on blur, like the other document editors.
import { Column, Input, Row, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

export const LatLngEditor = ({ stateKey, label, value, onChange }) => {
    const asObject = value !== null && typeof value === 'object' && !Array.isArray(value);
    const initialLat = Array.isArray(value) ? value[0] : value?.lat;
    const initialLng = Array.isArray(value) ? value[1] : value?.lng;
    const [latText, setLatText] = useState(`${stateKey}.lat.${initialLat ?? ''}`, String(initialLat ?? ''));
    const [lngText, setLngText] = useState(`${stateKey}.lng.${initialLng ?? ''}`, String(initialLng ?? ''));

    const commit = () => {
        const lat = Number(latText.valueOf());
        const lng = Number(lngText.valueOf());
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        onChange(asObject ? { lat, lng } : [lat, lng]);
    };

    return Column({
        gap: 4,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label }),
            Row({
                gap: 8,
                width: '100%',
                alignItems: 'flex-start',
                children: [
                    Column({
                        flex: 1,
                        minWidth: 0,
                        gap: 4,
                        children: [
                            Text({ text: 'Latitud', size: 12, color: colors.textSecondary }),
                            Input({
                                id: `value-${String(`${stateKey}.lat`).replace(/[^A-Za-z0-9_-]/g, '-')}`,
                                variant: 'filled',
                                validation: 'none',
                                showValidationIcon: false,
                                showValidationMessage: false,
                                value: latText,
                                placeholder: '20',
                                onChange: (next) => setLatText(next),
                                onBlur: commit,
                                width: '100%',
                                height: 36,
                                boxSizing: 'border-box',
                                borderRadius: 8
                            })
                        ]
                    }),
                    Column({
                        flex: 1,
                        minWidth: 0,
                        gap: 4,
                        children: [
                            Text({ text: 'Longitud', size: 12, color: colors.textSecondary }),
                            Input({
                                id: `value-${String(`${stateKey}.lng`).replace(/[^A-Za-z0-9_-]/g, '-')}`,
                                variant: 'filled',
                                validation: 'none',
                                showValidationIcon: false,
                                showValidationMessage: false,
                                value: lngText,
                                placeholder: '0',
                                onChange: (next) => setLngText(next),
                                onBlur: commit,
                                width: '100%',
                                height: 36,
                                boxSizing: 'border-box',
                                borderRadius: 8
                            })
                        ]
                    })
                ]
            })
        ]
    });
};
