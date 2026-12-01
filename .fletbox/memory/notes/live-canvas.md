---
name: live-canvas
description: The Home canvas runs the real app in preview mode and navigates between saved screens
metadata:
  type: project
---

The Home canvas has two modes, both driven by `builder.preview`:

- **Edición** (default): DroppBox/DraggBox wrappers, selection outlines, drag and drop. The first tap selects a widget; tapping the already selected widget runs its `_navigationTarget`, so a navigation event can be tested without leaving edit mode.
- **Vista previa**: `phoneScreen` renders the raw widgets with no editor chrome (no dashed drop zone, no outlines, no drag), and every widget with `_navigationTarget` navigates on a single tap through `openScreen()`. A floating chip ("Vista previa · salir") and the FAB action exit the mode.

**Why:** the canvas is the app: you edit and test screen-to-screen navigation in real time, and the screen you land on is the one you keep editing.

**How to apply:** keep the preview branch of `droppedWidgetRow`/dropZone free of wrappers, and keep `openScreen()` as the single navigation path (it saves the current canvas before switching). The generated scaffold comes from `database/projects/serialize.js`, which already emits `onPress: () => goTo(...)` per node.
