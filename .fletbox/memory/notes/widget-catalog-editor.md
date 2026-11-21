# Memory: Widget Catalog & Editor (Full Set)

**What (fact):** The left drawer now holds a `WidgetCatalog` organized into 6 families (Basic, Layout, Form Controls, Display, Data, Navigation, Media) containing 42 widgets total, each with a Material Symbols icon and label. The tiles are 64×64 with 8px gap, bordered cells, made with `Row({ wrap: true, gap: 8 })`. The right panel holds a `WidgetEditor` with static sections for Layout, Appearance, Visibility and an Export button. On desktop both panels are visible side-by-side (320px each); on mobile the left drawer opens by clicking the `grid_view` icon in the app bar and the right editor opens with the `edit` icon.

**Why (reason):** The app needs a builder-style UI where the user can browse *all* available widgets from the FletBox framework (55+ widgets) and inspect/edit their properties. Splitting catalog and editor into two persistent panels on wide screens mirrors the FlutterFlow workflow, while keeping them as drawers on phone stays within the 320px phone budget.

**How to apply:** 
- Left drawer: click the `grid_view` icon in the app bar. The catalog is shared via `WidgetCatalog.js` and reused by both `SideDrawer` (mobile) and `SidePanel` (desktop). 
- Right editor: click the `edit` icon in the app bar. The editor is a static scaffold for now; when a widget is selected in the catalog the editor can receive its props (future work). 
- Both drawers are created once per app lifetime via `getLeftDrawer()` / `getRightDrawer()` to avoid duplicate DOM nodes.

**Full widget list (42 items):**

Basic (6): Text, Image, Avatar, Badge, Box, Divider
Layout (6): Column, Row, Stack, Container, Card, GridView
Form Controls (6): Input, Checkbox, Radio, Switch, Dropdown, Slider
Display (5): Button, FAB, Dropdown, Rating, SnackBar
Data (5): ListView, GridView, DataTable, Pagination, TreeView
Navigation (5): AppBar, Drawer, BottomNav, Tabs, Sidebar
Media (3): Audio, Video, Image + CodeViewer

**Next steps (sentence):** Write the rule that the editor's fields update when a widget tile is clicked in the catalog, and persist the selected widget's props to localStorage.

**Dates:** 2026-11-21 · full widget catalog (42 items) + editor split; editor fields to be wired next session.