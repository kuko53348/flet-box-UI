import { Button, Card, Chip, Column, Container, Dropdown, Icon, Input, Row, Text, colors, useState } from 'flet-box';
import { WIDGET_PROPS } from '../../database/widgetProps.js';
import { editablePropsFor } from '../../database/widgetEditorProps.js';
import { findNode, reusableComponentFields, resolveWidgetName } from '../../database/widgetPreview.js';
import { getActiveScreenLayout, getProjectComponents, getScreens, SCREEN_SELECTION_ID, updateActiveScreenLayout } from '../../database/projects/index.js';
import { PropControl } from '../PropControl.js';
import { LayoutEditor, layoutSelection } from '../editors/LayoutEditor.js';
import { PositionEditor, positionSelection } from '../editors/PositionEditor.js';
import { rememberInspector, restoreInspector } from './inspectorScroll.js';

const CATEGORIES = [
  { label: 'Todo', value: 'All' },
  { label: 'Distribución', value: 'Layout' },
  { label: 'Estilo', value: 'Style' },
  { label: 'Comportamiento', value: 'Behavior' },
  { label: 'Datos', value: 'Data' },
  { label: 'Visual', value: 'Visual' },
  { label: 'Avanzado', value: 'Advanced' }
];
const GROUP_LABELS = {
  Position: 'Posición', Size: 'Tamaño', Constraints: 'Restricciones', Spacing: 'Espaciado',
  Flex: 'Flex', Alignment: 'Alineación', Overflow: 'Desbordamiento', Background: 'Fondo',
  Borders: 'Bordes', 'Border Radius': 'Esquinas', Shadows: 'Sombras', Effects: 'Efectos',
  Visibility: 'Visibilidad', Interactions: 'Interacciones', Navigation: 'Navegación',
  Content: 'Contenido', Data: 'Datos', Binding: 'Vinculación', Typography: 'Tipografía',
  Icons: 'Iconos', Images: 'Imágenes', Transform: 'Transformación', Animation: 'Animación',
  Identity: 'Identidad', Accessibility: 'Accesibilidad', Custom: 'Personalizadas', Advanced: 'Avanzado'
};
const GROUP_ORDER = [
  'Position', 'Size', 'Constraints', 'Spacing', 'Flex', 'Alignment', 'Overflow',
  'Background', 'Borders', 'Border Radius', 'Shadows', 'Effects',
  'Visibility', 'Interactions', 'Navigation', 'Content', 'Data', 'Binding',
  'Typography', 'Icons', 'Images', 'Transform', 'Animation',
  'Identity', 'Accessibility', 'Custom', 'Advanced'
];
const SCREEN_PROP_NAMES = new Set(['padding', 'backgroundColor', 'alignItems', 'justifyContent', 'gap', 'flexDirection']);
let inspectorQuery = '';
let inspectorCategory = 0;

const propSearchText = (prop) => [
  prop.name,
  ...(prop.aliases || []),
  prop.type,
  prop.section,
  prop.category,
  prop.group
].join(' ').toLowerCase();

const SelectedWidget = (current, propCount) => Card({
  width: '100%',
  boxSizing: 'border-box',
  elevation: 0,
  padding: 16,
  borderRadius: 12,
  bgColor: colors.card,
  borderColor: colors.border,
  child: Row({
    gap: 12,
    alignItems: 'center',
    width: '100%',
    children: [
      Container({
        width: 40,
        height: 40,
        minWidth: 40,
        borderRadius: 12,
        backgroundColor: colors.primaryBg,
        alignItems: 'center',
        justifyContent: 'center',
        child: Icon({ name: current?.icon || 'widgets', size: 24, color: colors.primary })
      }),
      Column({
        flex: 1,
        minWidth: 0,
        gap: 4,
        alignItems: 'stretch',
        children: [
          Text({
            text: current ? (current.isScreen ? 'Pantalla' : current.name) : 'Sin selección',
            size: 16,
            weight: 'bold',
            color: colors.text
          }),
          Text({
            text: current
              ? current.isScreen
                ? `Screen · ${propCount} props editables`
                : `${current.type || resolveWidgetName(current.name)} · ${propCount} props editables`
              : 'Suelta un widget en el teléfono',
            size: 12,
            color: colors.textSecondary
          })
        ]
      })
    ]
  })
});

const PropertyCard = (title, count, children) => Card({
  width: '100%',
  boxSizing: 'border-box',
  elevation: 0,
  padding: 12,
  borderRadius: 12,
  bgColor: colors.card,
  borderColor: colors.border,
  overflow: 'visible',
  child: Column({
    gap: 12,
    alignItems: 'stretch',
    children: [
      Row({
        gap: 8,
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        children: [
          Text({ text: title, size: 14, weight: 'bold', color: colors.text }),
          Container({
            padding: 4,
            borderRadius: 999,
            backgroundColor: colors.primaryBg,
            child: Text({ text: String(count), size: 12, weight: 600, color: colors.primary })
          })
        ]
      }),
      Column({ gap: 12, alignItems: 'stretch', children })
    ]
  })
});

const readPropValue = (props, prop) => {
  for (const name of prop.aliases || [prop.name]) {
    if (props[name] !== undefined) return props[name];
  }
  return prop.value;
};

const readBoxValues = (props, prop, descriptors) => {
  const shorthand = readPropValue(props, prop);
  const parts = typeof shorthand === 'string' && shorthand.trim() && prop.name !== 'border'
    ? shorthand.trim().split(/\s+/)
    : null;
  const expanded = parts && [parts[0], parts[1] ?? parts[0], parts[2] ?? parts[0], parts[3] ?? parts[1] ?? parts[0]];
  return prop.sides.map((side, index) => {
    if (prop.mode === 'sides') {
      const sideProp = descriptors.find(item => item.name === side || (item.aliases || []).includes(side));
      for (const alias of sideProp?.aliases || [side]) {
        if (props[alias] !== undefined) return props[alias];
      }
    }
    if (Array.isArray(shorthand)) return shorthand[index] ?? shorthand[0] ?? prop.values[index] ?? 0;
    if (shorthand && typeof shorthand === 'object') return shorthand[side] ?? prop.values[index] ?? 0;
    if (expanded) return expanded[index];
    return shorthand ?? prop.values[index] ?? 0;
  });
};

export const WidgetEditorDeleteAction = () => {
  const [selected, setSelected] = useState('builder.selected', null);
  const [items, setItems] = useState('builder.canvas', []);
  const selectedId = String(selected.valueOf() || '');

  const removeSelected = (nodes) =>
    (nodes || [])
      .filter(item => item.id !== selectedId)
      .map(item => ({ ...item, children: removeSelected(item.children || []) }));

  return Button({
    icon: 'delete',
    'aria-label': 'Eliminar widget',
    title: 'Eliminar widget',
    variant: 'outlined',
    size: 'small',
    padding: 8,
    borderRadius: 12,
    color: colors.dangerStrong,
    disabled: !selectedId || selectedId === SCREEN_SELECTION_ID,
    onPress: () => {
      if (!selectedId || selectedId === SCREEN_SELECTION_ID) return;
      setItems(previous => removeSelected(Array.isArray(previous) ? previous : []));
      setSelected(null);
    }
  });
};

export const WidgetEditor = () => {
  const [selected, setSelected] = useState('builder.selected', null);
  const [items, setItems] = useState('builder.canvas', []);
  const [screenLayout] = useState('builder.screenLayout', {});
  const selectedId = String( /** @type {any} */ (selected.valueOf()) || '');
  const list = /** @type {any[]} */ (Array.isArray(items.valueOf()) ? items.valueOf() : []);
  const isScreenSelected = selectedId === SCREEN_SELECTION_ID;
  const current = isScreenSelected
    ? { id: SCREEN_SELECTION_ID, name: 'Pantalla', type: 'Column', icon: 'phone_iphone', isScreen: true, props: { ...getActiveScreenLayout(), ...(screenLayout.valueOf() || {}) } }
    : findNode(list, selectedId);
  const widgetName = current ? resolveWidgetName(current.type || current.name) : '';
  const reusableDefinition = current?.componentId
    ? getProjectComponents().find((component) => component.id === current.componentId)
    : null;
  const reusableFields = reusableDefinition ? reusableComponentFields(reusableDefinition.tree) : [];
  const allDescriptors = WIDGET_PROPS[widgetName] || [];
  const visibleDescriptors = editablePropsFor(widgetName).filter((prop) =>
    !isScreenSelected || SCREEN_PROP_NAMES.has(prop.name));
  // Las tarjetas Position y Layout poseen sus descriptores: salen del listado
  // genérico para que no haya dos controles escribiendo la misma prop.
  const layout = layoutSelection(visibleDescriptors);
  const position = positionSelection(visibleDescriptors);
  const consumed = new Set([
    ...(layout ? layout.keys : []),
    ...(position ? position.keys : [])
  ]);
  const groupedDescriptors = visibleDescriptors.filter(prop => !consumed.has(prop.name));
  const valuesFor = (descriptors) => {
    const values = {};
    for (const descriptor of descriptors.filter(Boolean)) {
      values[descriptor.name] = readPropValue(current?.props || {}, descriptor);
    }
    return values;
  };
  const layoutValues = layout
    ? valuesFor([layout.stack, layout.justify, layout.align, layout.direction, layout.overflow])
    : {};
  const positionValues = position
    ? valuesFor([position.pos, position.inset, position.z, ...Object.values(position.sides), ...Object.values(position.logical || {})])
    : {};

  const updateProps = (patch, prop) => {
    if (!current) return;
    // Cada edicion repinta el shell entero: guardar el scroll antes de escribir
    // es lo que impide que el panel vuelva arriba con cada tecla.
    rememberInspector();
    const editedNames = new Set([prop.name, ...Object.keys(patch)]);
    const aliases = new Set();
    for (const name of editedNames) {
      const descriptor = allDescriptors.find(item => item.name === name || (item.aliases || []).includes(name));
      for (const alias of descriptor?.aliases || [name]) aliases.add(alias);
    }
    if (current.isScreen) {
      const nextProps = { ...(current.props || {}) };
      for (const alias of aliases) delete nextProps[alias];
      updateActiveScreenLayout({ ...nextProps, ...patch });
      restoreInspector();
      return;
    }
    const patchSelected = (nodes) => (nodes || []).map((item) => {
      if (item.id === selectedId) {
        const nextProps = { ...(item.props || {}) };
        for (const alias of aliases) delete nextProps[alias];
        return { ...item, props: { ...nextProps, ...patch } };
      }
      return { ...item, children: patchSelected(item.children || []) };
    });
    setItems(previous => patchSelected(Array.isArray(previous) ? previous : []));
    restoreInspector();
  };

  const updateNavigationTarget = (targetId) => {
    if (!current) return;
    setItems(previous => {
      const patchTarget = (nodes) => (nodes || []).map(item => {
        if (item.id === selectedId) {
          const props = { ...(item.props || {}) };
          if (targetId) props._navigationTarget = targetId;
          else delete props._navigationTarget;
          return { ...item, props };
        }
        return { ...item, children: patchTarget(item.children || []) };
      });
      return patchTarget(Array.isArray(previous) ? previous : []);
    });
  };

  const controlRows = [];
  const cards = [];
  if (reusableFields.length) {
    const rows = reusableFields.map((field) => {
      const value = current.componentProps?.[field.path] ?? field.value;
      const element = PropControl({
        widgetName: field.widgetName,
        prop: field.prop,
        stateKey: `builder.${current.id}.${field.path}`,
        value,
        onEdit: (patch) => {
          let nextValue = patch[field.prop.name];
          if (field.prop.kind === 'box' && field.prop.mode === 'sides') {
            const currentValue = current.componentProps?.[field.path] ?? field.value;
            const values = Array.isArray(currentValue)
              ? [...currentValue]
              : field.prop.sides.map((_, index) => currentValue ?? field.prop.values?.[index] ?? 0);
            field.prop.sides.forEach((side, index) => {
              if (patch[side] !== undefined) values[index] = patch[side];
            });
            nextValue = values.map(value => String(value)).join(' ');
          }
          const patchSelected = (nodes) => (nodes || []).map((item) => {
            if (item.id === selectedId) {
              return { ...item, componentProps: { ...(item.componentProps || {}), [field.path]: nextValue } };
            }
            return { ...item, children: patchSelected(item.children || []) };
          });
          setItems(previous => patchSelected(Array.isArray(previous) ? previous : []));
        }
      });
      return { element, searchText: `${field.label} ${field.key} ${reusableDefinition.name} ${field.prop.category} ${field.prop.group}`.toLowerCase(), category: field.prop.category };
    });
    const componentCard = PropertyCard('Props del componente', rows.length, rows.map((row) => row.element));
    controlRows.push(...rows);
    cards.push({ element: componentCard, category: 'Data', rows });
  }
  if (position) {
    const positionCard = PropertyCard('Posición', position.keys.size, [
      PositionEditor({
        position,
        values: positionValues,
        onChange: (patch, prop) => updateProps(patch, prop)
      })
    ]);
    const positionRow = {
      element: positionCard,
      searchText: 'position pos absolute relative fixed sticky offsets inset top right bottom left start end z index layer',
      category: 'Layout'
    };
    controlRows.push(positionRow);
    cards.push({ element: positionCard, category: 'Layout', rows: [positionRow] });
  }
  if (layout) {
    const layoutCard = PropertyCard('Distribución', layout.keys.size, [
      LayoutEditor({
        layout,
        values: layoutValues,
        onChange: (patch, prop) => updateProps(patch, prop)
      })
    ]);
    const layoutRow = {
      element: layoutCard,
      searchText: 'layout alignment align main axis cross axis direction clip behavior justify content items overflow flex',
      category: 'Layout'
    };
    controlRows.push(layoutRow);
    cards.push({ element: layoutCard, category: 'Layout', rows: [layoutRow] });
  }
  const groups = GROUP_ORDER
    .map(group => [group, groupedDescriptors.filter(prop => prop.group === group)])
    .filter(([, props]) => props.length);

  for (const [group, props] of groups) {
    const rows = props.map((prop) => {
      const currentProps = current?.props || {};
      const pairedProp = prop.pair ? allDescriptors.find(item => item.name === prop.pair) : null;
      const element = Container({
        id: `property-${prop.name}`,
        width: '100%',
        overflow: 'visible',
        flexShrink: 0,
        'aria-label': pairedProp ? `${prop.name} ${pairedProp.name} properties` : `${prop.name} property`,
        child: PropControl({
          widgetName,
          stateKey: `builder.${current?.id || 'none'}.${prop.name}`,
          prop,
          value: prop.kind === 'box'
            ? readBoxValues(currentProps, prop, allDescriptors)
            : readPropValue(currentProps, prop),
          pairedProp,
          pairValue: pairedProp ? readPropValue(currentProps, pairedProp) : null,
          onEdit: (patch, editedProp = prop) => updateProps(patch, editedProp)
        })
      });
      const row = {
        element,
        searchText: pairedProp ? `${propSearchText(prop)} ${propSearchText(pairedProp)}` : propSearchText(prop),
        category: prop.category
      };
      controlRows.push(row);
      return row;
    });
    const element = PropertyCard(GROUP_LABELS[group] || group, props.length, rows.map(row => row.element));
    cards.push({ element, category: props[0].category, rows });
  }

  // Cualquier widget puede llevar a otra pantalla: la "permisión" es elegir un
  // destino. Vive en Avanzado porque es un evento, no una prop visual.
  if (current && !current.isScreen) {
    const screens = getScreens();
    const row = Container({
      width: '100%',
      child: Dropdown({
        label: 'Al tocar, ir a',
        placeholder: 'Selecciona una pantalla',
        value: String(current.props?._navigationTarget || ''),
        options: [
          { label: 'Sin navegación', value: '' },
          ...screens.map(screen => ({ label: screen.name, value: screen.id }))
        ],
        onPress: value => updateNavigationTarget(String(value || ''))
      })
    });
    const navigationCard = PropertyCard('Evento de navegación', 1, [row]);
    const navigationRow = {
      element: navigationCard,
      searchText: 'avanzado evento navegación pantalla destino al tocar cualquier widget onPress goTo goto',
      category: 'Advanced'
    };
    controlRows.push(navigationRow);
    cards.push({ element: navigationCard, category: 'Advanced', rows: [navigationRow] });
  }

  const noResults = Text({
    text: current ? 'Ninguna prop coincide con este filtro' : 'Selecciona un widget para editar sus props',
    size: 12,
    color: colors.textSecondary
  });

  const applyFilter = () => {
    const term = inspectorQuery.trim().toLowerCase();
    const category = CATEGORIES[inspectorCategory].value;
    let visible = 0;
    for (const row of controlRows) {
      const matches = (!term || row.searchText.includes(term)) && (category === 'All' || row.category === category);
      row.element.style.display = matches ? 'flex' : 'none';
      if (matches) visible++;
    }
    for (const card of cards) {
      card.element.style.display = card.rows.some(row => row.element.style.display !== 'none') ? 'flex' : 'none';
    }
    noResults.style.display = visible ? 'none' : 'block';
  };

  const categoryButtons = [];
  // El chip pinta su placa en la fila interior, no en el envoltorio que da el
  // area tactil. Repintar el envoltorio dejaria un rectangulo detras de la
  // pildora, asi que el estado activo se escribe en la fila y en su etiqueta.
  const paintCategory = (chip, active) => {
    const pill = chip.firstElementChild || chip;
    pill.style.backgroundColor = active ? colors.primary : 'transparent';
    pill.style.borderColor = active ? colors.primary : colors.border;
    const label = pill.querySelector('span');
    if (label) label.style.color = active ? colors.onPrimary : colors.textSecondary;
    chip.setAttribute('aria-pressed', active ? 'true' : 'false');
  };
  const categoryBar = Container({
    width: '100%',
    child: Row({
      gap: 4,
      alignItems: 'center',
      wrap: true,
      width: '100%',
      children: CATEGORIES.map((category, index) => {
        const chip = Chip({
          label: category.label,
          size: 12,
          variant: 'outlined',
          color: colors.textSecondary,
          borderColor: colors.border,
          onPress: () => {
            inspectorCategory = index;
            applyFilter();
            categoryButtons.forEach(([element, buttonIndex]) =>
              paintCategory(element, buttonIndex === index));
          }
        });
        paintCategory(chip, index === inspectorCategory);
        categoryButtons.push([chip, index]);
        return chip;
      })
    })
  });

  const matrix = Column({ gap: 12, alignItems: 'stretch', width: '100%', children: cards.map(card => card.element) });
  applyFilter();

  return Container({
    id: 'inspector-root',
    margin: 8,
    padding: 16,
    borderRadius: 16,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
    boxShadow: `0 2px 6px ${colors.shadow}`,
    overflow: 'visible',
    child: Column({
      gap: 16,
      alignItems: 'stretch',
      width: '100%',
      children: [
        Input({
          label: 'Buscar prop',
          placeholder: 'Nombre, alias, grupo o tipo',
          type: 'text',
          variant: 'filled',
          validation: 'none',
          showValidationIcon: false,
          showValidationMessage: false,
          value: inspectorQuery,
          onChange: (raw) => {
            inspectorQuery = String(raw || '');
            applyFilter();
          },
          width: '100%',
          boxSizing: 'border-box',
          borderRadius: 8
        }),
        SelectedWidget(current, visibleDescriptors.length),
        categoryBar,
        matrix,
        noResults
      ]
    })
  });
};
