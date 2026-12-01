# Status

**Doing:** the separate `WidgetCatalog` search still needs to filter its tiles.

**Done and verified:** `npm run dev` now starts the real environment. `run.sh`
execs `../flet-box-UI-server` on :8787 (SPA + `/api/state` +
`/api/components`) when the sibling repo exists, and falls back to the static
:8000 server otherwise. `npm run dev:static` forces the old mode. README
quick start documents both. `flet-box` is pinned to 1.1.3 instead of `^1.0.0`
so a clean install cannot resolve different hook semantics.

**Done and verified:** the right-drawer inspector has a `Layout` card that
groups the axes the way the reference inspector does: a 3x3 alignment grid
(writes `justifyContent` + `alignItems` together, or Stack's `alignment`),
plus `Main axis`, `Cross axis`, `Direction` and `Clip behavior` selects in one
wrapping row. FletBox has no `clipBehavior`; that control edits `overflow`, the
verified prop. The grid rotates when `direction: 'column'` so the main axis
stays vertical. The four descriptors are removed from the generic groups so no
two controls write the same prop. Files: `src/components/editors/LayoutEditor.js`
(new) and `src/components/layouts/WidgetEditor.js`.

**Done and verified:** prop editors now share `FieldHeader` and a 40px
control rhythm. `NumberEditor` shows scale presets and icon steppers;
`BoxEditor` has a link toggle that edits the four sides at once;
`ColorEditor` exposes 14 tokens with a live preview and palette icon;
`SliderEditor` adds an exact-value field and the range captions;
`JsonEditor` formats and only commits valid JSON; `ValueEditor` commits on
Enter. A new `Position` card groups `position` + `z-index` with a box model
(top/right/bottom/left around `inset`) and hides those six descriptors from
the generic groups.

**Done and verified:** the `Position` cross is centred because every empty
cell asks for its own spacer. A widget in FletBox is a DOM node and `addChildren`
uses `appendChild`, so a spacer built once and used in three rows was *moved*
to the last row instead of duplicated: `Top` lost both spacers and `Bottom`
ended with one, which is why the cross looked broken. Measured in headless
Chrome against the real dev server: `Top` and `Bottom` now sit at `dx = 0`
from `All`, `Left`/`Right` at ±76 px (72 + 4 gap). The four `box` cards
(`padding`, `margin`, `border`, `borderRadius`) intentionally render one
uniform input; the four side inputs are the alternative state of that card.

**Done and verified:** editing a prop no longer sends the inspector back to
the top. Every edit repaints the whole shell (the canvas has to show the
change), so the panel — and its scroll container — was rebuilt from scratch.
`inspectorScroll.js` remembers `scrollTop` plus the focused field and its
caret before `setItems`, and restores them on the next frame; measured
`700 → 700` after an edit, focus kept. `Slider` takes `height` as the rail
thickness, so `height: 40` painted a 40px bar: the rail is now the default
4px and the tap target is declared with `minHeight: 40`. Sliders commit on
`onChangeEnd` instead of on every move, so dragging no longer repaints the app.
Canvas rows are `border-box` and the drop zone has 8px of padding: without it
a row measured 338 inside a 336 phone and the clip pinned it to the right.

**Marketplace gallery (desktop visually verified):** still uses the
`flet-box-UI-server` API and excludes only the ten API items tagged `render-test`.
It now fills the viewport with a virtualized component gallery and compact action
chips; the old carousel and group pagination are gone. The API has 746 entries,
but 734 have code and no saved `tree`, so `widgetPreview.js` statically reads the
declarative FletBox call and renders its widget tree without executing API source.
Live `/marketplace` showed rendered previews for the first ten items and no
console warnings/errors. Mobile layout and `npm run verify` remain unchecked.

**Done and verified:** canvas and `/editors` now share `editablePropsFor()` so
each widget shows only its own declared props, not inherited `CommonProps` from
the generic factory. All 67 widget entries retain at least one editable prop;
the canvas inspector visibly reported `Text · 13 props editables` with only
Text controls. See `notes/widget-specific-props.md`.

**Done and verified:** Studio `Previsualizar` and `Publicar` use the selected
node, or the current Studio screen when nothing is selected. Mobile exposes both
actions above the canvas and no longer centers overflowing content offscreen.
Publishing a selected `Text` node in the isolated clone produced a `Text` tree
and matching `Text({ ... })` module; publishing a screen persisted its category.

**Done and verified:** the backend `POST /api/components` route forwards
`category`, and the publish modal returns the created item so Studio can update
the marketplace immediately. All publish/copy/use mutations were tested only
against cloned data; the user server on :8787 was left untouched.

**Verification:** `npm run rag:build`, `npm run verify`, `npm run check`
and `npm run ui`. The RAG index contains 569 chunks from 56 files.
Verifier result: 0 errors, 1 informational `CROWDED_FORM` review in
`src/components/studioPanels.js`. `npm run check`: 0 invented APIs.
`npm run ui`: 0 errors, 0 warnings. `npm run dev` health-checked against
`/api/health` and `/api/components`.

**Next:** (1) stop importing the 1.4 MB generated `src/database/widgetProps.js`
on app start — load it with `import()` only in the editors; (2) add golden
tests for the four serializers in `src/database/projects/serialize.js`.

**Blocked:** none.

**Updated:** 2026-11-30 · marketplace gallery checked live on desktop; syntax and
diff checks pass; `npm run verify` not rerun. Last verified run had 0 errors, 1
pre-existing `CROWDED_FORM` review; RAG current.
