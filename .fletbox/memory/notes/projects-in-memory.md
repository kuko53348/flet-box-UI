# Modelo de proyectos (historial y estado actual)

Estado actual: **los proyectos se guardan en disco**. Lee
`projects-on-disk.md`. RamStore sigue siendo la copia de trabajo, pero ya no es
el único destino.

Historial del modelo en memoria:

- `builder.projects` = `[{ id, name, screens, activeScreen }]`
- `builder.activeProject` = id del proyecto abierto
- `builder.canvas` = lienzo del screen activo
- `builder.selected` = nodo seleccionado
- cada screen = `{ id, name, canvas, selected, code }`

Al cambiar de proyecto o screen se guarda el lienzo visible en el screen activo
y se carga el destino; `openScreen(id)` navega a `/home`. Ese mecanismo sigue
vigente y ahora además dispara la sincronización con el servidor.

La barra inferior usa `BottomNavigation` con dos pestañas de acción
(`route: null`): `menu` abre los controles del lienzo y `library_add` abre el
modal del administrador. En escritorio el mismo modal se abre desde el AppBar,
junto al botón «Ver código».
