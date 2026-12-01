---
name: widget-navigation
description: Button and Card destinations connect canvas screens and export as app routes
metadata:
  type: decision
---

Canvas Button/Card destinations are stored as `_navigationTarget` screen ids. Preview opens that screen in the phone; the FletBox app export maps every screen to a route and emits `onPress: () => goTo(path)`.

**Why:** names can change and duplicate, while screen ids remain stable across renames and server persistence.

**How to apply:** keep routing metadata on the widget node, resolve labels from the active project's screens, and pass the full project screen list to the exporter.
