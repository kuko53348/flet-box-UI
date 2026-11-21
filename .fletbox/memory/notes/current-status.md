# Status

The handover file. Rewrite these lines as you work; do not append to them.
Whoever opens this next may be a different model with no memory of this
session, so "done" has to mean "verified" and "next" has to be a sentence,
not a mood.

**Doing:** the catalog search still needs wiring to its tiles; `/editors` and
the new `/studio` are both implemented and verified.

**Done and verified:** the app boots and all gates pass — `npm run verify`
(syntax, api, types, lint, format, ui, structure, surface) plus a current RAG
index (`flet-box rag build`, 140 chunks). The dev server serves on :8000 and
the browser reports no console errors.

**Done and verified:** the left drawer holds a `WidgetCatalog` in 10 families
with 60 tiles covering all 54 widgets exported by
`node_modules/flet-box/src/widgets/index.js` (cross-checked with a script:
0 missing). Same 64×64 bordered tiles, `Row({ wrap: true, gap: 8 })`, 320px
panels on both mobile and desktop. Stale "16 widgets" footers in `app.js` and
`RightDrawer.js` were corrected to "54 widgets".

**Done and verified:** the catalog header no longer shows the "Widgets" title
or the "Drag & drop, build" subtitle; both were replaced by a real `Input`
(`placeholder: 'Search widgets'`, `iconLeft: 'search'`). `SideDrawer` and
`SidePanel` now type `subtitle` as `string | HTMLElement`. Browser check: 1
input in the DOM, no console errors, neither old text present.

**Done and verified:** `WidgetEditor.js` now mirrors the reference screenshot —
tabs `Properties / Style / Actions`, selected-widget identity `Container` +
`# container_1`, Layout (Width Fill, Height Hug, Padding `16 16 16 16`, Margin),
Appearance (Background `#1F2937`, Border `#334155 Solid`, Radius 16, Shadow
`000000 Blur 24 Spread 0`) and Visibility (Visible, Opacity 100%). Browser check
confirmed all 14 labels in the right drawer, no console errors.

**Done and verified:** `/editors` generates 1910 editable props for 67 widgets
from the API, with live preview. Four specialised editors: Switch (booleans),
Dropdown (enums), Input (scalars) and BoxEditor (four inputs in a row for
padding, margin, borderRadius corners). The screen is a single 480px column:
identity card with the prop count as 40px hero, a live-preview canvas, then
section cards with a title + count header. Browser check confirms edits repaint
the preview and there is no horizontal overflow.

**Done and verified:** the editor controls no longer clip their labels. `height:
40` was removed from Input/Dropdown (label lives inside those widgets), inputs
use `variant: 'filled'` so the field fits its declared width, and props are laid
out in pairs of 160px cells with box editors on their own 328px row. DOM check:
0 of 28 fields clipped, no overflow. See `notes/editor-control-layout.md`.

**Done and verified:** `/studio` is a new route with its own Scaffold, AppBar,
left widget browser, tabbed inspector and bottom bar; the app shell hides its
own zones there. Desktop uses 252/300px panels, phones get the inspector inside
the body. Reachable from the root screen's "Widget studio" button and the mobile
bottom nav. Page/category clicks update the panel and the status text; no console
errors, no overflow at 738px or 320px. See `notes/widget-studio.md`.

**Not done / half-done:** the search input is not wired to filter the catalog
yet; six legacy labels in the catalog (`Box`,
`AppBar`, `Drawer`, `BottomNav`, `Tabs`, `Sidebar`) are not real FletBox widgets
— they were left in place so the existing look is intact.

**Next:** wire the search input to filter the catalog tiles, then link a catalog
tile click to the `/editors` selection and persist it to localStorage.

**Blocked:** none.

**Updated:** 2026-11-21 · added `/studio` as a standalone route; `/editors` and
the catalog remain unchanged.
