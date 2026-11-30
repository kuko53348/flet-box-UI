import { Column, Text, Input, colors, useState } from 'flet-box';

export const JsonEditor = ({ stateKey, label, value, onChange }) => {
  const initial = value === undefined ? '' : JSON.stringify(value);
  const [current, setCurrent] = useState(`${stateKey}.${initial}`, initial);
  let errorElement = null;

  return Column({
    gap: 4,
    width: '100%',
    maxWidth: '100%',
    alignItems: 'stretch',
    children: [
      Input({
        label,
        type: 'text',
        variant: 'filled',
        validation: 'none',
        showValidationIcon: false,
        showValidationMessage: false,
        value: current,
        onChange: (next) => {
          setCurrent(next);
          try {
            onChange(JSON.parse(next));
            if (errorElement) errorElement.style.display = 'none';
          } catch {
            if (errorElement) errorElement.style.display = 'block';
          }
        },
        placeholder: '[]',
        width: '100%',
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
