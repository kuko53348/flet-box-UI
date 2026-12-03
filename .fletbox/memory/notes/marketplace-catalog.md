---
name: marketplace-catalog
description: The marketplace is a shared catalog; cleaning it must preserve project state
metadata:
  type: decision
---

The marketplace catalog lives in the sibling `flet-box-UI-server/components/` store and is shared, while projects and the active canvas live under `projects/`. Clearing marketplace examples must leave project state untouched. Home exposes a contextual publish action only when a canvas widget is selected; it passes that selected tree to the existing publish form. Gallery cards keep a fixed size, scale each preview proportionally, and offer “Ver” for a full-size inspection.

**Why:** the shared marketplace held 746 test/example records, while the current canvas is user work.

**How to apply:** when resetting catalog data, replace only `components/index.json` and its component modules; do not clear `projects/`.
