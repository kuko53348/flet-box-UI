// components/editors/MultilineEditor.js
// One long-text prop (code, markdown) -> a real textarea instead of the
// single-line 40px field every other scalar gets. Commits on blur, like a
// document editor: typing never rebuilds the canvas mid-word.
import { Column, Container, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

export const MultilineEditor = ({ stateKey, label, value, placeholder = '', onChange }) => {
    const initial = value == null ? '' : String(value);
    const [current, setCurrent] = useState(`${stateKey}.multi.${initial}`, initial);
    let area = null;

    const commit = () => onChange(area ? area.value : String(current.valueOf()));

    if (typeof document !== 'undefined') {
        area = document.createElement('textarea');
        area.value = String(current.valueOf());
        area.placeholder = placeholder;
        area.spellcheck = false;
        area.style.width = '100%';
        area.style.minHeight = '120px';
        area.style.maxWidth = '100%';
        area.style.padding = '8px';
        area.style.boxSizing = 'border-box';
        area.style.border = `1px solid ${colors.border}`;
        area.style.borderRadius = '8px';
        area.style.backgroundColor = colors.surface;
        area.style.color = colors.text;
        area.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
        area.style.fontSize = '12px';
        area.addEventListener('input', () => setCurrent(area.value));
        area.addEventListener('blur', commit);
    }

    return Column({
        gap: 4,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label, value: `${String(current.valueOf()).length}` }),
            Container({
                width: '100%',
                child: area
            }),
            Text({
                text: 'Se aplica al salir del campo.',
                size: 12,
                color: colors.textSecondary
            })
        ]
    });
};
