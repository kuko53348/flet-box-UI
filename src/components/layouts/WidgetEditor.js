import { Accordion, Button, Card, Chip, Column, Container, Dropdown, Icon, Input, Modal, Row, Text, colors, getVars, interpolate, saveRam, useState, goTo, openDrawer, closeDrawer, SnackBar, Slider, ButtonGroup } from 'flet-box';
import { WIDGET_PROPS } from '../../database/widgetProps.js';
import { t } from '../../database/i18n.js';
import { editablePropsFor } from '../../database/widgetEditorProps.js';
import { canEditContent, findNode, reusableComponentFields, resolveWidgetName, duplicateNode, createNode } from '../../database/widgetPreview.js';
import { recordUndo, undo as historyUndo, redo as historyRedo } from '../../database/projects/history.js';
import { getActiveScreenLayout, getContentTargetId, getProjectComponents, getProjectDatasets, getScreens, SCREEN_SELECTION_ID, setContentTarget, updateActiveScreenLayout } from '../../database/projects/index.js';
import { PropControl, insertTokenIntoField } from '../PropControl.js';
import { LayoutEditor, layoutSelection } from '../editors/LayoutEditor.js';
import { PositionEditor, positionSelection } from '../editors/PositionEditor.js';
import { rememberInspector, restoreInspector } from './inspectorScroll.js';
import { confirmAction } from './ConfirmDialog.js';

const GROUP_LABELS = {
  Position: 'Posición', Size: 'Tamaño', Constraints: 'Restricciones', Spacing: 'Espaciado',
  Flex: 'Flex', Alignment: 'Alineación', Overflow: 'Desbordamiento', Background: 'Fondo',
  Borders: 'Bordes', 'Border Radius': 'Esquinas', Shadows: 'Sombras', Effects: 'Efectos',
  Visibility: 'Visibilidad', Interactions: 'Interacciones', Navigation: 'Navegación',
  Content: 'Contenido', Data: 'Datos', Binding: 'Vinculación', Typography: 'Tipografía',
  Icons: 'Iconos', Images: 'Imágenes', Transform: 'Transformación', Animation: 'Animación',
  Identity: 'Identidad', Accessibility: 'Accesibilidad', Custom: 'Personalizadas', Advanced: 'Avanzado'
};
// La pantalla es un Column como cualquier otro: el inspector le enseña sus
// props de superficie SIN tener que buscarlas (fondo, imagen, bordes, radio,
// opacidad, desbordamiento, alineación). Solo quedan fuera las de identidad
// (id/clase), las de tamaño (la raíz siempre ocupa el teléfono) y las de
// flujo interno (flex, alignSelf), que romperían la simulación del marco.
const SCREEN_PROP_NAMES = new Set([
  'padding', 'gap', 'flexDirection', 'alignItems', 'justifyContent', 'alignContent', 'overflow',
  'backgroundColor', 'bgColor', 'bgImage', 'bgBlur', 'blur', 'backdropBlur', 'bgSize', 'bgPosition', 'bgRepeat',
  'border', 'borderColor', 'borderWidth', 'borderRadius', 'opacity', 'color'
]);
let inspectorQuery = '';

const propSearchText = (prop) => [
  prop.name,
  ...(prop.aliases || []),
  prop.type,
  prop.section,
  prop.category,
  prop.group
].join(' ').toLowerCase();

const SelectedWidget = (current, propCount) => {
  const actionCount = Array.isArray(current?.props?._actions)
    ? current.props._actions.length
    : current?.props?._action ? 1 : 0;
  return Card({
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
            text: current ? (current.isScreen ? t('screenWord') : current.name) : t('noSelection'),
            size: 16,
            weight: 'bold',
            color: colors.text
          }),
          Text({
            text: current
              ? current.isScreen
                ? t('weEditableProps')('Screen', propCount)
                : t('weEditableProps')(current.type || resolveWidgetName(current.name), propCount)
              : t('dropWidgetHint'),
            size: 12,
            color: colors.textSecondary
          })
        ]
      }),
      // El acceso contextual: cada widget tiene eventos, y esta es la puerta
      // desde el propio inspector (el drawer derecho) a su gestor.
      Button({
        text: current && !current.isScreen && actionCount ? `${t('events')} (${actionCount})` : t('events'),
        iconLeft: 'bolt',
        variant: 'outlined',
        size: 'small',
        disabled: !current || current.isScreen,
        onPress: () => goTo('/events')
      })
    ]
  })
});
};

const GROUP_KEYS = {
  'Posición': 'wePosition', 'Tamaño': 'weSize', 'Restricciones': 'weConstraints', 'Espaciado': 'weSpacing',
  'Flex': 'weFlex', 'Alineación': 'weAlignment', 'Desbordamiento': 'weOverflow', 'Fondo': 'weBackground',
  'Bordes': 'weBorders', 'Esquinas': 'weCorners', 'Sombras': 'weShadows', 'Efectos': 'weEffects',
  'Visibilidad': 'weVisibility', 'Interacciones': 'weInteractions', 'Navegación': 'navigation',
  'Contenido': 'weContent', 'Datos': 'weDataGroup', 'Vinculación': 'weBinding', 'Tipografía': 'weTypography',
  'Iconos': 'weIcons', 'Imágenes': 'weImages', 'Transformación': 'weTransform', 'Animación': 'weAnimation',
  'Identidad': 'weIdentity', 'Accesibilidad': 'weAccessibility', 'Personalizadas': 'weCustomProps', 'Avanzado': 'weAdvanced',
  'Distribución': 'weDistribution', 'Frecuentes': 'weFrequent', 'Repetición': 'weRepeat',
  'Props del componente': 'weComponentProps', 'Estilo': 'weStyle', 'Posicionamiento': 'wePositioning', 'Comportamiento': 'weBehavior',
  'Visual': 'weVisual', 'Pantalla': 'screenWord'
};
const trGroup = ( /** @type {string} */label) => (GROUP_KEYS[label] ? t(GROUP_KEYS[label]) : label);

// El shell se repinta entero en cada edicion y las tarjetas nacian siempre
// cerradas: tocar cualquier control echaba al usuario de la seccion que
// estaba usando. Las abiertas se recuerdan por titulo y renacen abiertas;
// "Categorias" usa la misma memoria (su boton la cierra a proposito).
// Frecuentes, Datos, Estilo, Posicionamiento y Distribución nacen abiertas:
// son las que se usan siempre (la alineación, con flex-start/flex-start por
// defecto, es lo primero que se toca en un lienzo); el resto se abre al
// pulsar su cabecera.
const openPropertyCards = new Set(['Frecuentes', 'Datos', 'Estilo', 'Posicionamiento', 'Distribución']);
// Every card title ever built, so "Expandir todo" can open the whole
// inspector at once (the early Studio showed every editor at once;
// the focused redesign collapsed them into cards).
const allPropertyCardTitles = new Set();
// Borradores sin aplicar del campo de fuente del repeat, por nodo:
// sobreviven a los repintados del panel sin escribir estado.
const repeatDrafts = new Map();
// Borradores del nombre de un overlay (Modal/BottomSheet): mismo patrón, el
// nombre se reconoce luego en la lista de destinos de los eventos.
const overlayNameDrafts = new Map();
const repeatCommitTimers = new Map();
// Modal de tokens: los campos de texto avisan por evento y este único
// listener (registrado una vez) abre el selector como un singleton
// imperativo, igual que CodeModal maneja el suyo.
let tokenPickerModal = null;
let tokenPickerListenerRegistered = false;
const ensureTokenPickerListener = () => {
  if (tokenPickerListenerRegistered || typeof window === 'undefined') return;
  tokenPickerListenerRegistered = true;
  window.addEventListener('fb:open-token-picker', (event) => {
    const detail = /** @type {any} */ (event).detail || {};
    const fieldKey = detail.fieldKey || '';
    const tokens = Array.isArray(detail.tokens) ? detail.tokens : [];
    const close = () => saveRam('builder.tokenPicker', null);
    const sections = /** @type {any[]} */ ([
      ['Iteración', ( /** @type {any} */t) => /^(item|nested|subnested|index|number|nestedIndex|nestedNumber|subnestedIndex|subnestedNumber)(\.|$)/.test(t)],
      ['Variables', ( /** @type {any} */t) => t.startsWith('vars.')],
      ['Datasets', ( /** @type {any} */t) => t.startsWith('datasets.')],
      ['Otros', ( /** @type {any} */t) => !/^(item|nested|subnested|index|number|nestedIndex|nestedNumber|subnestedIndex|subnestedNumber)(\.|$)/.test(t) && !t.startsWith('vars.') && !t.startsWith('datasets.')]
    ]);
    const content = Column({
      gap: 12,
      width: '100%',
      maxHeight: '60vh',
      overflowY: 'auto',
      children: sections.map(([label, test]) => {
        const groupTokens = tokens.filter(test);
        return groupTokens.length ? Column({
          gap: 4,
          alignItems: 'stretch',
          width: '100%',
          children: [
            Text({ text: label, size: 12, weight: '600', color: colors.textSecondary }),
            ...groupTokens.map(( /** @type {any} */token) => Button( /** @type {any} */ ({
              text: token,
              variant: 'text',
              justifyContent: 'flex-start',
              fullWidth: true,
              height: 40,
              onPress: () => {
                insertTokenIntoField(fieldKey, token);
                tokenPickerModal?.close();
              }
            })))
          ]
        }) : null;
      }).filter(Boolean)
    });
    if (!tokenPickerModal) {
      tokenPickerModal = Modal({
        title: 'Elige una variable',
        content,
        showCloseButton: true,
        closeOnOverlayClick: true,
        closeOnEsc: true,
        width: 420,
        maxWidth: '92vw',
        maxHeight: '85vh',
        padding: 16,
        borderRadius: 16,
        onClose: close
      });
    } else {
      tokenPickerModal.updateContent(content);
    }
    saveRam('builder.tokenPicker', { fieldKey });
    tokenPickerModal.open();
  });
};

const PropertyCard = (title, count, children) => {
  allPropertyCardTitles.add(title);
  return Accordion({
  title: `${trGroup(title)} (${count})`,
  expanded: openPropertyCards.has(title),
  onPress: (expanded) => {
    if (expanded) openPropertyCards.add(title);
    else openPropertyCards.delete (title);
  },
  variant: 'outlined',
  borderRadius: 16,
        borderColor: colors.border,
  bgColor: colors.card,
  titleColor: colors.text,
  titleSize: 14,
  titleWeight: '600',
  titlePadding: '10px 12px',
  contentPadding: '0 12px 12px',
  iconColor: colors.textSecondary,
  children: Column({ gap: 12, alignItems: 'stretch', children })
  });
};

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

  const removeById = (nodes, id) =>
    (nodes || [])
      .filter(item => item.id !== id)
      .map(item => ({ ...item, children: removeById(item.children || [], id) }));

  return Button({
    icon: 'delete',
    'aria-label': t('weDeleteWidget'),
    variant: 'text',
    width: 40,
    height: 40,
    padding: 0,
    borderRadius: '16px 20px 20px 16px',
    color: colors.dangerStrong,
    disabled: !selectedId || selectedId === SCREEN_SELECTION_ID,
    onPress: () => {
      if (!selectedId || selectedId === SCREEN_SELECTION_ID) return;
      confirmAction({
        key: 'delete-widget',
        title: t('weDeleteWidget'),
        message: t('weDeleteConfirm'),
        confirmText: 'Eliminar',
        cancelText: 'Cancelar',
        variant: 'danger',
        onConfirm: () => {
          const id = String(selected.valueOf() || '');
          if (!id || id === SCREEN_SELECTION_ID) return;
          setItems(previous => {
            const base = Array.isArray(previous) ? previous : [];
            recordUndo(base);
            return removeById(base, id);
          });
          // Si se borra el widget cuyo contenido estaba aislado (o un padre
          // suyo), el lienzo vuelve a la pantalla completa en vez de quedarse
          // apuntando a un nodo inexistente.
          const target = getContentTargetId();
          const baseNow = /** @type {any[]} */ (Array.isArray(items.valueOf()) ? items.valueOf() : []);
          if (target && !findNode(removeById(baseNow, id), target)) setContentTarget('');
          setSelected(null);
        }
      });
    }
  });
};

const useHistoryApply = () => {
  const [, setItems] = useState('builder.canvas', []);
  return ( /** @type {any} */fn) => setItems( /** @type {any} */ ((previous) => {
    const result = fn(Array.isArray(previous) ? previous : []);
    return result ? result.value : (Array.isArray(previous) ? previous : []);
  }));
};

export const WidgetEditorUndoAction = () => {
  const apply = useHistoryApply();
  return Button({ icon: 'undo', 'aria-label': t('weUndo'), variant: 'text', height: 40, width: 40, padding: 0, borderRadius: 8, onPress: () => apply(historyUndo) });
};

export const WidgetEditorRedoAction = () => {
  const apply = useHistoryApply();
  return Button({ icon: 'redo', 'aria-label': t('weRedo'), variant: 'text', height: 40, width: 40, padding: 0, borderRadius: '16px 20px 20px 16px', onPress: () => apply(historyRedo) });
};

export const WidgetEditorUndoRedoAction = () => Row({
  gap: 4,
  children: [WidgetEditorUndoAction(), WidgetEditorRedoAction()]
});

export const WidgetEditorDuplicateAction = () => {
  const [selected] = useState('builder.selected', null);
  const [, setItems] = useState('builder.canvas', []);
  const selectedId = String(selected.valueOf() || '');
  return Button({
    icon: 'content_copy',
    'aria-label': t('weDuplicateWidget'),
    variant: 'text',
    width: 40,
    height: 40,
    padding: 0,
    borderRadius: '20px 16px 16px 20px',
    disabled: !selectedId || selectedId === SCREEN_SELECTION_ID,
    onPress: () => {
      const id = String(selected.valueOf() || '');
      if (!id || id === SCREEN_SELECTION_ID) return;
      setItems(previous => {
        const base = Array.isArray(previous) ? previous : [];
        recordUndo(base);
        return duplicateNode(base, id);
      });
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
  // Tokens que los campos de texto pueden insertar con un clic: los de la
  // iteración cuando el nodo vive dentro de un repeat ({{item.name}} lee
  // la entrada actual), las variables con el primer elemento expandido
  // ({{vars.pokemon.results.0.name}}) y los datasets del proyecto.
  const datasetScopeForTokens = Object.fromEntries(
    getProjectDatasets().map((entry) => [entry.name, { keys: entry.keys || [], rows: entry.rows || [] }])
  );
  const findRepeatsFor = ( /** @type {any} */nodes, /** @type {any} */id, /** @type {any} */inherited = []) => {
    for (const node of nodes || []) {
      const chain = node?.props?.repeat ? [...inherited, node.props.repeat] : inherited;
      if (node?.id === id) return chain;
      const found = findRepeatsFor(node?.children, id, chain);
      if (found) return found;
    }
    return null;
  };
  // Bucles anidados como for x / for y in x / for d in y: la cadena va de
  // fuera a dentro; los nombres salen del nivel más interno hacia fuera
  // (item, nested, subnested), cada uno con su index/number.
  const repeatChain = current && !current.isScreen ? (findRepeatsFor(list, current.id) || []) : [];
  const iterationTokens = [];
  if (repeatChain.length) {
    let chainScope = { datasets: datasetScopeForTokens };
    const levelFirstEntries = repeatChain.map((source) => {
      const resolved = typeof source === 'string'
        ? interpolate(source, chainScope)
        : source;
      const first = Array.isArray(resolved) ? resolved[0] : resolved;
      chainScope = { ...chainScope, item: first };
      return first;
    });
    const ENTRY_NAMES = ['item', 'nested', 'subnested'];
    const INDEX_NAMES = ['index', 'nestedIndex', 'subnestedIndex'];
    const NUMBER_NAMES = ['number', 'nestedNumber', 'subnestedNumber'];
    [...levelFirstEntries].reverse().forEach((first, level) => {
      const entryName = ENTRY_NAMES[level];
      if (!entryName) return;
      iterationTokens.push(entryName);
      if (first && typeof first === 'object') {
        iterationTokens.push(...Object.keys(first).slice(0, 5).map((key) => `${entryName}.${key}`));
      }
      iterationTokens.push(INDEX_NAMES[level], NUMBER_NAMES[level]);
    });
  }
  const flattenVarTokens = ( /** @type {any} */value, /** @type {any} */prefix = 'vars', /** @type {any} */depth = 0, /** @type {any} */out = []) => {
    if (out.length >= 8 || depth > 3) return out;
    if (Array.isArray(value)) {
      out.push(prefix);
      const first = value[0];
      if (first && typeof first === 'object') {
        for (const key of Object.keys(first).slice(0, 4)) out.push(`${prefix}.0.${key}`);
      }
      return out;
    }
    if (value && typeof value === 'object') {
      for (const [key, entry] of Object.entries(value)) flattenVarTokens(entry, `${prefix}.${key}`, depth + 1, out);
      return out;
    }
    out.push(prefix);
    return out;
  };
  const textTokens = [
    ...iterationTokens,
    ...flattenVarTokens(getVars()),
    ...getProjectDatasets().flatMap((entry) => [
      `datasets.${entry.name}.rows`,
      ...(entry.keys || []).slice(0, 3).map((key) => `datasets.${entry.name}.rows.0.${key}`)
    ])
  ].slice(0, 10);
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
  if (!isScreenSelected) {
    for (const prop of visibleDescriptors) {
      if (prop.name === 'width' || prop.name === 'height') consumed.add(prop.name);
    }
  }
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
        const patched = { ...item, props: { ...nextProps, ...patch } };
        // Stepper: editing the steps creates/removes their content panes.
        if ((patched.type || patched.name) === 'Stepper' && Array.isArray(patch.steps)) {
          const kids = [...(patched.children || [])];
          while (kids.length < patch.steps.length) {
            const step = patch.steps[kids.length];
            const label = typeof step === 'string' ? step : step?.label || step?.text || `Paso ${kids.length + 1}`;
            const pane = createNode({ name: 'Text', icon: 'text_fields' });
            pane.props = { ...pane.props, text: String(label) };
            kids.push(pane);
          }
          patched.children = kids.slice(0, patch.steps.length);
        }
        // Tabs: editing the tab labels creates/removes panes to match.
        if ((patched.type || patched.name) === 'Tabs' && Array.isArray(patch.tabs)) {
          const kids = [...(patched.children || [])];
          while (kids.length < patch.tabs.length) {
            const tab = patch.tabs[kids.length];
            const label = typeof tab === 'string' ? tab : tab?.label || tab?.text || `Pestaña ${kids.length + 1}`;
            const pane = createNode({ name: 'Text', icon: 'text_fields' });
            pane.props = { ...pane.props, text: String(label) };
            kids.push(pane);
          }
          patched.children = kids.slice(0, patch.tabs.length);
        }
        return patched;
      }
      return { ...item, children: patchSelected(item.children || []) };
    });
    setItems(previous => {
      const base = Array.isArray(previous) ? previous : [];
      recordUndo(base);
      return patchSelected(base);
    });
    restoreInspector();
  };

  // FASE 2 — Undo/Redo sobre el canvas.
  const undo = () => {
    const current = list;
    setItems(previous => {
      const result = historyUndo(Array.isArray(previous) ? previous : (current || []));
      return result ? result.value : (Array.isArray(previous) ? previous : []);
    });
  };
  const redo = () => {
    setItems(previous => {
      const result = historyRedo(Array.isArray(previous) ? previous : []);
      return result ? result.value : (Array.isArray(previous) ? previous : []);
    });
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
        tokens: textTokens,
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
      const isFieldImageSrc = (field.widgetName === 'Image' && field.prop.name === 'src') || field.prop.name === 'bgImage';
      const wrappedElement = isFieldImageSrc ? Column({
        gap: 8,
        children: [
          element,
          Button({
            text: t('imageGalleryOpen'),
            iconLeft: 'photo_library',
            variant: 'outlined',
            fullWidth: true,
            onPress: () => {
              saveRam('builder.imageGalleryTarget', { nodeId: current.id, fieldPath: field.path });
              goTo('/images');
            }
          })
        ]
      }) : element;
      return { element: wrappedElement, searchText: `${field.label} ${field.key} ${reusableDefinition.name} ${field.prop.category} ${field.prop.group}`.toLowerCase(), category: field.prop.category };
    });
    const componentCard = PropertyCard('Props del componente', rows.length, rows.map((row) => row.element));
    controlRows.push(...rows);
    cards.push({ element: componentCard, category: 'Data', rows });
  }
  const positioningCards = [];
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
    positioningCards.push({ element: positionCard, category: 'Layout', rows: [positionRow] });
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
    positioningCards.push({ element: layoutCard, category: 'Layout', rows: [layoutRow] });
  }
  // Secciones canónicas del inspector (como un editor de diseño): los
  // grupos técnicos de cada prop se agrupan en Estilo (fondo, bordes,
  // radios, sombra, color), Posicionamiento (posición, tamaño,
  // espaciado, flex, alineación, desbordamiento, transform), Tipografía,
  // Contenido, Interacción, Datos, Visibilidad, Animación y Avanzado.
  // Repetición y Tamaño ya viven arriba como tarjetas propias.
  const SECTION_BY_GROUP = {
    Background: 'Estilo', Borders: 'Estilo', 'Border Radius': 'Estilo', Shadows: 'Estilo', Effects: 'Estilo',
    Position: 'Posicionamiento', Size: 'Posicionamiento', Constraints: 'Posicionamiento', Spacing: 'Posicionamiento',
    Flex: 'Posicionamiento', Alignment: 'Posicionamiento', Overflow: 'Posicionamiento', Transform: 'Posicionamiento',
    Typography: 'Tipografía',
    Content: 'Contenido', Images: 'Contenido', Icons: 'Contenido',
    Interactions: 'Interacciones', Navigation: 'Interacciones',
    Data: 'Datos', Binding: 'Datos',
    Visibility: 'Visibilidad',
    Animation: 'Animación',
    Identity: 'Avanzado', Accessibility: 'Avanzado', Custom: 'Avanzado', Advanced: 'Avanzado'
  };
  const SECTION_ORDER = ['Datos', 'Estilo', 'Posicionamiento', 'Tipografía', 'Contenido', 'Interacciones', 'Visibilidad', 'Animación', 'Avanzado'];
  // La tarjeta Datos es EL CRUD de datos del widget: listas, filas y los
  // textos/fuentes principales viven siempre ahí, sin importar el grupo
  // técnico del descriptor (Custom/Content caían en Avanzado/Contenido).
  const DATA_PROP_NAMES = new Set([
    'text', 'title', 'subtitle', 'description', 'label', 'value', 'message', 'caption',
    'name', 'src', 'poster', 'code', 'source', 'content', 'centerContent',
    'items', 'options', 'tabs', 'badges', 'data', 'rows', 'columns', 'steps',
    'nodes', 'series', 'labels', 'markers', 'polylines', 'marks', 'accents',
    'defaultColors', 'areaGradientColors', 'expandedNodes', 'acceptGroups',
    'animations', 'actions', 'icon', 'iconLeft', 'iconRight', 'alt',
    'checked', 'selected', 'totalItems', 'pageSize', 'currentPage'
  ]);
  const sectionOf = ( /** @type {any} */prop) => {
    if (DATA_PROP_NAMES.has(prop.name)) return 'Datos';
    if (prop.kind === 'json' && Array.isArray(current?.props?.[prop.name])) return 'Datos';
    return SECTION_BY_GROUP[prop.group] || 'Avanzado';
  };
  const groups = SECTION_ORDER
    .map(section => [section, groupedDescriptors.filter(prop => sectionOf(prop) === section)])
    .filter(([, props]) => props.length);

  // Editor de contenido: un Carousel, Tabs, Stepper, Modal, Accordion… no se
  // rellena cómodamente soltando dentro en el lienzo (la diapositiva/panel es
  // diminuta). Este botón convierte su slot en un lienzo en blanco a tamaño
  // completo: se suelta ahí todo el contenido y «Listo» vuelve con el widget
  // ya sabiendo lo que tiene dentro.
  const contentEditorRow = current && !current.isScreen && !current.isScreen && !current.componentId
    && canEditContent(current.type || current.name)
    ? {
      element: Container({
        id: 'content-editor-action',
        width: '100%',
        padding: 12,
        borderRadius: 12,
        bgColor: colors.primaryBg,
        border: `1px solid ${colors.primary}`,
        child: Column({
          gap: 8,
          alignItems: 'stretch',
          children: [
            Button({
              text: t('weEditContent'),
              iconLeft: 'dashboard_customize',
              variant: 'filled',
              fullWidth: true,
              onPress: () => {
                setContentTarget(String(current.id));
                // En móvil el drawer taparía el lienzo que se acaba de abrir.
                closeDrawer();
                goTo('/home');
              }
            }),
            Text({
              text: t('weEditContentHint'),
              size: 12,
              color: colors.textSecondary
            })
          ]
        })
      }),
      searchText: 'content children slot carousel tabs stepper modal contenido lienzo',
      category: 'Layout'
    }
    : null;
  // Nombre del overlay (Modal/BottomSheet): en Eventos, Abrir/Cerrar lista
  // los overlays por este nombre («modal menú») en vez de por su título o id.
  // Borrador local con commit al salir del campo, como la fuente del repeat:
  // teclear no repinta el panel ni pierde el foco.
  const overlayNameRow = current && !current.isScreen && ['Modal', 'BottomSheet', 'AlertDialog', 'SnackBar'].includes(String(current.type || current.name || ''))
    ? (() => {
      const commitOverlayName = (value) => {
        overlayNameDrafts.delete (current.id);
        updateProps({ _overlayName: String(value || '').trim() }, { name: '_overlayName' });
      };
      return {
        element: Input({
          id: `overlay-name-${current.id}`,
          label: t('weOverlayName'),
          placeholder: 'modal menú',
          value: overlayNameDrafts.get(current.id) ?? current.props?._overlayName ?? '',
          fullWidth: true,
          onChange: (value) => { overlayNameDrafts.set(current.id, String(value || '')); },
          onEnter: (value) => commitOverlayName(value),
          onBlur: () => commitOverlayName(overlayNameDrafts.get(current.id) ?? current.props?._overlayName ?? '')
        }),
        searchText: 'overlay name nombre modal ventana sheet',
        category: 'Data'
      };
    })()
    : null;
  const datosLeadRows = [overlayNameRow, contentEditorRow].filter(Boolean);

  // FASE 2 — "Frecuentes" al tope: 4-5 props más usadas del widget.
  const FREQUENT_PROPS = new Set([
    'text', 'value', 'title', 'label', 'name',
    'size', 'color', 'weight', 'align', 'textAlign', 'verticalAlign',
    'backgroundColor', 'bgColor', 'padding', 'width', 'height', 'gap',
    'borderRadius', 'borderColor', 'borderWidth'
  ]);
  const frequent = groupedDescriptors.filter(prop => FREQUENT_PROPS.has(prop.name)).slice(0, 8);
  if (frequent.length) {
    const currentProps = current?.props || {};
    const rows = frequent.map((prop) => {
      const pairedProp = prop.pair ? allDescriptors.find(item => item.name === prop.pair) : null;
      const element = Container({
        id: `frequent-${prop.name}`,
        width: '100%',
        overflow: 'visible',
        flexShrink: 0,
        'aria-label': `${prop.name} property (frecuente)`,
        child: PropControl({
          widgetName,
          stateKey: `builder.${current?.id || 'none'}.frequent.${prop.name}`,
          prop,
          value: prop.kind === 'box'
            ? readBoxValues(currentProps, prop, allDescriptors)
            : readPropValue(currentProps, prop),
          pairedProp,
          pairValue: pairedProp ? readPropValue(currentProps, pairedProp) : null,
          tokens: textTokens,
          allProps: currentProps,
          onEdit: (patch, editedProp = prop) => updateProps(patch, editedProp)
        })
      });
      const row = { element, searchText: propSearchText(prop), category: prop.category };
      controlRows.push(row);
      return row;
    });
    const element = PropertyCard('Frecuentes', rows.length, rows.map(row => row.element));
    cards.push({ element, category: 'All', rows });
    // mostrar "Frecuentes" arriba de las categorías
    cards.unshift(cards.pop());
  }

  for (const [group, props] of groups) {
    if (group === 'Posicionamiento') cards.push(...positioningCards);
    const rows = props.map((prop) => {
      const currentProps = current?.props || {};
      const pairedProp = prop.pair ? allDescriptors.find(item => item.name === prop.pair) : null;
      const control = PropControl({
        widgetName,
        stateKey: `builder.${current?.id || 'none'}.${prop.name}`,
        prop,
        value: prop.kind === 'box'
          ? readBoxValues(currentProps, prop, allDescriptors)
          : readPropValue(currentProps, prop),
        pairedProp,
        pairValue: pairedProp ? readPropValue(currentProps, pairedProp) : null,
        tokens: textTokens,
        allProps: currentProps,
        onEdit: (patch, editedProp = prop) => updateProps(patch, editedProp)
      });
      // El src de Video/Audio es un enlace (archivo, YouTube en Video):
      // se escribe a mano en su campo; la galería de imágenes no aplica.
      const isImageSrc = (widgetName === 'Image' && prop.name === 'src')
        || prop.name === 'bgImage'
        || (widgetName === 'Video' && prop.name === 'poster');
      const element = Container({
        id: `property-${prop.name}`,
        width: '100%',
        overflow: 'visible',
        flexShrink: 0,
        'aria-label': pairedProp ? `${prop.name} ${pairedProp.name} properties` : `${prop.name} property`,
        child: isImageSrc ? Column({
          gap: 8,
          children: [
            control,
            Button({
              text: t('imageGalleryOpen'),
              iconLeft: 'photo_library',
              variant: 'outlined',
              fullWidth: true,
              onPress: () => {
                saveRam('builder.imageGalleryTarget', { nodeId: current.id, prop: prop.name });
                goTo('/images');
              }
            })
          ]
        }) : control
      });
      const row = {
        element,
        searchText: pairedProp ? `${propSearchText(prop)} ${propSearchText(pairedProp)}` : propSearchText(prop),
        category: prop.category
      };
      controlRows.push(row);
      return row;
    });
    // La acción de abrir el lienzo de contenido vive arriba de Datos: es la
    // primera cosa que se busca al querer meter algo dentro del widget.
    const dataRows = group === 'Datos' ? [...datosLeadRows, ...rows] : rows;
    if (group === 'Datos') controlRows.push(...datosLeadRows);
    const element = PropertyCard(GROUP_LABELS[group] || group, dataRows.length, dataRows.map(row => row.element));
    cards.push({ element, category: props[0].category, rows: dataRows });
  }
  if (positioningCards.length && !groups.some(([group]) => group === 'Posicionamiento')) {
    cards.push(...positioningCards);
  }
  // Widgets sin datos (Card, Container, Accordion…) igual necesitan la
  // tarjeta Datos: es el acceso a su contenido.
  if (datosLeadRows.length && !groups.some(([group]) => group === 'Datos')) {
    controlRows.push(...datosLeadRows);
    cards.unshift({
      element: PropertyCard('Datos', datosLeadRows.length, datosLeadRows.map(row => row.element)),
      category: 'Layout',
      rows: datosLeadRows
    });
  }



  const noResults = Text({
    text: current ? t('weNoMatch') : t('selectWidgetHint'),
    size: 12,
    color: colors.textSecondary
  });

  const applyFilter = () => {
    const term = inspectorQuery.trim().toLowerCase();
    let visible = 0;
    for (const row of controlRows) {
      const matches = !term || row.searchText.includes(term);
      row.element.style.display = matches ? 'flex' : 'none';
      if (matches) visible++;
    }
    for (const card of cards) {
      const cardVisible = card.rows.some(row => row.element.style.display !== 'none');
      card.element.style.display = cardVisible ? 'flex' : 'none';
      // Buscar abre la tarjeta donde vive la prop: sin esto, el resultado
      // quedaba escondido tras un acordeón cerrado y parecía que no existe.
      if (term && cardVisible && typeof card.element.update === 'function') {
        card.element.update({ expanded: true });
      }
    }
    noResults.style.display = visible ? 'none' : 'block';
  };


  // Repetición: un nodo se dibuja una vez por entrada de la lista y dentro
  // puede usar {{item}}, {{index}} y {{number}}. Sin este control la función
  // existía pero había que escribir la prop a mano.
  const repeatValue = String(current?.props?.repeat || '');
  // Las fuentes de una repetición son las mismas que ve el editor de eventos:
  // variables vivas y datasets guardados. Y si ya hay una fuente elegida, sus
  // claves son lo que el usuario puede leer dentro ({{item.name}}, …).
  const flattenSources = (value, prefix = 'vars', depth = 0, out = []) => {
    if (out.length >= 18 || depth > 4) return out;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [key, entry] of Object.entries(value)) flattenSources(entry, `${prefix}.${key}`, depth + 1, out);
      return out;
    }
    if (Array.isArray(value)) {
      out.push(`${prefix} (${value.length} item(s))`);
      return out;
    }
    out.push(prefix);
    return out;
  };
  const datasetScope = Object.fromEntries(
    getProjectDatasets().map((entry) => [entry.name, { keys: entry.keys || [], rows: entry.rows || [] }]),
  );
  const repeatSources = [
    ...flattenSources(getVars()),
    ...getProjectDatasets().flatMap((entry) => [
      `datasets.${entry.name}.rows (${entry.rows.length} fila(s))`,
      ...(entry.keys || []).slice(0, 4).map((key) => `datasets.${entry.name}.rows.0.${key}`),
    ]),
  ].slice(0, 20);
  const repeatData = repeatValue ? interpolate(repeatValue, { datasets: datasetScope }) : null;
  const repeatSample = Array.isArray(repeatData) ? repeatData[0] : repeatData;
  const repeatFields = repeatSample && typeof repeatSample === 'object'
    ? ['item', ...Object.keys(repeatSample).map((key) => `item.${key}`), 'index', 'number']
    : repeatValue
      ? ['item', 'index', 'number']
      : [];
  // La fuente se teclea como borrador LOCAL (sin estado): teclear no
  // escribe en Ram, así que ningún repintado por tecla resucita valores
  // viejos ni pierde el foco a mitad del token. Se aplica al salir del
  // campo o con Enter, como el editor de Datasets. El borrador vive en
  // un mapa del módulo para sobrevivir a los repintados del panel: si
  // el campo se recrea a mitad de edición, renace con lo tecleado (y lo
  // borrado sigue borrado), no con el último valor aplicado.
  let repeatDraftText = repeatDrafts.get(current?.id) ?? repeatValue;
  const commitRepeat = ( /** @type {any} */value) => {
    const pendingTimer = repeatCommitTimers.get(current?.id);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      repeatCommitTimers.delete (current?.id);
    }
    repeatDrafts.delete (current?.id);
    updateProps({ repeat: String(value || '') }, { name: 'repeat' });
  };
  // Commit por debounce además de blur/Enter: el blur de un campo cuyo
  // panel se repinta a mitad de edición no siempre llega, y el token
  // tecleado no debe depender de que el evento se dispare.
  const scheduleRepeatCommit = () => {
    const pendingTimer = repeatCommitTimers.get(current?.id);
    if (pendingTimer) clearTimeout(pendingTimer);
    repeatCommitTimers.set(current?.id, setTimeout(() => {
      commitRepeat(repeatDrafts.get(current?.id) ?? repeatDraftText);
    }, 500));
  };
  const [repeatPaused, setRepeatPaused] = useState(`builder.${current?.id || 'none'}.repeatPaused`, true);
  const [repeatVersion, setRepeatVersion] = useState('builder.repeatVersion', 0);
  const [expandVersion, setExpandVersion] = useState('builder.inspectorExpandVersion', 0);
  void expandVersion.valueOf();
  ensureTokenPickerListener();
  const repeatCard = current && !current.isScreen
    ? PropertyCard('Repetición', 1, [
      Input({
        id: 'repeat-source',
        label: t('weRepeatOn'),
        placeholder: '{{vars.lista}}',
        value: repeatDraftText,
        onChange: (value) => { repeatDraftText = String(value || ''); repeatDrafts.set(current?.id, repeatDraftText); scheduleRepeatCommit(); },
        onEnter: (value) => commitRepeat(value),
        onBlur: () => commitRepeat(repeatDraftText),
        fullWidth: true
      }),
      Button({
        text: repeatPaused.valueOf() ? 'Reanudar iteración' : 'Pausar iteración para editar',
        iconLeft: repeatPaused.valueOf() ? 'play_arrow' : 'pause',
        variant: repeatPaused.valueOf() ? 'filled' : 'outlined',
        size: 'small',
        onPress: () => {
          setRepeatPaused(!repeatPaused.valueOf());
          setRepeatVersion((Number(repeatVersion.valueOf()) || 0) + 1);
        }
      }),
      ...(repeatPaused.valueOf() && Array.isArray(repeatData)
        ? [Text({
            text: `Iteración pausada: en el lienzo se muestra 1 de ${repeatData.length} (la vista previa y la app llevan todos)`,
            size: 12,
            color: colors.textSecondary
          })]
        : []),
      Text({
        text: t('weRepeatHint'),
        size: 12,
        color: colors.textSecondary
      }),
      ...(repeatSources.length
        ? [
          Text({ text: t('weFonts'), size: 12, color: colors.textSecondary }),
          Row({
            gap: 8,
            wrap: true,
            children: repeatSources.map((source) => {
              // El texto del chip es la ruta sin su valor entre paréntesis.
              const path = source.replace(/\s*\(.*\)$/, '');
              return Chip({
                label: source,
                size: 10,
                onPress: () => commitRepeat(`{{${path}}}`)
              });
            })
          })
        ]
        : []),
      ...(repeatFields.length
        ? [
          Text({
            text: `Dentro puedes usar: ${repeatFields.map((field) => `{{${field}}}`).join(' · ')}`,
            size: 12,
            color: colors.textSecondary
          })
        ]
        : [])
    ])
    : null;

  // Tamaño como en los editores de diseño (M3E): slider con valor y
  // presets unidos por dimensión. Se escribe en las props planas.
  const currentWidth = String(current?.props?.width ?? '');
  const currentHeight = Number(current?.props?.height);
  const widthSliderValue = Number.parseFloat(currentWidth) || 120;
  const heightSliderValue = Number.isFinite(currentHeight) && currentHeight > 0 ? currentHeight : 44;
  const widthChipLabel = currentWidth && currentWidth !== 'auto' && currentWidth !== '50%' && currentWidth !== '' && currentWidth !== '100%' ? currentWidth : String(Math.round(widthSliderValue));
  const widthChipText = Text({ text: widthChipLabel, size: 12, color: colors.text });
  const heightChipText = Text({ text: String(Math.round(heightSliderValue)), size: 12, color: colors.text });
  const valueChip = ( /** @type {any} */label) => Container({
    padding: '4px 12px',
    bgColor: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: 999,
    child: label
  });
  // El slider no escribe en cada movimiento: cada escritura repinta el shell
  // entero y el arrastre se cortaba al primer paso (el nodo bajo el cursor
  // desaparecía). Mover solo actualiza el chip; el valor se guarda al soltar.
  // El Slider también anuncia el fin con el teclado, y un clic sin mover no
  // lo anuncia: por eso el alta vive en el primer movimiento y el alta se
  // cobra una sola vez, venga de donde venga primero.
  /** @type {any} */
  let pendingSize = null;
  let sizeReleaseListening = false;
  let sizeJustCommitted = false;
  const commitPendingSize = () => {
    if (!pendingSize) return;
    const pending = pendingSize;
    pendingSize = null;
    sizeJustCommitted = true;
    sizeReleaseListening = false;
    document.removeEventListener('mouseup', commitPendingSize);
    document.removeEventListener('touchend', commitPendingSize);
    updateProps(pending.patch, pending.prop);
  };
  const watchSizeRelease = () => {
    if (sizeReleaseListening) return;
    sizeReleaseListening = true;
    document.addEventListener('mouseup', commitPendingSize);
    document.addEventListener('touchend', commitPendingSize);
  };
  const sizeSliderHandlers = ( /** @type {string} */dim, /** @type {any} */chipText) => {
    const stage = ( /** @type {any} */value) => {
      const rounded = Math.round(Number(value));
      chipText.textContent = String(rounded);
      pendingSize = dim === 'width'
        ? { patch: { width: String(rounded) }, prop: { name: 'width' } }
        : { patch: { height: rounded }, prop: { name: 'height' } };
    };
    return {
      onPress: ( /** @type {any} */value) => {
        sizeJustCommitted = false;
        stage(value);
        watchSizeRelease();
      },
      onChangeEnd: ( /** @type {any} */value) => {
        if (sizeJustCommitted) {
          sizeJustCommitted = false;
          return;
        }
        stage(value);
        commitPendingSize();
      }
    };
  };
  const sizeCard = current && !current.isScreen
    ? PropertyCard('Tamaño', 2, [
      Row({
        gap: 8,
        alignItems: 'center',
        children: [
          Icon({ name: 'swap_horiz', size: 18, color: colors.textSecondary }),
          Container({
            flex: 1,
            minWidth: 0,
            child: Slider({
              value: widthSliderValue,
              thumbSize: 16,
              min: 44,
              max: 412,
              step: 1,
              width: '100%',
              ...sizeSliderHandlers('width', widthChipText)
            })
          }),
          valueChip(widthChipText)
        ]
      }),
      ButtonGroup({
        joined: true,
        textSize: 10,
        value: currentWidth,
        items: [
          { value: 'auto', label: t('weAuto') },
          { value: '50%', label: t('weHalf') },
          { value: '', label: t('weStandardSize') },
          { value: '100%', label: t('weFull') }
        ],
        onChange: ( /** @type {any} */value) => updateProps({ width: value }, { name: 'width' })
      }),
      Row({
        gap: 8,
        alignItems: 'center',
        children: [
          Icon({ name: 'swap_vert', size: 18, color: colors.textSecondary }),
          Container({
            flex: 1,
            minWidth: 0,
            child: Slider({
              value: heightSliderValue,
              thumbSize: 16,
              min: 32,
              max: 600,
              step: 1,
              width: '100%',
              ...sizeSliderHandlers('height', heightChipText)
            })
          }),
          valueChip(heightChipText)
        ]
      }),
      ButtonGroup({
        joined: true,
        textSize: 10,
        value: Number.isFinite(currentHeight) ? String(currentHeight) : '',
        items: [
          { value: '40', label: 'XS' },
          { value: '120', label: 'S' },
          { value: '240', label: 'M' },
          { value: '400', label: 'L' },
          { value: '600', label: 'XL' }
        ],
        onChange: ( /** @type {any} */value) => updateProps({ height: Number(value) }, { name: 'height' })
      })
    ])
    : null;
  applyFilter();


  return Container({
    id: 'inspector-root',
    margin: 8,
    padding: 16,
    borderRadius: 16,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
    boxShadow: `0 2px 6px ${colors.shadow}`,
    // El panel entero hace scroll dentro de su columna: se recorre a mano sin
    // que el contenido se recorte, y el scroll no se resetea al editar.
    overflowY: 'auto',
    flex: 1,
    minHeight: 0,
    child: Column({
      gap: 16,
      alignItems: 'stretch',
      width: '100%',
      children: [
        Input({
          label: t('searchProp'),
          placeholder: t('weSearchPlaceholder'),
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
        Row({
          justifyContent: 'flex-end',
          width: '100%',
          children: [Button({
            text: [...allPropertyCardTitles].every((title) => openPropertyCards.has(title)) && allPropertyCardTitles.size ? 'Contraer todo' : 'Expandir todo',
            iconLeft: [...allPropertyCardTitles].every((title) => openPropertyCards.has(title)) && allPropertyCardTitles.size ? 'unfold_less' : 'unfold_more',
            variant: 'text',
            size: 'small',
            onPress: () => {
              const allOpen = allPropertyCardTitles.size > 0 && [...allPropertyCardTitles].every((title) => openPropertyCards.has(title));
              allPropertyCardTitles.forEach((title) => {
                if (allOpen) openPropertyCards.delete (title);
                else openPropertyCards.add(title);
              });
              setExpandVersion((Number(expandVersion.valueOf()) || 0) + 1);
            }
          })]
        }),
        Column({
          gap: '0.1875rem',
          alignItems: 'stretch',
          width: '100%',
          children: [repeatCard, sizeCard, ...cards.map((card) => card.element)]
        }),
        noResults
      ]
    })
  });
};
