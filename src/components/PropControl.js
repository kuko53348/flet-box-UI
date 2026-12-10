import { Button, Column, Container, Row, colors } from 'flet-box';
import {
  BoxEditor,
  BoolEditor,
  ColorEditor,
  JsonEditor,
  LatLngEditor,
  ListEditor,
  MultilineEditor,
  NumberEditor,
  SegmentedEditor,
  SelectEditor,
  SliderEditor,
  TableEditor,
  ValueEditor
} from './editors/index.js';
import { openColorPicker } from './editors/ColorEditor.js';

// Escribe {{token}} en el input del campo, en el cursor, y dispara el
// mismo evento que teclearlo: quien no sabe la sintaxis elige del modal.
export const insertTokenIntoField = ( /** @type {any} */fieldKey, /** @type {any} */token) => {
    const id = `value-${String(fieldKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`;
    // El Input del framework pone el id en su raíz y deja el <input> real
    // con el sufijo -input: se busca en los dos sitios.
    const byId = document.getElementById(id);
    const byInputId = document.getElementById(`${id}-input`);
    /** @type {HTMLInputElement|null} */
    const el = byInputId instanceof HTMLInputElement ? byInputId : byId instanceof HTMLInputElement ? byId : null;
    if (!el) return;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    el.value = `${el.value.slice(0, start)}{{${token}}}${el.value.slice(end)}`;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    try { el.setSelectionRange(start + token.length + 4, start + token.length + 4); } catch (e) {}
};

// Un solo botón por campo: abre el modal de tokens del inspector
// (agrupados Iteración/Variables/Datasets) en vez de pintar la ristra
// de chips bajo cada campo, que ensuciaba todo el panel.
const tokenPickerButton = ( /** @type {any} */fieldKey, /** @type {any} */tokens) => tokens.length
    ? Button( /** @type {any} */ ({
        text: 'Variables',
        iconLeft: 'data_object',
        variant: 'text',
        size: 'small',
        color: colors.textSecondary,
        justifyContent: 'flex-start',
        onPress: () => window.dispatchEvent(new CustomEvent('fb:open-token-picker', { detail: { fieldKey, tokens } }))
    }))
    : null;

const PairedValueEditor = ({ stateKey, fields, onChange, tokens = [] }) => Row({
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
    }), ...(field.prop.kind === 'color' ? [Button({
      icon: 'palette',
      variant: 'outlined',
      width: 40,
      height: 40,
      padding: 0,
      'aria-label': field.prop.name,
      onPress: () => openColorPicker(String(field.value ?? ''), (next) => onChange(field, next))
    })] : []), ...(tokens.length ? [tokenPickerButton(`${stateKey}.${field.prop.name}`, tokens)] : [])]
  }))
});

// Array-shaped props get the structured list editor; everything else that
// is json-kind (records, tuples, objects) keeps the raw JSON field.
const LIST_ARRAY_PROPS = new Set([
  'items', 'options', 'tabs', 'badges', 'data', 'labels', 'series', 'nodes',
  'actions', 'markers', 'polylines', 'marks', 'accents', 'defaultColors',
  'expandedNodes', 'acceptGroups', 'animations', 'areaGradientColors', 'styles'
]);

export const PropControl = ({ widgetName, prop, value, pairedProp = null, pairValue = null, onEdit, stateKey = null, tokens = [], allProps = {} }) => {
  const controlKey = stateKey || `kit.${widgetName}.${prop.name}`;
  const editValue = (next) => onEdit({ [prop.name]: next });

  if (prop.pair && pairedProp) {
    return PairedValueEditor({
      stateKey: controlKey,
      tokens,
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
    // borderRadius con las leyes: como padding/margin en presentación
    // (caja con enlace), pero cada lado se ajusta a la escala legal de
    // radios (0, 4, 8, 12, 16, 20, 24, 999) al escribirlo.
    const RADIUS_SCALE = [0, 4, 8, 12, 16, 20, 24, 32, 999];
    const snapRadius = ( /** @type {any} */v) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) return v;
      return RADIUS_SCALE.reduce((best, candidate) => (Math.abs(candidate - v) < Math.abs(best - v) ? candidate : best), RADIUS_SCALE[0]);
    };
    const editSides = prop.name === 'borderRadius'
      ? ( /** @type {any} */patch) => onEdit(Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, snapRadius(value)])))
      : onEdit;
    const editBox = prop.mode === 'sides'
      ? editSides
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
      startUnlinked: prop.name === 'borderRadius',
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
      ? SegmentedEditor({ label: prop.name, options: prop.options, value, onChange: editValue })
      : SelectEditor({ label: prop.name, options: prop.options, value, onChange: editValue });
  }
  if (widgetName === 'Dropdown' && prop.name === 'value') {
    // Un valor libre: el editor JSON lo rechazaba (sin JSON válido no commitea
    // nunca y quedaba null). Como texto escalar: se escribe y se muestra tal cual.
    return ValueEditor({ stateKey: controlKey, label: prop.name, kind: 'scalar', value, placeholder: '', onChange: editValue });
  }
  if (prop.kind === 'json') {
    // DataTable edits columns+rows as one grid, hosted on the columns row;
    // the rows row stays empty so the table is edited in a single place.
    if (widgetName === 'DataTable' && prop.name === 'rows') {
      return Container({});
    }
    if (widgetName === 'DataTable' && prop.name === 'columns') {
      const safeAllProps = /** @type {any} */ (allProps || {});
      return TableEditor({
        stateKey: controlKey,
        columns: safeAllProps.columns ?? value,
        rows: safeAllProps.rows ?? [],
        tokens,
        onEdit: (patch) => onEdit(patch, prop)
      });
    }
    if (widgetName === 'Stepper' && prop.name === 'steps') {
      const plainSteps = (Array.isArray(value) ? value : []).map((step) => {
        if (!step || typeof step !== 'object') return { label: String(step ?? '') };
        const { content: _content, ...plain } = step;
        return plain;
      });
      return ListEditor({
        stateKey: controlKey,
        label: prop.name,
        value: plainSteps,
        tokens,
        onChange: (nextRows) => {
          const merged = nextRows.map((step, index) => {
            const previous = Array.isArray(value) ? value[index] : null;
            const out = { ...(step && typeof step === 'object' ? step : { label: String(step ?? '') }) };
            if (previous && typeof previous === 'object' && previous.content !== undefined) out.content = previous.content;
            return out;
          });
          editValue(merged);
        }
      });
    }
    if (widgetName === 'Skeleton' && prop.name === 'animation' && typeof value === 'string') {
      return SegmentedEditor({ label: prop.name, options: ['pulse', 'wave', 'none'], value, onChange: editValue });
    }
    if (widgetName === 'ThemeProvider' && prop.name === 'theme' && typeof value === 'string') {
      return (value === 'light' || value === 'dark')
        ? SegmentedEditor({ label: prop.name, options: ['light', 'dark'], value, onChange: editValue })
        : ValueEditor({ stateKey: controlKey, label: prop.name, kind: 'scalar', value, placeholder: 'light', onChange: editValue });
    }
    if (widgetName === 'CircularBar' && prop.name === 'gradient' && !Array.isArray(value)) {
      // Escalar (un color/gradiente en texto): el JSON lo rechazaba sin comillas.
      return ValueEditor({ stateKey: controlKey, label: prop.name, kind: 'scalar', value, placeholder: '', onChange: editValue });
    }
    if (LIST_ARRAY_PROPS.has(prop.name) || Array.isArray(value)) {
      return ListEditor({ stateKey: controlKey, label: prop.name, value, tokens, onChange: editValue });
    }
    return JsonEditor({ stateKey: controlKey, label: prop.name, value, onChange: editValue });
  }
  if ((widgetName === 'CodeEditor' || widgetName === 'CodeViewer' || widgetName === 'Markdown')
    && ['value', 'code', 'text', 'source', 'content'].includes(prop.name)) {
    return Column({
      gap: 4,
      width: '100%',
      alignItems: 'stretch',
      children: [MultilineEditor({
        stateKey: controlKey,
        label: prop.name,
        value,
        placeholder: '',
        onChange: editValue
      }), ...(tokens.length ? [tokenPickerButton(controlKey, tokens)] : [])]
    });
  }
  if (widgetName === 'Maps' && prop.name === 'center') {
    return LatLngEditor({ stateKey: controlKey, label: prop.name, value, onChange: editValue });
  }
  if (widgetName === 'GridView' && prop.name === 'columns') {
    return Column({
      gap: 4,
      width: '100%',
      alignItems: 'stretch',
      children: [ValueEditor({
        stateKey: controlKey,
        label: prop.name,
        kind: 'scalar',
        value,
        placeholder: '2 o "1fr 2fr"',
        onChange: editValue
      })]
    });
  }
  if (prop.kind === 'color') {
    return ColorEditor({ stateKey: controlKey, label: prop.name, value, onChange: editValue });
  }
  if (widgetName === 'Image' && prop.name === 'src') {
    return Column({
      gap: 4,
      width: '100%',
      alignItems: 'stretch',
      children: [ValueEditor({
        stateKey: controlKey,
        label: 'src',
        kind: prop.kind,
        value,
        inputType: 'url',
        placeholder: 'https://ejemplo.com/imagen.jpg',
        hint: 'Admite URLs públicas HTTPS y rutas locales de imagen.',
        onChange: editValue
      }), ...(tokens.length ? [tokenPickerButton(controlKey, tokens)] : [])]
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
  if (widgetName === 'Input' && prop.name === 'error') {
    return typeof value === 'boolean'
      ? BoolEditor({ label: prop.name, value, onChange: editValue })
      : Column({
          gap: 4,
          width: '100%',
          alignItems: 'stretch',
          children: [ValueEditor({
            stateKey: controlKey,
            label: prop.name,
            kind: prop.kind,
            value,
            placeholder: '',
            onChange: editValue
          }), ...(tokens.length ? [tokenPickerButton(controlKey, tokens)] : [])]
        });
  }
  if (Array.isArray(value)) {
    return ListEditor({ stateKey: controlKey, label: prop.name, value, tokens, onChange: editValue });
  }
  const iconHint = /icon/i.test(prop.name) || (widgetName === 'Icon' && prop.name === 'name');
  return Column({
    gap: 4,
    width: '100%',
    alignItems: 'stretch',
    children: [ValueEditor({
      stateKey: controlKey,
      label: prop.name,
      kind: prop.kind,
      value,
      placeholder: iconHint ? 'star' : '',
      hint: iconHint ? 'Nombre del icono (Material Icons).' : '',
      onChange: editValue
    }), ...(tokens.length ? [tokenPickerButton(controlKey, tokens)] : [])]
  });
};
