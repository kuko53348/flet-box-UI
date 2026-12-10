import { WIDGET_PROPS } from './widgetProps.js';

// Common styling props are useful on layout surfaces such as Container/Card,
// while text and control widgets stay focused on their own API.
const LAYOUT_SURFACES = new Set(['Container', 'Card', 'Column', 'Row', 'Stack', 'Wrap', 'GridView', 'ListView', 'BlurContainer']);
const LAYOUT_SURFACE_PROPS = new Set([
  'height', 'maxHeight', 'minHeight', 'gap', 'padding', 'margin', 'flex', 'flexGrow',
  'flexShrink', 'alignSelf', 'display', 'flexDirection', 'overflow', 'overflowX',
  'overflowY', 'backgroundColor', 'bgImage', 'bgBlur', 'blur', 'backdropBlur', 'bgPosition', 'bgRepeat', 'bgSize',
  'border', 'borderColor', 'borderWidth', 'borderRadius', 'elevation', 'opacity',
  'color', 'fontSize', 'visible', 'disabled', 'cursor', 'className', 'id'
]);

// Media widgets render a visible surface too: their inherited border
// props (above all borderRadius, e.g. rounding a photo) must be
// editable even though they are not "own" props of the widget.
const MEDIA_SURFACES = new Set(['Image', 'Avatar', 'Video']);
const BORDER_PROPS = new Set(['border', 'borderColor', 'borderWidth', 'borderRadius', 'elevation', 'opacity']);

// Todo widget tiene superficie: estos básicos se editan siempre,
// aunque el framework los herede (own:false). Sin esto, un Text no
// tenía backgroundColor en el inspector y una foto no tenía radio.
// La familia de posición también: sin exponerla, la tarjeta Posición
// (pos/offsets/z) nunca aparecía y los offsets solo se ajustaban arrastrando.
const ALWAYS_BASICS = new Set([
  'backgroundColor', 'bgColor', 'borderRadius', 'borderColor', 'borderWidth', 'opacity', 'padding', 'margin', 'color',
  'pos', 'inset', 'top', 'right', 'bottom', 'left', 'start', 'end', 'z'
]);

// Props the API generator drops because their type mentions Widget
// (`string | Widget` titles, subtitles, icons, center content): as text
// they are perfectly editable in the inspector, so they are declared here
// the same way bgBlur is. The alias cleanup matters as much: AlertDialog's
// `message` descriptor carries `title` as an alias, so editing the message
// used to delete the title prop (and CircularBar's label ate `subtitle`).
const SYNTHETIC_TEXT_PROPS = {
  Accordion: ['title'],
  AppBar: ['title'],
  ListTile: ['title', 'subtitle', 'description'],
  AlertDialog: ['title'],
  CircularBar: ['subtitle'],
  FloatingActionButton: ['icon'],
  CircularChart: ['centerContent'],
  Rings: ['centerContent']
};
const ALIAS_CLEANUPS = {
  'AlertDialog.message': ['title'],
  'CircularBar.label': ['subtitle']
};

export const editablePropsFor = (widgetName) => {
  const props = (WIDGET_PROPS[widgetName] || []).filter(prop =>
    !prop.redundant && (prop.own || ALWAYS_BASICS.has(prop.name) || (LAYOUT_SURFACES.has(widgetName) && LAYOUT_SURFACE_PROPS.has(prop.name)) || (MEDIA_SURFACES.has(widgetName) && BORDER_PROPS.has(prop.name)) || (widgetName === 'GridView' && prop.name === 'data'))
    // Carousel slides are canvas children (widgets mapped to items:), not
    // JSON data: editing the seeded widget instances as JSON rows would
    // replace them with empty objects. Slides are managed on the canvas.
    && !(widgetName === 'Carousel' && prop.name === 'items')
  ).map(prop => {
    const drop = ALIAS_CLEANUPS[`${widgetName}.${prop.name}`];
    return drop ? { ...prop, aliases: (prop.aliases || []).filter(alias => !drop.includes(alias)) } : prop;
  });
  for (const name of SYNTHETIC_TEXT_PROPS[widgetName] || []) {
    if (!props.some((prop) => prop.name === name)) {
      props.push({
        name, aliases: [name], type: 'string', section: 'Content',
        category: 'Data', group: 'Content', kind: 'scalar', value: '', own: true
      });
    }
  }
  // Stepper steps carry a Widget content per step, so the generator drops
  // the whole prop; the inspector edits the plain fields and the content
  // widgets live as canvas children (see PropControl's Stepper branch).
  if (widgetName === 'Stepper' && !props.some((prop) => prop.name === 'steps')) {
    props.push({
      name: 'steps', aliases: ['steps'], type: 'StepperStep[]', section: 'Content',
      category: 'Data', group: 'Content', kind: 'json', value: [], own: true
    });
  }
  // List props whose element type mentions a callback (BottomNavigation
  // items carry onPress) or that are Studio-side props (AppBar
  // rightActions): the generator drops both, the list editor handles the
  // plain fields and the serializer prints only what can be printed.
  const SYNTHETIC_LIST_PROPS = { BottomNavigation: ['items'], AppBar: ['rightActions'] };
  for (const name of SYNTHETIC_LIST_PROPS[widgetName] || []) {
    if (!props.some((prop) => prop.name === name)) {
      props.push({
        name, aliases: [name], type: 'any[]', section: 'Content',
        category: 'Data', group: 'Content', kind: 'json', value: [], own: true
      });
    }
  }
  // bgBlur is a special engine prop (it moves bgImage onto a blurred layer),
  // so the API generator never lists it as a widget prop. Surface widgets
  // get the descriptor here until the generator includes specials.
  if (LAYOUT_SURFACES.has(widgetName)) {
    const synthetic = [
      { name: 'bgBlur', group: 'Background' },
      { name: 'blur', group: 'Effects' },
      { name: 'backdropBlur', group: 'Background' }
    ];
    for (const extra of synthetic) {
      if (!props.some((prop) => prop.name === extra.name)) {
        props.push({
          name: extra.name, aliases: [extra.name], type: 'number', section: 'Content',
          category: 'Layout', group: extra.group, kind: 'scalar', value: 0, own: true
        });
      }
    }
  }
  return props;
};
