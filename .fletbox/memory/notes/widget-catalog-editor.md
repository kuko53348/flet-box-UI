# Memory: Widget Catalog & Editor

**What (fact):** The left drawer now holds a `WidgetCatalog` organized into 4 families (Basic, Layout, Navigation, Advanced). Each family shows a 4×4 grid of 64×64 bordered tiles made with `Row({ wrap: true, gap: 8 })`. The right panel holds a `WidgetEditor` with static sections for Layout, Appearance, Visibility and an Export button. On desktop both panels are visible side-by-side (320px each); on mobile the left drawer opens by clicking the `grid_view` icon in the app bar and the right editor opens with the `edit` icon.

**Why (reason):** The app needs a builder-style UI where the user can browse available widgets and inspect/edit their properties. Splitting catalog and editor into two persistent panels on wide screens mirrors the FlutterFlow workflow, while keeping them as drawers on phone stays within the 320px phone budget.

**How to apply:** 
- Left drawer: click the `grid_view` icon in the app bar. The catalog is shared via `WidgetCatalog.js` and reused by both `SideDrawer` (mobile) and `SidePanel` (desktop). 
- Right editor: click the `edit` icon in the app bar. The editor is a static scaffold for now; when a widget is selected in the catalog the editor can receive its props (future work). 
- Both drawers are created once per app lifetime via `getLeftDrawer()` / `getRightDrawer()` to avoid duplicate DOM nodes.

**Next steps (sentence):** Write the rule that the editor's fields update when a widget tile is clicked in the catalog, and persist the selected widget's props to localStorage.

**Dates:** 2026-11-21 — initial catalog + editor split; editor fields to be wired next session.