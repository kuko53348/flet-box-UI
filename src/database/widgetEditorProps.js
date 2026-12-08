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
const ALWAYS_BASICS = new Set([
  'backgroundColor', 'bgColor', 'borderRadius', 'borderColor', 'borderWidth', 'opacity', 'padding', 'margin'
]);

export const editablePropsFor = (widgetName) => {
  const props = (WIDGET_PROPS[widgetName] || []).filter(prop =>
    !prop.redundant && (prop.own || ALWAYS_BASICS.has(prop.name) || (LAYOUT_SURFACES.has(widgetName) && LAYOUT_SURFACE_PROPS.has(prop.name)) || (MEDIA_SURFACES.has(widgetName) && BORDER_PROPS.has(prop.name)) || (widgetName === 'GridView' && prop.name === 'data'))
  );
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
