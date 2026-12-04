# Navigation editor presets

**What:** `src/components/layouts/NavigationEditor.js` edits AppBar, NavBar, Drawer and FAB as accordions. Each section has `presetChips` copied from `framework/flet-box-widgets-exemples` (centered, back, gradient, pill, brand, extended, mini, blur, floating…).

**Why:** The framework gallery already proves which props look right; the studio should not invent a second set. Presets apply a whole patch so a user can start from a known-good bar instead of guessing.

**How to apply:** Add or change an example in the framework repo first, then mirror the props in the matching `presetChips` array. AppBar presets mirror the `/pieces` gallery: `Icono izquierda`, `Dos iconos`, `Búsqueda` and `Perfil` set `children[0]` (leading) plus `props.rightActions`. An empty leading removes the icon. Keep AppBar on `backgroundColor`/`titleColor`/`iconColor` and FAB on `backgroundColor`/`foregroundColor`; `withoutLegacy` drops old `bgColor`/`color` keys.
