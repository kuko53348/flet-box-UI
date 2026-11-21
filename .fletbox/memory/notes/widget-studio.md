# Memory: widget Studio route

**What (fact):** `/studio` is a standalone FletBox Studio screen with its own
`Scaffold`, AppBar, left widget browser, right tabbed inspector and bottom bar.
The app shell hides those zones for the route with per-route flags in `app.js`
(`appBar: false`, `bottomBar: false`, `leftNavBar: false`, `rightNavBar: false`).
At `md` and up it uses 252/300px side panels; below `md` the inspector moves
into the body and the left panel is omitted. `studioParts.js` holds the shared
chips/tree/phone mockup, `studioPanels.js` the two panels, `StudioScreen.js` the
shell. Reaching it from desktop needs the root screen's "Widget studio" button:
the desktop shell has no route menu, only the catalog and Properties panels.

**Why (reason):** the user supplied a Studio mockup and asked to integrate it as
a new route without replacing `/editors` or the catalog. Its remote Unsplash
URLs and raw hex colors were replaced with a local asset and theme tokens
because this app is offline and `npm run ui` rejects literals. `setAccent('teal')`
from the snippet was deliberately NOT applied globally: the app opens on the
neutral accent and Preferences owns that choice.

**How to apply:** page/category clicks in the left panel call `setPage` /
`setCategory` then `refresh()`; `updateLeftNavBar()` rebuilds the panel and the
status `Text` is updated in place. `useState` values are read with `.valueOf()`,
not as functions (the runtime value is callable but the types are not). The
`CROWDED_FORM` "to review" finding is accepted: the eight fields are split
across four inspector tabs, not one form step. The PWA cache is cache-first,
so a stale-module error means unregister service workers, delete caches and
`location.reload(true)` before diagnosing.

**Dates:** 2026-11-21 · verify green (0 errors, 1 accepted review); 320px iframe
check has 0 clipped fields and no horizontal overflow.
