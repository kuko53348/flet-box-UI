---
name: home-fab
description: Home has one draggable grid FAB with actions for drawer, code and marketplace
metadata:
  type: project
---

Keep one icon-only grid FAB on the Home workspace, outside the phone preview. It can be dragged within the canvas and opens a circular menu for the left widget drawer, FletBox source editing, screen code and Marketplace. Source edits persist per screen and feed the App FletBox/Pantalla exports; the live canvas and other language exports remain visual-tree based.

**Why:** the user wants a single floating control to host multiple actions without covering the phone preview by default.

**How to apply:** use the framework `FloatingActionButton` `actions` API. Keep drag persistence scoped to the canvas via `builder.homeFabPosition`; do not anchor it to the phone dimensions or zoom.
