# Memory: Widget Catalog & Editor (Full Set)

**What (fact):** `WidgetCatalog.js` lists every widget exported by
`node_modules/flet-box/src/widgets/index.js` — 54 real widgets — in 10 families
(Basic, Layout, Form Controls, Display, Data, Navigation, Media,
Feedback & Overlays, Advanced, Ads), 60 tiles counting legacy duplicates.
Tiles stay 64×64 bordered, `Row({ wrap: true, gap: 8 })`, reused by both the
mobile `SideDrawer` and the desktop `SidePanel`. `FAB` is the label used for
`FloatingActionButton`.

**Why (reason):** the user asked to "solo completa los widgets que faltan de
flet-box" after an earlier 42-item catalog. Multiple prior attempts to rebuild
the file with JSX/spreads produced `Unexpected token ')'`; the fix was to keep
the original working `FAMILIES` array pattern and only extend it. Preserve that
pattern — no JSX, no spread-heavy rewrites.

**How to apply:** add new framework widgets as one `{ icon, label }` line inside
the right family. Keep the `label` equal to the real export name so the catalog
stays machine-checkable. When flet-box is upgraded, re-run the cross-check:
compare `label:` values in `WidgetCatalog.js` against `export { Name` in
`node_modules/flet-box/src/widgets/index.js`.

**Next steps (sentence):** wire the editor's fields to update when a widget tile
is clicked and persist the selected widget's props to localStorage.

**Dates:** 2026-11-21 · all 54 exported widgets present; 0 missing; verify green.
