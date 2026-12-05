// components/editors/JsonEditor.js
// One JSON prop -> a field that only commits valid JSON, an inline error and a
// format action for the value that is already there.
import { Button, Column, Input, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

export const JsonEditor = ({ stateKey, label, value, onChange }) => {
    const initial = value === undefined ? '' : JSON.stringify(value);
    const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
    let inputElement = null;
    let errorElement = null;

    const showError = (visible) => {
        if (errorElement) errorElement.style.display = visible ? 'block' : 'none';
    };

    const commit = (next) => {
        try {
            onChange(JSON.parse(next));
            showError(false);
            return true;
        } catch {
            showError(true);
            return false;
        }
    };

    const format = () => {
        try {
            const pretty = JSON.stringify(JSON.parse(String(current.valueOf())), null, 2);
            setCurrent(pretty);
            inputElement?.setValue(pretty);
            commit(pretty);
        } catch {
            showError(true);
        }
    };

    return Column({
        gap: 4,
        width: '100%',
        maxWidth: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({
                label,
                action: Button({
                    icon: 'format_indent_increase',
                    variant: 'text',
                    width: 40,
                    minWidth: 40,
                    height: 40,
                    padding: 0,
                    color: colors.textSecondary,
                    'aria-label': `Formatear ${label}`,
                    onPress: format
                })
            }),
            Input({
                id: `json-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
                type: 'text',
                variant: 'filled',
                validation: 'none',
                showValidationIcon: false,
                showValidationMessage: false,
                value: current,
                onChange: (next) => {
                    setCurrent(next);
                    commit(next);
                },
                onEnter: commit,
                iconLeft: 'data_object',
                ref: (element) => { inputElement = element; },
                placeholder: '[]',
                width: '100%',
                height: 40,
                boxSizing: 'border-box',
                borderRadius: 8
            }),
            Text({
                text: 'JSON no válido',
                size: 12,
                color: colors.dangerStrong,
                visible: false,
                ref: (element) => { errorElement = element; }
            })
        ]
    });
};
