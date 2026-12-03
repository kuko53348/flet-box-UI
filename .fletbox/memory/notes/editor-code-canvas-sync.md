# Editor code and canvas sync

**What:** Complete static FletBox widget calls update the canvas while typing; save commits the parsed tree, preserves page chrome, and selects the new root. Dynamic expressions stay as source overrides for export and show a preview limitation message.

**Why:** Saving source alone left the canvas on its old tree; later canvas edits could then diverge from the exported override.

**How to apply:** Keep `parseWidgetTreeFromCode()` non-executing and require balanced delimiters. It may normalize semicolon separators between static widgets inside child arrays/objects. Apply only complete static trees; when expressions are unsupported, retain the exact source and do not claim the canvas was updated.

**Date:** 2026-12-03.
