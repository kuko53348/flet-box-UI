# flet-box-UI-server

Servidor local del Studio construido con [`flet-box-server`](../../framework/flet-box-server).

```bash
npm link flet-box-server        # una vez, si no está enlazado
npm run dev                     # http://127.0.0.1:8787
```

- Sirve la SPA desde `../flet-box-UI`, con fallback a `index.html` para rutas.
- `GET /api/state`: lee `projects/index.json` y cada `projects/<id>/project.json`.
- `PUT /api/state`: escribe el proyecto completo y un módulo JS por screen en
  `projects/<id>/screens/`.
- `GET /docs`: documentación generada por `flet-box-server`.
- `GET /api/components`: lista los componentes publicados (con `code`, `tree`,
  `tags` y `downloads`). Si no hay índice, crea dos ejemplos en `components/`.
- `POST /api/components`: publica `{ name, description, tags, author, category, code, tree }`.
  Guarda el código en `components/<id>.js` y el resto en `components/index.json`.
- `GET /api/components/:id`: lee un componente y su código.
- `POST /api/components/:id/copy`: incrementa el contador de copias.
- `DELETE /api/components/:id`: elimina un componente publicado.

`cleanInput: false` es intencional: el sanitizador por defecto elimina `{}`,
`()` y comillas del cuerpo JSON, y eso rompería el código generado.

Para desarrollar con la app abierta en `:8787`, usa el mismo origen; si abre la
SPA con otro servidor estático, CORS está habilitado y el estado queda en memoria.
