// components/PropControl.js
// Picks the right editor for a prop descriptor:
//   box     -> BoxEditor     (four inputs in a row: top / right / bottom / left)
//   boolean -> BoolEditor   (Switch)
//   enum    -> SelectEditor (Dropdown)
//   scalar  -> ValueEditor  (Input, numeric or text)
import { BoxEditor, BoolEditor, SelectEditor, SliderEditor, ValueEditor } from './editors/index.js';

export const PropControl = ({ widgetName, prop, value, onEdit, stateKey = null }) => {
    const controlKey = stateKey || `kit.${widgetName}.${prop.name}`;

    const control = prop.kind === 'box'
        ? BoxEditor({
            stateKey : controlKey,
            label: prop.name,
            sides: prop.sides,
            labels: prop.labels,
            values: value,
            onChange: onEdit
        })
        : prop.kind === 'slider'
            ? SliderEditor({
                stateKey : controlKey,
                label: prop.name,
                min: prop.min,
                max: prop.max,
                step: prop.step,
                value,
                onChange: (next) => onEdit({ [prop.name]: next })
            })
            : prop.kind === 'boolean'
            ? BoolEditor({
                label : prop.name,
                value,
                onChange: (next) => onEdit({ [prop.name]: next })
            })
            : prop.kind === 'enum'
                ? SelectEditor({
                    label : prop.name,
                    options: prop.options,
                    value,
                    onChange: (next) => onEdit({ [prop.name]: next })
                })
                : ValueEditor({
                    stateKey: controlKey,
                    label: prop.name,
                    kind: prop.kind,
                    value,
                    placeholder: prop.kind === 'color' ? 'colors.primary' : '',
                    onChange: (next) => onEdit({ [prop.name]: next })
                });

    return control;
};
