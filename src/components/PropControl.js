import { Column, Row } from 'flet-box';
import {
  BoxEditor,
  BoolEditor,
  ColorEditor,
  JsonEditor,
  NumberEditor,
  SegmentedEditor,
  SelectEditor,
  SliderEditor,
  ValueEditor
} from './editors/index.js';

const PairedValueEditor = ({ stateKey, fields, onChange }) => Row({
  gap: 8,
  alignItems: 'stretch',
  width: '100%',
  children: fields.map(field => Column({
    flex: 1,
    minWidth: 0,
    alignItems: 'stretch',
    children: [ValueEditor({
      stateKey: `${stateKey}.${field.prop.name}`,
      label: field.prop.name,
      kind: field.prop.kind,
      value: field.value,
      placeholder: '',
      onChange: next => onChange(field, next)
    })]
  }))
});

export const PropControl = ({ widgetName, prop, value, pairedProp = null, pairValue = null, onEdit, stateKey = null }) => {
  const controlKey = stateKey || `kit.${widgetName}.${prop.name}`;
  const editValue = (next) => onEdit({ [prop.name]: next });

  if (prop.pair && pairedProp) {
    return PairedValueEditor({
      stateKey: controlKey,
      fields: [{ prop, value }, { prop: pairedProp, value: pairValue }],
      onChange: (field, next) => onEdit({ [field.prop.name]: next }, field.prop)
    });
  }
  if (prop.kind === 'box') {
    const boxValues = Array.isArray(value)
      ? [...value]
      : typeof value === 'string' && prop.mode === 'css'
        ? value.trim().split(/\s+/).filter(Boolean)
        : prop.sides.map((_, index) => value ?? prop.values?.[index] ?? 0);
    const editBox = prop.mode === 'sides'
      ? onEdit
      : patch => {
          const next = prop.sides.map((side, index) =>
            patch[side] ?? boxValues[index] ?? prop.values[index] ?? 0
          );
          boxValues.splice(0, boxValues.length, ...next);
          onEdit({ [prop.name]: prop.mode === 'css' ? next.map(String).join(' ') : next });
        };
    return BoxEditor({
      stateKey: controlKey,
      label: prop.name,
      sides: prop.sides,
      labels: prop.labels,
      values: boxValues,
      displayOrder: prop.displayOrder,
      onChange: editBox
    });
  }
  if (prop.kind === 'slider') {
    return SliderEditor({
      stateKey: controlKey,
      label: prop.name,
      min: prop.min,
      max: prop.max,
      step: prop.step,
      value,
      onChange: editValue
    });
  }
  if (prop.kind === 'boolean') {
    return BoolEditor({ label: prop.name, value, onChange: editValue });
  }
  if (prop.kind === 'enum') {
    const compact = prop.options.length <= 3 && prop.options.every(option => String(option).length <= 12);
    const alignment = prop.options.length <= 4 && prop.options.every(option =>
      ['left', 'center', 'right', 'justify'].includes(String(option))
    );
    return compact || alignment
      ? SegmentedEditor({ label : prop.name, options: prop.options, value, onChange: editValue })
      : SelectEditor({ label: prop.name, options: prop.options, value, onChange: editValue });
  }
  if (prop.kind === 'json') {
    return JsonEditor({ stateKey: controlKey, label: prop.name, value, onChange: editValue });
  }
  if (prop.kind === 'color') {
    return ColorEditor({ stateKey: controlKey, label: prop.name, value, onChange: editValue });
  }
  if (widgetName === 'Image' && prop.name === 'src') {
    return ValueEditor({
      stateKey: controlKey,
      label: 'src',
      kind: prop.kind,
      value,
      inputType: 'url',
      placeholder: 'https://ejemplo.com/imagen.jpg',
      hint: 'Admite URLs públicas HTTPS y rutas locales de imagen.',
      onChange: editValue
    });
  }
  if (prop.kind === 'number') {
    return NumberEditor({
      stateKey: controlKey,
      label: prop.name,
      value,
      scale: prop.name === 'fontSize' ? [12, 14, 16, 18, 24, 32, 40, 48] : null,
      onChange: editValue
    });
  }
  return ValueEditor({
    stateKey: controlKey,
    label: prop.name,
    kind: prop.kind,
    value,
    placeholder: '',
    onChange: editValue
  });
};
