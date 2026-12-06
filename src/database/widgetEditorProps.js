import { WIDGET_PROPS } from './widgetProps.js';

// Common styling props are useful on layout surfaces such as Container/Card,
// while text and control widgets stay focused on their own API.
const LAYOUT_SURFACES = new Set(['Container', 'Card', 'Column', 'Row', 'Stack', 'Wrap', 'GridView', 'ListView']);
const LAYOUT_SURFACE_PROPS = new Set([
  'height', 'maxHeight', 'minHeight', 'gap', 'padding', 'margin', 'flex', 'flexGrow',
  'flexShrink', 'alignSelf', 'display', 'flexDirection', 'overflow', 'overflowX',
  'overflowY', 'backgroundColor', 'bgImage', 'bgPosition', 'bgRepeat', 'bgSize',
  'border', 'borderColor', 'borderWidth', 'borderRadius', 'elevation', 'opacity',
  'color', 'fontSize', 'visible', 'disabled', 'cursor', 'className', 'id'
]);

// Media widgets render a visible surface too: their inherited border
// props (above all borderRadius, e.g. rounding a photo) must be
// editable even though they are not "own" props of the widget.
const MEDIA_SURFACES = new Set(['Image', 'Avatar', 'Video']);
const BORDER_PROPS = new Set(['border', 'borderColor', 'borderWidth', 'borderRadius', 'elevation', 'opacity']);

export const editablePropsFor = (widgetName) =>
  (WIDGET_PROPS[widgetName] || []).filter(prop =>
    !prop.redundant && (prop.own || (LAYOUT_SURFACES.has(widgetName) && LAYOUT_SURFACE_PROPS.has(prop.name)) || (MEDIA_SURFACES.has(widgetName) && BORDER_PROPS.has(prop.name)))
  );
