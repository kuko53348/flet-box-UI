---
name: app-export-architecture
description: Target architecture of the exported app - AdaptiveScaffold main, skeleton screens, composite components, database/themes.js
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
main.js                -> AdaptiveScaffold + routes (the shell)
screens/<screen>.js    -> a skeleton that imports components and composes them
components/<name>.js   -> one file per COMPOSITE component
database/themes.js     -> the color database, written like the CLI does
database/...           -> data, persistence and services
index.html · manifest.json · service-worker.js · assets/ · scripts/
                       -> the same PWA shell `flet-box create` writes
```

- `main.js`: an **AdaptiveScaffold** holding the routes. Its layout is decided at
  load: this is the production shell, not the editor. The builder itself keeps a
  responsive `Scaffold` + breakpoints; **AdaptiveScaffold is export-only**.
- `screens/*.js`: the skeleton. It imports components and arranges them, like an
  empty canvas being filled. No appBar, no bottomNav, no drawer, no fab in the
  body.
- `components/*.js`: **a component is a set, not a widget.** A card with image,
  text and button is a component; a bare `Button` or `Text` is not. Components
  live in the library/marketplace, are imported by screens, and editing one file
  changes every screen that uses it. An instance only overrides props.
- `database/themes.js`: the theme **is** the color database (`registerPalette` /
  `applyPalette`, exactly what `flet-box create` writes). No separate `theme/`
  folder. Spacing, type and radius are framework scales, not theme tokens.
- `database/`: the app's real data layer; the builder's Database section writes
  there.

## Builder sections, not a terminal

Theme, Components and Database are their own **sections of the builder**, so the
user never leaves the app and never types a command. Each section is a view of
the same project and writes the real files. The summary the user gave: it works
like the `flet-box` CLI, but from real drag and drop.

## Parity with the CLI, taught

The target is not only the same output as `flet-box create` (PWA shell,
`manifest.json`, service worker, icons, scripts, `database/themes.js`): it is
that same output **explained**. The didactic walk follows the order an app is
written by hand — **shell/PWA → theme (colors) → components → screens → database**
— and every step shows the file it writes and why that file exists. No magic: if
a section generates something, the user can open it and explain it.

## Why the exported scaffold owns the chrome

The canvas gives AppBar and navbar their own reserved slots outside the body.
Each canvas holds at most one of each; dropping another replaces the current
one. The AppBar is stored once at the project level and is shared by every
screen. Each screen has its own visibility switch, so a screen can hide it while
the others keep it. The navbar is stored per screen and has its own visibility
switch. Hidden or missing bars reserve no space in the phone preview.

These settings are data: `project.chrome.appBar` stores the shared AppBar, while
`screen.chrome` stores its visibility flags and that screen's navbar. The
generator writes them into the route configuration in `main.js`, and the canvas
inspector edits the actual widget nodes.

The builder exposes AppBar, navbar, FAB and Drawer in four Page Config
categories. Each category keeps the variants supported by FletBox; its switch
controls visibility for the current screen. The AppBar value is shared at the
project level, while the other three values are stored per screen.
The AppBar-with-Drawer variant stores its menu Icon as a child; the preview and
serializer map that child to AppBar's `leading` slot, and Scaffold wires it to
the route's active Drawer.

## Component library seed

The library does not start empty: it is seeded from a real FletBox app the user
will share, with components already made (card with image, text and button,
appBars, navbars, etc.). That is the marketplace catalog and the base for
composing screens fast; each component is its own file and stays editable.

## Consequences for the builder

- A screen is a canvas where the user composes components, then exports and it
  fits: scaffold > screen > components.
- The inspector needs per-screen chrome controls (appBar / bottomNav / fab) with
  on-off switches, not only widget props.
- The component library needs ids and instances: screens reference a component,
  not a copy. That is what makes "edit once, change everywhere" true.
- The user will organize a dedicated section for fab/navbar/appBar/drawer:
  building the app from scratch, **didactically**.
- `serialize.js` today hardcodes `appBar: false, bottomBar: false` per route and
  emits one module per screen; the target above replaces that.

## Where it is written down

The enforceable laws live in `AGENTS.md` under *Leyes del exportador
(obligatorias)*; this note keeps the rationale and the open questions.

## Status

The AppBar and navbar slots, project-shared AppBar, per-screen visibility
switches, server persistence and FletBox route export are implemented. FAB
imports and Drawer route configuration are also included in project export.
Keep screen ids stable, keep chrome outside screen bodies, and do not duplicate
a widget group that should be a component.
