# Status

**Doing:** no marketplace or Studio flow is half-implemented. The separate
`WidgetCatalog` search still needs to filter its tiles.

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

**Done and verified:** `/marketplace` loads once, combines text and category
filters, and distinguishes loading, online, offline examples, HTTP failure,
empty catalog and no-search-results states. Offline uses the two local examples;
a non-404 server failure shows the retry error state. Search-empty recovery
clears both filters.

**Done and verified:** component cards use responsive two-row actions. At 320px
the icons are omitted so `Visualizar` and `Ver código` remain fully visible;
there is no horizontal overflow. Desktop 1440px dark and mobile 320px light
were captured and measured in Chrome with no runtime exceptions.

**Done and verified:** Studio `Previsualizar` and `Publicar` use the selected
node, or the current Studio screen when nothing is selected. Mobile exposes both
actions above the canvas and no longer centers overflowing content offscreen.
Publishing a selected `Text` node in the isolated clone produced a `Text` tree
and matching `Text({ ... })` module; publishing a screen persisted its category.

**Done and verified:** the backend `POST /api/components` route forwards
`category`, and the publish modal returns the created item so Studio can update
the marketplace immediately. All publish/copy/use mutations were tested only
against cloned data; the user server on :8787 was left untouched.

**Verification:** `npx flet-box rag build`, `npm run verify`, `npm run check`
and `npm run ui`. The RAG index contains 551 chunks from 53 files.
Verifier result: 0 errors, 1 informational `CROWDED_FORM` review in
`src/components/studioPanels.js`. `npm run check`: 0 invented APIs.
`npm run ui`: 0 errors, 0 warnings. `npm run dev` health-checked against
`/api/health` and `/api/components`.

**Next:** (1) stop importing the 1.4 MB generated `src/database/widgetProps.js`
on app start — load it with `import()` only in the editors; (2) add golden
tests for the four serializers in `src/database/projects/serialize.js`;
(3) marketplace: send "Usar" to `/studio` instead of `/home` and refresh the
list when the route is opened again.

**Blocked:** none.

**Updated:** 2026-11-29 · marketplace states, responsive cards and Studio
preview/publish integration verified.
