// flet-box-UI-server/server.js
// Servidor del Studio hecho con flet-box-server. Usa Api()/runServer() para las
// rutas y añade un handler final que sirve la SPA de ../flet-box-UI.
// Cada proyecto se guarda en projects/<id>/ con project.json y screens/*.js.
import { Api, runServer } from 'flet-box-server';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Local dev layout: the server sits next to the app folder
// (web UI widget/flet-box-ui-server + web UI widget/flet-box-UI).
// Deployed from inside the repo (flet-box-UI/flet-box-ui-server), the app
// root is the parent folder instead. Pick the first candidate that
// actually contains an index.html; FLETBOX_APP_ROOT overrides both.
const APP_ROOT = process.env.FLETBOX_APP_ROOT || [
  path.resolve(HERE, '../flet-box-UI'),
  path.resolve(HERE, '..'),
  path.resolve(HERE, '../..')
].find((candidate) => existsSync(path.join(candidate, 'index.html'))) || path.resolve(HERE, '..');
const PROJECTS_ROOT = path.join(HERE, 'projects');
const COMPONENTS_ROOT = path.join(HERE, 'components');
const COMPONENT_INDEX = path.join(COMPONENTS_ROOT, 'index.json');
const TEMPLATES_ROOT = path.join(HERE, 'templates');
const TEMPLATE_INDEX = path.join(TEMPLATES_ROOT, 'index.json');
const PORT = Number(process.env.PORT || 8787);
const FRAMEWORK_ROOT = process.env.FLETBOX_FRAMEWORK_ROOT || path.resolve(HERE, '../../framework/flet-box');
const execFileAsync = promisify(execFile);

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const safeId = (value) => String(value || '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'sin-id';

const slug = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '') || 'screen';

// Dos ejemplos para que el marketplace no nazca vacío. Se escriben en
// components/ la primera vez que arranca el servidor y después son datos
// normales: cualquiera puede publicar, copiar o borrar los suyos.
const SEED_COMPONENTS = [
  {
    "id": "component-starter-aurelia-profile",
    "name": "Aurelia · Perfil creativo",
    "description": "Tarjeta editorial de perfil para portfolios, estudios y páginas de autor.",
    "tags": [
      "perfil",
      "portfolio",
      "editorial"
    ],
    "category": "component",
    "author": "FletBox Studio",
    "createdAt": 1796331631241,
    "updatedAt": 1796331631241,
    "downloads": 0,
    "code": "import { Container, Column, Row, Text, Icon, colors } from 'flet-box';\n\nexport default () => Container({\n  width: '100%', padding: 20, borderRadius: 18, backgroundColor: colors.surface,\n  child: Column({ gap: 14, children: [\n    Row({ gap: 12, alignItems: 'center', children: [\n      Container({ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primaryBg, child: Icon({ name: 'person', size: 24, color: colors.primary }) }),\n      Column({ gap: 2, children: [\n        Text({ text: 'AURELIA VANCE', size: 18, weight: 700, color: colors.text }),\n        Text({ text: 'Jewelry Designer & Goldsmith', size: 13, color: colors.info })\n      ] })\n    ] }),\n    Text({ text: 'Diseño piezas con carácter, hechas para acompañar historias.', size: 13, color: colors.textSecondary }),\n    Row({ gap: 8, children: [\n      Text({ text: 'atelier@aureliavance.co', size: 12, color: colors.textSecondary }),\n      Text({ text: '· Paris', size: 12, color: colors.textSecondary })\n    ] })\n  ] })\n});\n",
    "tree": {
      "id": "aurelia-root",
      "name": "Container",
      "type": "Container",
      "icon": "crop_square",
      "family": "Layout",
      "props": {
        "width": "100%",
        "padding": 20,
        "borderRadius": 18,
        "backgroundColor": "#18181b"
      },
      "children": [
        {
          "id": "aurelia-content",
          "name": "Column",
          "type": "Column",
          "icon": "view_column",
          "family": "Layout",
          "props": {
            "gap": 14
          },
          "children": [
            {
              "id": "aurelia-heading",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 12,
                "alignItems": "center"
              },
              "children": [
                {
                  "id": "aurelia-avatar",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "width": 48,
                    "height": 48,
                    "borderRadius": 16,
                    "backgroundColor": "#27272a"
                  },
                  "children": [
                    {
                      "id": "aurelia-person",
                      "name": "Icon",
                      "type": "Icon",
                      "icon": "emoji_objects",
                      "family": "Basic",
                      "props": {
                        "name": "person",
                        "size": 24,
                        "color": "#fafafa"
                      },
                      "children": []
                    }
                  ]
                },
                {
                  "id": "aurelia-names",
                  "name": "Column",
                  "type": "Column",
                  "icon": "view_column",
                  "family": "Layout",
                  "props": {
                    "gap": 2
                  },
                  "children": [
                    {
                      "id": "aurelia-name",
                      "name": "Text",
                      "type": "Text",
                      "icon": "text_fields",
                      "family": "Basic",
                      "props": {
                        "text": "AURELIA VANCE",
                        "size": 18,
                        "weight": 700,
                        "color": "#fafafa"
                      },
                      "children": []
                    },
                    {
                      "id": "aurelia-role",
                      "name": "Text",
                      "type": "Text",
                      "icon": "text_fields",
                      "family": "Basic",
                      "props": {
                        "text": "Jewelry Designer & Goldsmith",
                        "size": 13,
                        "weight": 500,
                        "color": "#60a5fa"
                      },
                      "children": []
                    }
                  ]
                }
              ]
            },
            {
              "id": "aurelia-bio",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "Diseño piezas con carácter, hechas para acompañar historias.",
                "size": 13,
                "weight": 400,
                "color": "#a1a1aa"
              },
              "children": []
            },
            {
              "id": "aurelia-contact",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 8
              },
              "children": [
                {
                  "id": "aurelia-email",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "atelier@aureliavance.co",
                    "size": 12,
                    "weight": 400,
                    "color": "#a1a1aa"
                  },
                  "children": []
                },
                {
                  "id": "aurelia-location",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "· Paris",
                    "size": 12,
                    "weight": 400,
                    "color": "#a1a1aa"
                  },
                  "children": []
                }
              ]
            }
          ]
        }
      ]
    }
  },
  {
    "id": "component-starter-noir-product",
    "name": "Noir · Producto boutique",
    "description": "Tarjeta de producto con jerarquía de precio y acción de compra.",
    "tags": [
      "tienda",
      "producto",
      "commerce"
    ],
    "category": "component",
    "author": "FletBox Studio",
    "createdAt": 1796331631240,
    "updatedAt": 1796331631240,
    "downloads": 0,
    "code": "import { Container, Column, Row, Text, Button, colors } from 'flet-box';\n\nexport default () => Container({\n  width: '100%', padding: 18, borderRadius: 18, backgroundColor: colors.surface,\n  child: Column({ gap: 12, children: [\n    Container({ height: 116, borderRadius: 14, backgroundColor: colors.primaryBg, alignItems: 'center', justifyContent: 'center', child: Text({ text: 'ATELIER  /  Nº 04', size: 13, weight: 700, color: colors.textSecondary }) }),\n    Text({ text: 'Lámpara Sora', size: 19, weight: 700, color: colors.text }),\n    Text({ text: 'Cerámica artesanal · edición limitada', size: 13, color: colors.textSecondary }),\n    Row({ alignItems: 'center', justifyContent: 'space-between', children: [\n      Text({ text: '$ 84.900', size: 20, weight: 700, color: colors.text }),\n      Button({ text: 'Agregar', iconLeft: 'shopping_bag', bgColor: colors.primary, color: colors.onPrimary, height: 44 })\n    ] })\n  ] })\n});\n",
    "tree": {
      "id": "noir-root",
      "name": "Container",
      "type": "Container",
      "icon": "crop_square",
      "family": "Layout",
      "props": {
        "width": "100%",
        "padding": 18,
        "borderRadius": 18,
        "backgroundColor": "#18181b"
      },
      "children": [
        {
          "id": "noir-content",
          "name": "Column",
          "type": "Column",
          "icon": "view_column",
          "family": "Layout",
          "props": {
            "gap": 12
          },
          "children": [
            {
              "id": "noir-artwork",
              "name": "Container",
              "type": "Container",
              "icon": "crop_square",
              "family": "Layout",
              "props": {
                "height": 116,
                "borderRadius": 14,
                "backgroundColor": "#27272a",
                "alignItems": "center",
                "justifyContent": "center"
              },
              "children": [
                {
                  "id": "noir-edition",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "ATELIER  /  Nº 04",
                    "size": 13,
                    "weight": 700,
                    "color": "#a1a1aa"
                  },
                  "children": []
                }
              ]
            },
            {
              "id": "noir-name",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "Lámpara Sora",
                "size": 19,
                "weight": 700,
                "color": "#fafafa"
              },
              "children": []
            },
            {
              "id": "noir-description",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "Cerámica artesanal · edición limitada",
                "size": 13,
                "weight": 400,
                "color": "#a1a1aa"
              },
              "children": []
            },
            {
              "id": "noir-buy-row",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 12,
                "alignItems": "center",
                "justifyContent": "space-between"
              },
              "children": [
                {
                  "id": "noir-price",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "$ 84.900",
                    "size": 20,
                    "weight": 700,
                    "color": "#fafafa"
                  },
                  "children": []
                },
                {
                  "id": "noir-add",
                  "name": "Button",
                  "type": "Button",
                  "icon": "smart_button",
                  "family": "Input",
                  "props": {
                    "text": "Agregar",
                    "iconLeft": "shopping_bag",
                    "bgColor": "#fafafa",
                    "color": "#09090b",
                    "height": 44
                  },
                  "children": []
                }
              ]
            }
          ]
        }
      ]
    }
  },
  {
    "id": "component-starter-orbit-metric",
    "name": "Orbit · Métrica de ingresos",
    "description": "Tarjeta de dashboard con cifra principal, variación y gráfico compacto.",
    "tags": [
      "dashboard",
      "métrica",
      "finanzas"
    ],
    "category": "component",
    "author": "FletBox Studio",
    "createdAt": 1796331631239,
    "updatedAt": 1796331631239,
    "downloads": 0,
    "code": "import { Container, Column, Row, Text, Icon, colors } from 'flet-box';\n\nexport default () => Container({\n  width: '100%', padding: 18, borderRadius: 18, backgroundColor: colors.surface,\n  child: Column({ gap: 14, children: [\n    Row({ alignItems: 'center', justifyContent: 'space-between', children: [\n      Text({ text: 'INGRESOS TOTALES', size: 11, weight: 700, color: colors.textSecondary }),\n      Icon({ name: 'trending_up', size: 18, color: colors.success })\n    ] }),\n    Text({ text: '$24.680', size: 30, weight: 700, color: colors.text }),\n    Row({ gap: 6, alignItems: 'center', children: [\n      Text({ text: '+12,8%', size: 12, weight: 700, color: colors.success }),\n      Text({ text: 'respecto al mes pasado', size: 12, color: colors.textSecondary })\n    ] }),\n    Row({ gap: 6, alignItems: 'end', children: [24, 38, 30, 54, 42, 68, 58].map((height, index) => Container({ flex: 1, height, borderRadius: 4, backgroundColor: index === 5 ? colors.success : colors.primaryBg })) })\n  ] })\n});\n",
    "tree": {
      "id": "orbit-root",
      "name": "Container",
      "type": "Container",
      "icon": "crop_square",
      "family": "Layout",
      "props": {
        "width": "100%",
        "padding": 18,
        "borderRadius": 18,
        "backgroundColor": "#18181b"
      },
      "children": [
        {
          "id": "orbit-content",
          "name": "Column",
          "type": "Column",
          "icon": "view_column",
          "family": "Layout",
          "props": {
            "gap": 14
          },
          "children": [
            {
              "id": "orbit-heading",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 8,
                "alignItems": "center",
                "justifyContent": "space-between"
              },
              "children": [
                {
                  "id": "orbit-label",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "INGRESOS TOTALES",
                    "size": 11,
                    "weight": 700,
                    "color": "#a1a1aa"
                  },
                  "children": []
                },
                {
                  "id": "orbit-trend-icon",
                  "name": "Icon",
                  "type": "Icon",
                  "icon": "emoji_objects",
                  "family": "Basic",
                  "props": {
                    "name": "trending_up",
                    "size": 18,
                    "color": "#10b981"
                  },
                  "children": []
                }
              ]
            },
            {
              "id": "orbit-value",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "$24.680",
                "size": 30,
                "weight": 700,
                "color": "#fafafa"
              },
              "children": []
            },
            {
              "id": "orbit-growth",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 6,
                "alignItems": "center"
              },
              "children": [
                {
                  "id": "orbit-growth-value",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "+12,8%",
                    "size": 12,
                    "weight": 700,
                    "color": "#10b981"
                  },
                  "children": []
                },
                {
                  "id": "orbit-growth-copy",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "respecto al mes pasado",
                    "size": 12,
                    "weight": 400,
                    "color": "#a1a1aa"
                  },
                  "children": []
                }
              ]
            },
            {
              "id": "orbit-bars",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 6,
                "alignItems": "end"
              },
              "children": [
                {
                  "id": "orbit-bar-0",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 24,
                    "borderRadius": 4,
                    "backgroundColor": "#27272a"
                  },
                  "children": []
                },
                {
                  "id": "orbit-bar-1",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 38,
                    "borderRadius": 4,
                    "backgroundColor": "#27272a"
                  },
                  "children": []
                },
                {
                  "id": "orbit-bar-2",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 30,
                    "borderRadius": 4,
                    "backgroundColor": "#27272a"
                  },
                  "children": []
                },
                {
                  "id": "orbit-bar-3",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 54,
                    "borderRadius": 4,
                    "backgroundColor": "#27272a"
                  },
                  "children": []
                },
                {
                  "id": "orbit-bar-4",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 42,
                    "borderRadius": 4,
                    "backgroundColor": "#27272a"
                  },
                  "children": []
                },
                {
                  "id": "orbit-bar-5",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 68,
                    "borderRadius": 4,
                    "backgroundColor": "#10b981"
                  },
                  "children": []
                },
                {
                  "id": "orbit-bar-6",
                  "name": "Container",
                  "type": "Container",
                  "icon": "crop_square",
                  "family": "Layout",
                  "props": {
                    "flex": 1,
                    "height": 58,
                    "borderRadius": 4,
                    "backgroundColor": "#27272a"
                  },
                  "children": []
                }
              ]
            }
          ]
        }
      ]
    }
  },
  {
    "id": "component-starter-nocturne-event",
    "name": "Nocturne · Entrada de evento",
    "description": "Pieza promocional para conciertos, lanzamientos y eventos nocturnos.",
    "tags": [
      "evento",
      "música",
      "ticket"
    ],
    "category": "component",
    "author": "FletBox Studio",
    "createdAt": 1796331631238,
    "updatedAt": 1796331631238,
    "downloads": 0,
    "code": "import { Container, Column, Row, Text, Button, colors } from 'flet-box';\n\nexport default () => Container({\n  width: '100%', padding: 20, borderRadius: 18, backgroundColor: colors.infoBg,\n  child: Column({ gap: 14, children: [\n    Row({ justifyContent: 'space-between', children: [\n      Text({ text: 'SÁBADO · 21:30', size: 11, weight: 700, color: colors.infoStrong }),\n      Text({ text: 'SANTIAGO', size: 11, weight: 700, color: colors.textSecondary })\n    ] }),\n    Text({ text: 'MIDNIGHT SESSIONS', size: 28, weight: 700, color: colors.text }),\n    Text({ text: 'Una noche de música, visuales y nuevos sonidos.', size: 13, color: colors.textSecondary }),\n    Button({ text: 'Ver entradas', iconLeft: 'confirmation_number', bgColor: colors.primary, color: colors.onPrimary, height: 44 })\n  ] })\n});\n",
    "tree": {
      "id": "nocturne-root",
      "name": "Container",
      "type": "Container",
      "icon": "crop_square",
      "family": "Layout",
      "props": {
        "width": "100%",
        "padding": 20,
        "borderRadius": 18,
        "backgroundColor": "#12263c"
      },
      "children": [
        {
          "id": "nocturne-content",
          "name": "Column",
          "type": "Column",
          "icon": "view_column",
          "family": "Layout",
          "props": {
            "gap": 14
          },
          "children": [
            {
              "id": "nocturne-meta",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 8,
                "justifyContent": "space-between"
              },
              "children": [
                {
                  "id": "nocturne-date",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "SÁBADO · 21:30",
                    "size": 11,
                    "weight": 700,
                    "color": "#93c5fd"
                  },
                  "children": []
                },
                {
                  "id": "nocturne-city",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "SANTIAGO",
                    "size": 11,
                    "weight": 700,
                    "color": "#a1a1aa"
                  },
                  "children": []
                }
              ]
            },
            {
              "id": "nocturne-title",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "MIDNIGHT SESSIONS",
                "size": 28,
                "weight": 700,
                "color": "#fafafa"
              },
              "children": []
            },
            {
              "id": "nocturne-copy",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "Una noche de música, visuales y nuevos sonidos.",
                "size": 13,
                "weight": 400,
                "color": "#a1a1aa"
              },
              "children": []
            },
            {
              "id": "nocturne-ticket",
              "name": "Button",
              "type": "Button",
              "icon": "smart_button",
              "family": "Input",
              "props": {
                "text": "Ver entradas",
                "iconLeft": "confirmation_number",
                "bgColor": "#fafafa",
                "color": "#09090b",
                "height": 44
              },
              "children": []
            }
          ]
        }
      ]
    }
  },
  {
    "id": "component-starter-sol-reservation",
    "name": "Casa Sol · Reserva destacada",
    "description": "Tarjeta editorial de alojamiento con ubicación, valoración y llamada a reservar.",
    "tags": [
      "viajes",
      "reserva",
      "hospitality"
    ],
    "category": "component",
    "author": "FletBox Studio",
    "createdAt": 1796331631237,
    "updatedAt": 1796331631237,
    "downloads": 0,
    "code": "import { Container, Column, Row, Text, Icon, Button, colors } from 'flet-box';\n\nexport default () => Container({\n  width: '100%', padding: 18, borderRadius: 18, backgroundColor: colors.surface,\n  child: Column({ gap: 12, children: [\n    Container({ height: 104, borderRadius: 14, backgroundColor: colors.successBg, alignItems: 'center', justifyContent: 'center', child: Icon({ name: 'landscape', size: 34, color: colors.successStrong }) }),\n    Row({ alignItems: 'center', justifyContent: 'space-between', children: [\n      Text({ text: 'VALLE DEL ELQUI', size: 11, weight: 700, color: colors.textSecondary }),\n      Text({ text: '★ 4,96', size: 12, weight: 700, color: colors.warningStrong })\n    ] }),\n    Text({ text: 'Casa Sol', size: 20, weight: 700, color: colors.text }),\n    Text({ text: '2 huéspedes · 1 dormitorio · piscina privada', size: 12, color: colors.textSecondary }),\n    Row({ alignItems: 'center', justifyContent: 'space-between', children: [\n      Text({ text: '$ 92.000 / noche', size: 14, weight: 700, color: colors.text }),\n      Button({ text: 'Reservar', iconLeft: 'arrow_forward', bgColor: colors.primary, color: colors.onPrimary, height: 44 })\n    ] })\n  ] })\n});\n",
    "tree": {
      "id": "sol-root",
      "name": "Container",
      "type": "Container",
      "icon": "crop_square",
      "family": "Layout",
      "props": {
        "width": "100%",
        "padding": 18,
        "borderRadius": 18,
        "backgroundColor": "#18181b"
      },
      "children": [
        {
          "id": "sol-content",
          "name": "Column",
          "type": "Column",
          "icon": "view_column",
          "family": "Layout",
          "props": {
            "gap": 12
          },
          "children": [
            {
              "id": "sol-landscape",
              "name": "Container",
              "type": "Container",
              "icon": "crop_square",
              "family": "Layout",
              "props": {
                "height": 104,
                "borderRadius": 14,
                "backgroundColor": "#0c2f22",
                "alignItems": "center",
                "justifyContent": "center"
              },
              "children": [
                {
                  "id": "sol-icon",
                  "name": "Icon",
                  "type": "Icon",
                  "icon": "emoji_objects",
                  "family": "Basic",
                  "props": {
                    "name": "landscape",
                    "size": 34,
                    "color": "#34d399"
                  },
                  "children": []
                }
              ]
            },
            {
              "id": "sol-meta",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 8,
                "alignItems": "center",
                "justifyContent": "space-between"
              },
              "children": [
                {
                  "id": "sol-place",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "VALLE DEL ELQUI",
                    "size": 11,
                    "weight": 700,
                    "color": "#a1a1aa"
                  },
                  "children": []
                },
                {
                  "id": "sol-rating",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "★ 4,96",
                    "size": 12,
                    "weight": 700,
                    "color": "#fcd34d"
                  },
                  "children": []
                }
              ]
            },
            {
              "id": "sol-name",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "Casa Sol",
                "size": 20,
                "weight": 700,
                "color": "#fafafa"
              },
              "children": []
            },
            {
              "id": "sol-details",
              "name": "Text",
              "type": "Text",
              "icon": "text_fields",
              "family": "Basic",
              "props": {
                "text": "2 huéspedes · 1 dormitorio · piscina privada",
                "size": 12,
                "weight": 400,
                "color": "#a1a1aa"
              },
              "children": []
            },
            {
              "id": "sol-book",
              "name": "Row",
              "type": "Row",
              "icon": "view_stream",
              "family": "Layout",
              "props": {
                "gap": 8,
                "alignItems": "center",
                "justifyContent": "space-between"
              },
              "children": [
                {
                  "id": "sol-price",
                  "name": "Text",
                  "type": "Text",
                  "icon": "text_fields",
                  "family": "Basic",
                  "props": {
                    "text": "$ 92.000 / noche",
                    "size": 14,
                    "weight": 700,
                    "color": "#fafafa"
                  },
                  "children": []
                },
                {
                  "id": "sol-reserve",
                  "name": "Button",
                  "type": "Button",
                  "icon": "smart_button",
                  "family": "Input",
                  "props": {
                    "text": "Reservar",
                    "iconLeft": "arrow_forward",
                    "bgColor": "#fafafa",
                    "color": "#09090b",
                    "height": 44
                  },
                  "children": []
                }
              ]
            }
          ]
        }
      ]
    }
  }
];

const readJson = async(file, fallback) => {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
};

const cleanNode = (node) => {
  if (!node || typeof node !== 'object') return null;
  return {
    id: String(node.id || ''),
    name: String(node.name || 'Widget'),
    type: String(node.type || node.name || 'Widget'),
    ...(node.componentId ? { componentId: String(node.componentId) } : {}),
    ...(node.componentProps && typeof node.componentProps === 'object' ? { componentProps: node.componentProps } : {}),
    icon: String(node.icon || 'widgets'),
    family: String(node.family || ''),
    props: node.props && typeof node.props === 'object' ? node.props : {},
    children: Array.isArray(node.children) ? node.children.map(cleanNode).filter(Boolean) : []
  };
};

const cleanDrawer = (drawer) => (drawer && typeof drawer === 'object'
  ? {
      position: String(drawer.position || 'left'),
      width: Number(drawer.width) || 280,
      blur: Boolean(drawer.blur),
      blurIntensity: Number(drawer.blurIntensity) || 0,
      items: Array.isArray(drawer.items) ? drawer.items.map((item) => ({
        icon: String(item?.icon || 'circle'),
        label: String(item?.label || 'Item'),
        route: item?.route ? String(item.route) : null,
        ...(item?.screenId ? { screenId: String(item.screenId) } : {})
      })) : []
    }
  : null);

const cleanScreen = (screen) => ({
  id: String(screen?.id || ''),
  name: String(screen?.name || 'Screen'),
  selected: screen?.selected ?? null,
  // The canvas layout (align/justify/padding/gap/background) is part of
  // the screen: dropping it here reset every screen to defaults on reload.
  layout: screen?.layout && typeof screen.layout === 'object' ? screen.layout : {},
  canvas: Array.isArray(screen?.canvas) ? screen.canvas.map(cleanNode).filter(Boolean) : [],
  chrome: {
    showAppBar: Boolean(screen?.chrome?.showAppBar),
    showBottomNav: Boolean(screen?.chrome?.showBottomNav),
    showFab: Boolean(screen?.chrome?.showFab),
    showDrawer: Boolean(screen?.chrome?.showDrawer),
    fab: cleanNode(screen?.chrome?.fab),
    bottomNav: cleanNode(screen?.chrome?.bottomNav),
    drawer: cleanDrawer(screen?.chrome?.drawer)
  },
  code: typeof screen?.code === 'string' ? screen.code : '',
  ...(typeof screen?.codeOverride === 'string' ? { codeOverride: screen.codeOverride } : {})
});

const cleanProject = (project) => {
  const sourceScreens = Array.isArray(project?.screens) ? project.screens : [];
  const legacyBottomNav = project?.chrome?.bottomNav || sourceScreens.find((screen) => screen?.chrome?.bottomNav)?.chrome?.bottomNav;
  const screens = sourceScreens.map(cleanScreen);
  const components = (Array.isArray(project?.components) ? project.components : []).slice(0, 200).map((component) => ({
    id: String(component?.id || ''),
    sourceId: component?.sourceId ? String(component.sourceId) : null,
    name: String(component?.name || 'Componente').slice(0, 120),
    description: String(component?.description || '').slice(0, 500),
    icon: String(component?.icon || 'widgets').slice(0, 80),
    tree: cleanNode(component?.tree),
    createdAt: Number(component?.createdAt || 0)
  })).filter((component) => component.id && component.tree);
  const iconSource = String(project?.appIcon?.source || '');
  const appIcon = /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(iconSource) && iconSource.length <= 450_000
    ? { source: iconSource }
    : null;
  // Los datasets del proyecto son datos del usuario (filas pegadas o traídas
  // de una API): sin esta entrada, cleanProject los descartaba en cada guardado
  // y una app que los usaba volvía vacía tras recargar.
  const datasets = (Array.isArray(project?.datasets) ? project.datasets : [])
    .slice(0, 50)
    .map((dataset) => ({
      name: String(dataset?.name || '').slice(0, 80),
      keys: (Array.isArray(dataset?.keys) ? dataset.keys : []).slice(0, 100).map((key) => String(key).slice(0, 80)),
      rows: (Array.isArray(dataset?.rows) ? dataset.rows : []).slice(0, 5000)
    }))
    .filter((dataset) => dataset.name);
  const exportSettings = project?.exportSettings && typeof project.exportSettings === 'object'
    ? Object.fromEntries(['appName', 'developer', 'domain', 'repository', 'repositoryOwner', 'repositoryName', 'version']
      .map((key) => [key, String(project.exportSettings[key] || '').slice(0, 180)]))
    : null;
  return {
    id: String(project?.id || ''),
    name: String(project?.name || 'Proyecto'),
    activeScreen: String(project?.activeScreen || screens[0]?.id || ''),
    components,
    chrome: {
      appBar: cleanNode(project?.chrome?.appBar),
      bottomNav: cleanNode(legacyBottomNav),
      drawer: cleanDrawer(project?.chrome?.drawer)
    },
    ...(appIcon ? { appIcon } : {}),
    ...(exportSettings ? { exportSettings } : {}),
    ...(datasets.length ? { datasets } : {}),
    screens
  };
};

const safeExportName = (value) => String(value || 'mi-app')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'mi-app';

const collectScaffoldFiles = async(root, relative = '') => {
  const output = [];
  for (const entry of await readdir(path.join(root, relative), { withFileTypes: true })) {
    const filePath = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) {
      output.push(...await collectScaffoldFiles(root, filePath));
      continue;
    }
    if (filePath.startsWith('src/')) {
      const keep = filePath === 'src/database/themes.js' || filePath.startsWith('src/assets/fonts/');
      if (!keep) continue;
    }
    if (filePath === 'src/app.js' || filePath === 'src/screens' || filePath === 'src/components') continue;
    const bytes = await readFile(path.join(root, filePath));
    const binary = /\.(png|woff2?)$/i.test(filePath);
    output.push({
      path: filePath,
      encoding: binary ? 'base64' : 'utf8',
      content: binary ? bytes.toString('base64') : bytes.toString('utf8')
    });
  }
  return output;
};

const createExportScaffold = async({ appName, developer, domain, repository, version }) => {
  const name = String(appName || 'Mi aplicación').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);
  const slug = safeExportName(name);
  const repo = String(repository || '').trim();
  if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Repositorio OTA inválido.');
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(String(version || '1.0.0'))) {
    throw new Error('La versión debe tener formato semántico, por ejemplo 1.0.0.');
  }
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'fletbox-export-'));
  try {
    const args = [path.join(FRAMEWORK_ROOT, 'bin/cli.js'), 'create', slug, '--blank'];
    if (repo) args.push('--repo', repo);
    await execFileAsync(process.execPath, args, { cwd: tempRoot, timeout: 120_000, maxBuffer: 4 * 1024 * 1024 });
    const projectRoot = path.join(tempRoot, slug);
    const files = await collectScaffoldFiles(projectRoot);
    const replaceText = (file, transform) => {
      const entry = files.find((item) => item.path === file && item.encoding === 'utf8');
      if (entry) entry.content = transform(entry.content);
    };
    const setJson = (file, transform) => replaceText(file, (content) => JSON.stringify(transform(JSON.parse(content)), null, 2) + '\n');
    setJson('package.json', (value) => ({
      ...value,
      name: slug,
      version: version || '1.0.0',
      author: developer || value.author,
      scripts: { ...value.scripts, dev: 'flet-box run-spa', start: 'flet-box run-spa' },
      ...(repo ? { repository: { type: 'git', url: 'https://github.com/' + repo + '.git' } } : {})
    }));
    setJson('manifest.json', (value) => ({ ...value, name, short_name: name.slice(0, 12) }));
    setJson('capacitor.config.json', (value) => ({ ...value, appName: name }));
    let customHost = '';
    if (domain) {
      const host = String(domain).trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
      if (host && /^[a-z0-9.-]+(?::\d+)?$/i.test(host)) {
        customHost = host;
        files.push({ path: 'CNAME', encoding: 'utf8', content: host + '\n' });
      } else throw new Error('Dominio inválido.');
    }
    if (customHost) {
      setJson('fletbox.config.json', (value) => ({
        ...value,
        update: { ...value.update, url: 'https://' + customHost + '/' }
      }));
    }
    const htmlName = name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    replaceText('index.html', (content) => content
      .replaceAll(slug, htmlName)
      .replace('content="Your name"', 'content="' + String(developer || '').replace(/["<>]/g, '') + '"'));
    replaceText('run.sh', () => '#!/bin/sh\nexec flet-box run-spa "$@"\n');
    replaceText('README.md', (content) => content
      .replaceAll(slug, name)
      .replace(/^# .*$/m, '# ' + name + '\n\n' +
        '## Ejecutar desde el framework enlazado\n\n' +
        'Desde la carpeta del framework ejecuta npm link; después, en esta carpeta, ejecuta npm link flet-box y flet-box run-spa.\n\n' +
        'La entrada principal es src/main.js: allí se configura AdaptiveScaffold y sus rutas. Cada lienzo se exporta a src/screens/.'));
    replaceText('.github/workflows/build.yml', (content) => content.replaceAll(slug, name));
    replaceText('.github/workflows/build.yml', (content) => content.replace(
      '      - name: Upload Pages artifact',
      '      - name: Copy custom domain to artifact\n        run: if [ -f CNAME ]; then cp CNAME www/CNAME; fi\n\n      - name: Upload Pages artifact'
    ));
    return { files, appName: name, slug };
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
};

const writeState = async(state) => {
  const projects = (Array.isArray(state?.projects) ? state.projects : []).map(cleanProject);
  await mkdir(PROJECTS_ROOT, { recursive: true });

  const keepProjects = new Set(projects.map((project) => safeId(project.id)));
  for (const entry of await readdir(PROJECTS_ROOT, { withFileTypes: true })) {
    if (entry.isDirectory() && !keepProjects.has(entry.name)) {
      await rm(path.join(PROJECTS_ROOT, entry.name), { recursive: true, force: true });
    }
  }

  await writeFile(
    path.join(PROJECTS_ROOT, 'index.json'),
    `${JSON.stringify({
      activeProject: String(state?.activeProject || projects[0]?.id || ''),
      projects: projects.map(({ id, name }) => ({ id, name }))
    }, null, 2)}\n`
  );

  for (const project of projects) {
    const dir = path.join(PROJECTS_ROOT, safeId(project.id));
    const screensDir = path.join(dir, 'screens');
    await mkdir(screensDir, { recursive: true });

    // project.json conserva TODO el árbol serializado. Los .js son el artefacto
    // modular que CodeViewer enseña y que se puede copiar a una app real.
    await writeFile(
      path.join(dir, 'project.json'),
      `${JSON.stringify(project, null, 2)}\n`
    );

    const keepScreens = new Set();
    for (const screen of project.screens) {
      const file = `${safeId(screen.id)}-${slug(screen.name)}.js`;
      keepScreens.add(file);
      await writeFile(path.join(screensDir, file), `${screen.code || '// Sin código generado\n'}\n`);
    }
    for (const file of await readdir(screensDir)) {
      if (!keepScreens.has(file)) await rm(path.join(screensDir, file), { force: true });
    }
  }
};

const readState = async() => {
  const index = await readJson(path.join(PROJECTS_ROOT, 'index.json'), null);
  const ids = Array.isArray(index?.projects)
    ? index.projects.map((item) => item.id)
    : (await readdir(PROJECTS_ROOT, { withFileTypes: true }).catch (() => []))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);

  const projects = [];
  for (const id of ids) {
    const project = await readJson(path.join(PROJECTS_ROOT, safeId(id), 'project.json'), null);
    if (project) projects.push(cleanProject(project));
  }
  return {
    activeProject: String(index?.activeProject || projects[0]?.id || ''),
    projects
  };
};

// ---- Marketplace de componentes -------------------------------------------
// El índice guarda metadatos y el árbol del widget; el código vive en su propio
// .js para que se pueda copiar tal cual a una app real.
const componentMeta = ({ code, ...meta }) => meta;

const writeComponentIndex = async(items) => {
  await mkdir(COMPONENTS_ROOT, { recursive: true });
  await writeFile(
    COMPONENT_INDEX,
    `${JSON.stringify(items.map(componentMeta), null, 2)}\n`
  );
};

const readComponents = async() => {
  await mkdir(COMPONENTS_ROOT, { recursive: true });
  let meta = await readJson(COMPONENT_INDEX, null);
  if (!Array.isArray(meta)) {
    meta = SEED_COMPONENTS.map(componentMeta);
    await writeComponentIndex(meta);
    for (const seed of SEED_COMPONENTS) {
      await writeFile(path.join(COMPONENTS_ROOT, `${safeId(seed.id)}.js`), `${seed.code}\n`);
    }
  }
  const items = [];
  for (const entry of meta) {
    const code = await readFile(
      path.join(COMPONENTS_ROOT, `${safeId(entry.id)}.js`),
      'utf8'
    ).catch (() => '');
    items.push({ ...entry, downloads: Number(entry.downloads || 0), code });
  }
  return items.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
};

let componentQueue = Promise.resolve();
const queueComponent = (task) => {
  const run = componentQueue.then(task, task);
  componentQueue = run.catch ((error) => {
    console.error('No se pudo actualizar el marketplace:', error);
  });
  return run;
};

const saveComponent = async(payload = {}) => {
  const items = await readComponents();
  const id = safeId(payload.id || `component-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const code = String(payload.code || '').slice(0, 20000);
  if (!code.trim()) throw new Error('El componente no trae código');

  const tags = (Array.isArray(payload.tags) ? payload.tags : String(payload.tags || '').split(','))
    .map((tag) => String(tag).trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, 8);
  const now = Date.now();
  const previous = items.find((item) => item.id === id);
  const meta = {
    id,
    name: String(payload.name || '').trim().slice(0, 80) || 'Componente sin nombre',
    description: String(payload.description || '').trim().slice(0, 240),
    tags,
    author: String(payload.author || '').trim().slice(0, 40) || 'Anónimo',
    category: String(payload.category || 'component').trim().slice(0, 40) || 'component',
    createdAt: previous?.createdAt || now,
    updatedAt: now,
    downloads: Number(previous?.downloads || 0),
    tree: payload.tree && typeof payload.tree === 'object' ? cleanNode(payload.tree) : null
  };

  const next = previous
    ? items.map((item) => (item.id === id ? meta : item))
    : [meta, ...items];
  await writeFile(path.join(COMPONENTS_ROOT, `${id}.js`), `${code}\n`);
  await writeComponentIndex(next);
  return { ...meta, code };
};

const touchComponent = async(id) => {
  const target = safeId(id);
  const items = await readComponents();
  const found = items.find((item) => item.id === target);
  if (!found) return null;
  found.downloads = Number(found.downloads || 0) + 1;
  await writeComponentIndex(items);
  return found;
};

const removeComponent = async(id) => {
  const target = safeId(id);
  const items = await readComponents();
  if (!items.some((item) => item.id === target)) return false;
  await rm(path.join(COMPONENTS_ROOT, `${target}.js`), { force: true });
  await writeComponentIndex(items.filter((item) => item.id !== target));
  return true;
};

// ---- Plantillas del marketplace -------------------------------------------
// Una plantilla es una pantalla completa lista para aplicar: guarda el mismo
// par que un componente (metadatos + árbol en el índice, código en su .js),
// pero su árbol es la composición entera de una screen, no una pieza suelta.
const templateMeta = ({ code, ...meta }) => meta;

const writeTemplateIndex = async(items) => {
  await mkdir(TEMPLATES_ROOT, { recursive: true });
  await writeFile(
    TEMPLATE_INDEX,
    `${JSON.stringify(items.map(templateMeta), null, 2)}\n`
  );
};

const readTemplates = async() => {
  await mkdir(TEMPLATES_ROOT, { recursive: true });
  let meta = await readJson(TEMPLATE_INDEX, null);
  if (!Array.isArray(meta)) {
    meta = [];
    await writeTemplateIndex(meta);
  }
  const items = [];
  for (const entry of meta) {
    const code = await readFile(
      path.join(TEMPLATES_ROOT, `${safeId(entry.id)}.js`),
      'utf8'
    ).catch (() => '');
    items.push({ ...entry, downloads: Number(entry.downloads || 0), code });
  }
  return items.sort((a, b) =>
    (Number(a.order ?? 999) - Number(b.order ?? 999)) ||
    (Number(b.createdAt || 0) - Number(a.createdAt || 0)));
};

const cleanTemplateList = (value, transform) => (Array.isArray(value) ? value : String(value || '').split(','))
  .map((entry) => transform(String(entry || '').trim()))
  .filter(Boolean);

const saveTemplate = async(payload = {}) => {
  const items = await readTemplates();
  const id = safeId(payload.id || `template-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const code = String(payload.code || '').slice(0, 80000);
  if (!code.trim()) throw new Error('La plantilla no trae código');

  const now = Date.now();
  const previous = items.find((item) => item.id === id);
  const meta = {
    id,
    name: String(payload.name || '').trim().slice(0, 80) || 'Plantilla sin nombre',
    description: String(payload.description || '').trim().slice(0, 300),
    tags: cleanTemplateList(payload.tags, (tag) => tag.slice(0, 24)).slice(0, 8),
    author: String(payload.author || '').trim().slice(0, 40) || 'Anónimo',
    category: String(payload.category || 'other').trim().slice(0, 40) || 'other',
    icon: String(payload.icon || 'dashboard').trim().slice(0, 40) || 'dashboard',
    widgets: cleanTemplateList(payload.widgets, (widget) => widget.slice(0, 40)).slice(0, 24),
    sourceComponents: cleanTemplateList(payload.sourceComponents, (componentId) => safeId(componentId)).slice(0, 12),
    order: Number.isFinite(Number(payload.order)) ? Number(payload.order) : 999,
    createdAt: previous?.createdAt || now,
    updatedAt: now,
    downloads: Number(previous?.downloads || 0),
    tree: payload.tree && typeof payload.tree === 'object' ? cleanNode(payload.tree) : null
  };

  const next = previous
    ? items.map((item) => (item.id === id ? meta : item))
    : [...items, meta];
  await writeFile(path.join(TEMPLATES_ROOT, `${id}.js`), `${code}\n`);
  await writeTemplateIndex(next);
  return { ...meta, code };
};

const touchTemplate = async(id) => {
  const target = safeId(id);
  const items = await readTemplates();
  const found = items.find((item) => item.id === target);
  if (!found) return null;
  found.downloads = Number(found.downloads || 0) + 1;
  await writeTemplateIndex(items);
  return found;
};

const removeTemplate = async(id) => {
  const target = safeId(id);
  const items = await readTemplates();
  if (!items.some((item) => item.id === target)) return false;
  await rm(path.join(TEMPLATES_ROOT, `${target}.js`), { force: true });
  await writeTemplateIndex(items.filter((item) => item.id !== target));
  return true;
};

let writeQueue = Promise.resolve();
const queueWrite = (state) => {
  writeQueue = writeQueue.then(() => writeState(state)).catch ((error) => {
    console.error('No se pudo guardar el estado:', error);
    throw error;
  });
  return writeQueue;
};

const resolveAppFile = (urlPath) => {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const relative = decoded === '/' || !path.extname(decoded) ? '/index.html' : decoded;
  const resolved = path.resolve(APP_ROOT, `.${relative}`);
  if (resolved !== APP_ROOT && !resolved.startsWith(`${APP_ROOT}${path.sep}`)) return null;
  return resolved;
};

const serveApp = async(req, res) => {
  const requested = resolveAppFile(new URL(req.url, 'http://localhost').pathname);
  if (!requested) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Fuera de la raíz de la app');
  }

  for (const candidate of [requested, path.join(APP_ROOT, 'index.html')]) {
    try {
      const data = await readFile(candidate);
      const type = MIME[path.extname(candidate).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      return res.end(data);
    } catch {
      // Prueba el fallback de SPA; si tampoco está, acaba en 404.
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  return res.end('No encontrado');
};

const routes = Api({
  '/api/health': {
    GET: () => ({
      ok: true,
      appRoot: APP_ROOT,
      projectsRoot: PROJECTS_ROOT,
      componentsRoot: COMPONENTS_ROOT
    })
  },
  '/api/state': {
    GET: {
      handler: () => readState(),
      tag: 'projects',
      description: 'Lee todos los proyectosserializados'
    },
    PUT: {
      // El server nativo reparte los campos del body en el contexto; no hay
      // una clave `body` suelta, así que se leen `projects` y `activeProject`.
      handler: ({ projects, activeProject }) =>
          queueWrite({ projects, activeProject }).then(() => ({ ok: true })),
      tag: 'projects',
      description: 'Guarda proyectos, screens y código modular',
      example: { activeProject: 'project-1', projects: [] },
      responseExample: { ok: true }
    }
  },
  '/api/export-scaffold': {
    POST: {
      handler: async({ appName, developer, domain, repository, version }) => {
        try {
          return await createExportScaffold({ appName, developer, domain, repository, version });
        } catch (error) {
          return { error: error.message || 'No se pudo crear el scaffold.' };
        }
      },
      tag: 'projects',
      description: 'Prepara la estructura de proyecto oficial de FletBox CLI'
    }
  },
  '/api/components': {
    GET: {
      handler: async() => ({ items: await readComponents() }),
      tag: 'marketplace',
      description: 'Lista los componentes publicados con su código'
    },
    POST: {
      // El contexto ya trae `name`, `code`, `tree`, etc. del body del POST.
      handler: ({ id, name, description, tags, author, category, code, tree }) =>
        queueComponent(() => saveComponent({ id, name, description, tags, author, category, code, tree }))
          .then((item) => ({ ok: true, item })),
      tag: 'marketplace',
      description: 'Publica un componente del Studio',
      example: {
        name: 'Tarjeta de métrica',
        description: 'Card con título y chip',
        tags: ['card', 'stats'],
        author: 'Ana',
        code: "import { Card } from 'flet-box';",
        tree: null
      },
      responseExample: { ok: true }
    }
  },
  '/api/components/:id/copy': {
    POST: {
      handler: ({ id }) => queueComponent(() => touchComponent(id))
        .then((item) => ({ ok: true, item })),
      tag: 'marketplace',
      description: 'Cuenta una copia del componente'
    }
  },
  '/api/components/:id': {
    GET: {
      handler: async({ id }) => {
        const items = await readComponents();
        const item = items.find((entry) => entry.id === safeId(id));
        return item ? { item, code: item.code } : { error: 'Componente no encontrado' };
      },
      tag: 'marketplace',
      description: 'Lee un componente y su código'
    },
    DELETE: {
      handler: ({ id }) => queueComponent(() => removeComponent(id))
        .then((ok) => ({ ok })),
      tag: 'marketplace',
      description: 'Elimina un componente publicado'
    }
  },
  '/api/templates': {
    GET: {
      handler: async() => ({ items: await readTemplates() }),
      tag: 'marketplace',
      description: 'Lista las plantillas de pantalla completa con su código'
    },
    POST: {
      // El contexto ya trae `name`, `code`, `tree`, etc. del body del POST.
      handler: ({ id, name, description, tags, author, category, icon, widgets, sourceComponents, order, code, tree }) =>
        queueComponent(() => saveTemplate({ id, name, description, tags, author, category, icon, widgets, sourceComponents, order, code, tree }))
          .then((item) => ({ ok: true, item })),
      tag: 'marketplace',
      description: 'Publica una plantilla de pantalla completa',
      example: {
        name: 'Panel financiero',
        description: 'Saldo, gráfico, tabla y acciones rápidas',
        tags: ['finanzas', 'dashboard'],
        author: 'FletBox Studio',
        category: 'finanzas',
        icon: 'account_balance_wallet',
        widgets: ['Chart', 'DataTable'],
        sourceComponents: ['dashboards-saldo'],
        code: "import { Column } from 'flet-box';",
        tree: null
      },
      responseExample: { ok: true }
    }
  },
  '/api/templates/:id/copy': {
    POST: {
      handler: ({ id }) => queueComponent(() => touchTemplate(id))
        .then((item) => ({ ok: true, item })),
      tag: 'marketplace',
      description: 'Cuenta una aplicación de la plantilla'
    }
  },
  '/api/templates/:id': {
    GET: {
      handler: async({ id }) => {
        const items = await readTemplates();
        const item = items.find((entry) => entry.id === safeId(id));
        return item ? { item, code: item.code } : { error: 'Plantilla no encontrada' };
      },
      tag: 'marketplace',
      description: 'Lee una plantilla y su código'
    },
    DELETE: {
      handler: ({ id }) => queueComponent(() => removeTemplate(id))
        .then((ok) => ({ ok })),
      tag: 'marketplace',
      description: 'Elimina una plantilla publicada'
    }
  }
});

// Ruta final del propio flet-box-server: cualquier GET que no sea API sirve la
// SPA. Se añade después de Api() para que las rutas exactas sigan ganando.
routes['GET:static'] = {
  method: 'GET',
  // Devolver la promesa es obligatorio: createServer() espera el thenable y
  // sólo responde JSON si el handler no escribió nada por su cuenta.
  handler: (req, res) => serveApp(req, res),
  middleware: [],
  tag: 'spa',
  description: 'SPA de flet-box-UI',
  originalPath: '/*',
  regex: /^.*$/,
  paramNames: ['_'],
  schemas: {},
  responses: {}
};

runServer(routes, {
  port: PORT,
  cors: true,
  docs: true,
  // El sanitizador del framework quita llaves, paréntesis y comillas: sin esto
  // destruiría el código JS generado que viaja en el cuerpo del PUT.
  cleanInput: false
});
