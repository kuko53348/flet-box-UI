---
name: app-export-architecture
description: Target architecture of the exported app - AdaptiveScaffold main, one file per screen, one file per canvas widget
metadata:
  type: project
priority: high
---

The product is a **drag & drop app creator**. The canvas is not a mockup: what it
exports is a real, runnable app. This note is the target architecture the user
described; parts of it are not implemented yet.

## Shape of one exported project

Every project is an **independent folder** (today serialization lives inside the
project in `database/projects/serialize.js`; the real output is a folder on disk).

```
main.js                -> AdaptiveScaffold + routes
screens/<screen>.js    -> only the skeleton of that screen
components/<widget>.js -> one file per top-level widget of the canvas
```

- `main.js`: an **AdaptiveScaffold** holding the routes.
- `screens/*.js`: the screen body, nothing else.
- `components/*.js`: each **first-level widget on the canvas is a component**
  (Container with Text + Button, etc.) and is reusable across screens. That is
  the whole strategy: an app made of reusable components.

## Why AdaptiveScaffold

Because **each screen owns its own chrome**: its appBar, bottomNav, drawer and
fab. Screens arrive connected to the scaffold, so by default every screen shares
the navbar/appBar; each screen needs **switches to turn them on or off**, per
screen.

Example: the `root` screen has no appBar and no bottomNav; `home` has both.
The `main` is the scaffold, `screens` are the bodies, `components` are the
widgets.

## Consequences for the builder

- A screen is a canvas where the user arranges everything freely, then exports
  and it fits: scaffold > screen > components.
- The inspector needs per-screen chrome controls (appBar / bottomNav / drawer /
  fab) with on-off switches, not only widget props.
- Component extraction is by top-level canvas node, so node identity and naming
  must stay stable across edits and screens.
- The user will organize this as a dedicated section for fab/navbar/appBar/drawer:
  building the app from scratch, **didactically**.
- `serialize.js` today hardcodes `appBar: false, bottomBar: false` per route and
  emits one module per screen; the target above replaces that.

## Where it is written down

The six enforceable laws live in `AGENTS.md` under *Leyes del exportador
(obligatorias)*; this note keeps the rationale and the open questions.

## Status

The user said the exact folder structure will be provided later. Until then:
keep serialization project-scoped, keep screen ids stable, and avoid baking
chrome into screen bodies.
