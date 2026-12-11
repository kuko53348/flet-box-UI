// components/editors/MultilineEditor.js
// One long-text prop (code, markdown) -> a real textarea instead of the
// single-line 40px field every other scalar gets. Commits on blur, like a
// document editor: typing never rebuilds the canvas mid-word.
import { Column, Container, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';
import { rememberInspector, restoreInspector } from '../layouts/inspectorScroll.js';

export const MultilineEditor = ({ stateKey, label, value, placeholder = '', onChange }) => {
    const initial = value == null ? '' : String(value);
    const [current, setCurrent] = useState(`${stateKey}.multi.${initial}`, initial);
    let area = null;

    const commit = () => onChange(area ? area.value : String(current.valueOf()));

    if (typeof document !== 'undefined') {
        area = document.createElement('textarea');
        // Id estable + etiqueta: sin ellos la restauración de foco no puede
        // encontrar este campo tras un repintado (placeholder vacío y clave
        // ambigua) y solo se tecleaba un carácter antes de perder el foco.
        area.id = `multi-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`;
        area.setAttribute('aria-label', label);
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
        // setCurrent repinta el shell (la cabecera lee el estado): hay que
        // guardar foco/scroll antes y devolverlos, como hace updateProps.
        area.addEventListener('input', () => {
            rememberInspector();
            setCurrent(area.value);
            restoreInspector();
        });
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
