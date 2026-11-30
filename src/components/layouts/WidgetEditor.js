import { Button, Card, Column, Container, Icon, Input, Row, Text, colors, useState } from 'flet-box';
import { WIDGET_PROPS } from '../../database/widgetProps.js';
import { findNode, resolveWidgetName } from '../../database/widgetPreview.js';
import { PropControl } from '../PropControl.js';
import { LayoutEditor, layoutSelection } from '../editors/LayoutEditor.js';

const CATEGORIES = ['All', 'Layout', 'Style', 'Behavior', 'Data', 'Visual', 'Advanced'];
const GROUP_ORDER = [
  'Position', 'Size', 'Constraints', 'Spacing', 'Flex', 'Alignment', 'Overflow',
  'Background', 'Borders', 'Border Radius', 'Shadows', 'Effects',
  'Visibility', 'Interactions', 'Navigation', 'Content', 'Data', 'Binding',
  'Typography', 'Icons', 'Images', 'Transform', 'Animation',
  'Identity', 'Accessibility', 'Custom', 'Advanced'
];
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
            text: current ? current.name : 'Sin selección',
            size: 16,
            weight: 'bold',
            color: colors.text
          }),
          Text({
            text: current
              ? `${current.type || resolveWidgetName(current.name)} · ${propCount} props editables`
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

export const WidgetEditor = () => {
  const [selected, setSelected] = useState('builder.selected', null);
  const [items, setItems] = useState('builder.canvas', []);
  const selectedId = String( /** @type {any} */ (selected.valueOf()) || '');
  const list = /** @type {any[]} */ (Array.isArray(items.valueOf()) ? items.valueOf() : []);
  const current = findNode(list, selectedId);
  const widgetName = current ? resolveWidgetName(current.name) : '';
  const allDescriptors = WIDGET_PROPS[widgetName] || [];
  const visibleDescriptors = allDescriptors.filter(prop => !prop.redundant);
  // La tarjeta Layout posee los ejes y el alignment: sus descriptores salen del
  // listado genérico para que no haya dos controles escribiendo la misma prop.
  const layout = layoutSelection(visibleDescriptors);
  const groupedDescriptors = layout
    ? visibleDescriptors.filter(prop => !layout.keys.has(prop.name))
    : visibleDescriptors;
  const layoutValues = {};
  if (layout) {
    for (const descriptor of [layout.stack, layout.justify, layout.align, layout.direction, layout.overflow]) {
      if (descriptor) layoutValues[descriptor.name] = readPropValue(current?.props || {}, descriptor);
    }
  }

  const updateProps = (patch, prop) => {
    if (!current) return;
    const editedNames = new Set([prop.name, ...Object.keys(patch)]);
    const aliases = new Set();
    for (const name of editedNames) {
      const descriptor = allDescriptors.find(item => item.name === name || (item.aliases || []).includes(name));
      for (const alias of descriptor?.aliases || [name]) aliases.add(alias);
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
  };

  const removeSelected = (nodes) =>
    (nodes || [])
      .filter(item => item.id !== selectedId)
      .map(item => ({ ...item, children: removeSelected(item.children || []) }));

  const deleteSelected = () => {
    if (!selectedId) return;
    setItems(previous => removeSelected(Array.isArray(previous) ? previous : []));
    setSelected(null);
  };

  const controlRows = [];
  const cards = [];
  if (layout) {
    const layoutCard = PropertyCard('Layout', layout.keys.size, [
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
    const element = PropertyCard(group, props.length, rows.map(row => row.element));
    cards.push({ element, category: props[0].category, rows });
  }

  const noResults = Text({
    text: current ? 'Ninguna prop coincide con este filtro' : 'Selecciona un widget para editar sus props',
    size: 12,
    color: colors.textSecondary
  });

  const applyFilter = () => {
    const term = inspectorQuery.trim().toLowerCase();
    const category = CATEGORIES[inspectorCategory];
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
  const categoryBar = Container({
    width: '100%',
    overflowX: 'auto',
    overflowY: 'hidden',
    child: Row({
      gap: 4,
      alignItems: 'center',
      wrap: false,
      width: '100%',
      children: CATEGORIES.map((category, index) => {
        const active = index === inspectorCategory;
        return Button({
          text: category,
          size: 'medium',
          variant: active ? 'filled' : 'outlined',
          bgColor: active ? colors.primary : 'transparent',
          color: active ? colors.onPrimary : colors.textSecondary,
          borderColor: active ? colors.primary : colors.border,
          flexShrink: 0,
          minWidth: 0,
          padding: 4,
          'aria-pressed': active ? 'true' : 'false',
          onPress: () => {
            inspectorCategory = index;
            applyFilter();
            categoryButtons.forEach(([button, buttonIndex]) => {
              const selectedCategory = buttonIndex === index;
              button.style.backgroundColor = selectedCategory ? colors.primary : 'transparent';
              button.style.color = selectedCategory ? colors.onPrimary : colors.textSecondary;
              button.style.borderColor = selectedCategory ? colors.primary : colors.border;
              button.setAttribute('aria-pressed', selectedCategory ? 'true' : 'false');
            });
          },
          ref: element => categoryButtons.push([element, index])
        });
      })
    })
  });

  const matrix = Column({ gap: 12, alignItems: 'stretch', width: '100%', children: cards.map(card => card.element) });
  applyFilter();

  return Container({
    padding: 16,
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
        noResults,
        Button({
          text: 'Eliminar widget',
          variant: 'outlined',
          color: colors.dangerStrong,
          fullWidth: true,
          disabled: !current,
          onPress: deleteSelected
        })
      ]
    })
  });
};
