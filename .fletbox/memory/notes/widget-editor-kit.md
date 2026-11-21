# Memory: Widget Editor Kit

**What (fact):** `/editors` (`WidgetEditorsScreen`) is an editing kit: a widget
selector, a live preview and controls generated from the real API surface in
`.fletbox/api/api.json`. `scripts/generate-widget-props.mjs` builds
`src/database/widgetProps.js` (67 widgets / 1910 editable props); re-run it after
`npm run api`. Prop kinds map to four editors in `src/components/editors/`:
`BoolEditor` (Switch), `SelectEditor` (Dropdown), `ValueEditor` (Input) and
`BoxEditor` — four inputs in a row. Boxes are `padding`, `margin` and
`borderRadius` (TL/TR/BR/BL); the four inputs write the individual side/corner
props the engine routes through the rem contract.

**Why (reason):** the user asked for "un kit de edicion" whose controls follow
each widget's actual props, with padding as "4 input en un row", then extended
the same 4-input pattern to margin and borderRadius. A single text input for
those props produced invalid CSS strings and no live preview change.

**How to apply:** controls must write numbers for numeric props (`padding: '40'`
is invalid CSS; `paddingTop: 40` becomes `2.5rem`). Bounded ratios named in the
generator's `SLIDER` map (`opacity`, 0–1 step 0.05) get `SliderEditor` instead
of an Input; its caption rounds to 2 decimals so `0.05` steps do not print floats. Seed control values from
`preview.getProps()`, not from descriptor defaults — most API defaults are
`null`. The screen is one `maxWidth: 480` column (form measure); controls stay
in `Row({ gap: 32, wrap: true, justifyContent: 'space-between' })`, box inputs
at `gap: 24`. Wide cards made the fields unusable. `checkUi` ignores shorthand
props (`label,`), so write `label: label` explicitly in editor widgets.

**Dates:** 2026-11-21 · verify green (9 gates), RAG 202 chunks, no console errors;
browser confirmed padding/margin/borderRadius edits repaint the preview.
