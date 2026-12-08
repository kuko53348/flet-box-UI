# Memory index

Persistent notes for the AI agent working on `flet-box-UI`. One line per entry.
Read this at the start of every session; open the files it points at.

- [Current status](notes/current-status.md) — what is built now, what is verified, what is next: the handover between AIs
- [Widget catalog & editor](notes/widget-catalog-editor.md) — full 42-widget catalog and editor split
- [Editor control layout](notes/editor-control-layout.md) — why Input/Dropdown height clips labels and how the editor grid is built
- [Widget-specific editor props](notes/widget-specific-props.md) — only directly declared props appear for the selected widget
- [Editor code and canvas sync](notes/editor-code-canvas-sync.md) — static FletBox screen code is parsed into editable canvas nodes; dynamic expressions remain export-only with an explicit notice
- [App export architecture](notes/app-export-architecture.md) — HIGH PRIORITY: exported app is a folder: AdaptiveScaffold (export only) + skeleton screens + composite components + database/themes.js, per-screen chrome, no terminal
- [Reusable project components](notes/reusable-project-components.md) — component definitions live once in project data; screens store reusable instances and export imports them
- [Widget navigation](notes/widget-navigation.md) — Button/Card destinations are stored by screen id and exported as app routes
- [Navigation editor presets](notes/navigation-editor.md) — AppBar/NavBar/Drawer/FAB accordions with presets mirrored from the framework widget gallery
- [Home FAB](notes/home-fab.md) — keep one draggable grid FAB outside the phone with drawer, code and Marketplace actions
- [Desktop icon rail](notes/desktop-rail.md) — wide screens drop the AppBar for a 56px icon rail that swaps the left panel (screens, widgets, layers, theme, prompt, export)
- [Field focus ring](notes/focus-ring-field.md) — composite fields ring with an inset shadow inside their border; an offset outline protrudes and clips into corner ticks
- [Herramientas / piezas](notes/pieces-tools.md) — /pieces: 46 piezas prefabricadas por categoría, nodos reales (preview + usar + código), entrada en el FAB
- [Widget Studio](notes/widget-studio.md) — standalone /studio route, its panels, responsive rules and accepted review finding
- [Project baseline](notes/baseline.md) — template, flet-box version, verified commands
- [FletBox model in Pi](notes/fletbox-model-in-pi.md) — GGUF afinado usable en Pi vía proveedor fletboxpi + proxy local
- [Marketplace catalog](notes/marketplace-catalog.md) — clear shared catalog data separately from project/canvas state
- [Transpile coverage](notes/transpile-coverage.md) — flet-box real + Flet/Flutter/React copy-paste strings, 21 explicit/46 fallback no placeholder, verifiedRunnable false, no 100%
- [CROWDED_FORM refactor](notes/crowded-form-refactor.md) — Stepper API (label+content), ActionEditor 3-step + ActionFields* split, NavigationEditor switchRow, stylePane extraction
- [Framework improvements](notes/framework-improvements.md) — framework-level changes made in `~/Desktop/framework/flet-box` and consumed via the local npm link
- [Widget CRUD plan](notes/widget-crud-plan.md) — plan por widget (drawer→lienzo): Crear/Leer/Actualizar/Borrar por pieza, con lo ya cumplido tachado y lo que falta
