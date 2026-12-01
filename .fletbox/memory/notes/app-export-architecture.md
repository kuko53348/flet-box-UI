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
theme/                 -> tokens, palettes and light/dark, wired like the CLI
database/              -> data, persistence and services
index.html · manifest.json · service-worker.js · assets/ · scripts/
                       -> the same PWA shell `flet-box create` writes
```

- `main.js`: an **AdaptiveScaffold** holding the routes.
- `screens/*.js`: the screen body, nothing else.
- `components/*.js`: each **first-level widget on the canvas is a component**
  (Container with Text + Button, etc.) and is reusable across screens. That is
  the whole strategy: an app made of reusable components.
- `theme/`: the theme the builder edits **is** the theme the app consumes, wired
  the way `flet-box create` does it (`registerPalette` / `applyPalette`, the
  generated `themes.js`): color, spacing, type and radius tokens, plus light and
  dark. Not a decorative JSON.
- `database/`: the real data layer — what the app persists and the services it
  uses; the builder's Database section writes there.

## Builder sections, not a terminal

`theme` and `database` are their own **sections of the builder**, so the user
never leaves the app and never types a command. Each section is a view of the
same project and writes the real files. The summary the user gave: it works like
the `flet-box` CLI, but from real drag and drop.

## Parity with the CLI, taught

The target is not only the same output as `flet-box create` (PWA shell,
`manifest.json`, service worker, icons, scripts, `database/themes.js`): it is
that same output **explained**. Building an app is a didactic walkthrough in the
order an app is written by hand — **shell/PWA → theme → database → screens →
components** — and every step shows the file it writes and why that file exists.
No magic: if a section generates something, the user can open it and explain it.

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
