import { WIDGET_PROPS } from './widgetProps.js';

// The generated API includes CommonProps on every widget. Keep the editor
// focused on props declared by the selected widget itself.
export const editablePropsFor = (widgetName) =>
  (WIDGET_PROPS[widgetName] || []).filter(prop => prop.own && !prop.redundant);
