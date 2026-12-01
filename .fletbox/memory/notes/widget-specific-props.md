# Memory: widget-specific editor properties

**What (fact):** `widgetProps.js` includes both props declared by a widget (`own: true`) and inherited `CommonProps`. `editablePropsFor()` is the shared filter used by the canvas inspector and `/editors`; it excludes inherited props and redundant aliases.

**Why (reason):** the user asked for a clean editor where dropping `Text` shows Text controls instead of the generic properties from `WidgetCreate`/`Container`.

**How to apply:** keep the filter centralized in `src/database/widgetEditorProps.js`; the generated descriptors remain the API source of truth. Check every widget has at least one own prop when the API changes.

**Dates:** 2026-11-30 · all 67 editor entries have own props; browser confirmed the canvas inspector shows `Text · 13 props editables` without Container controls.
