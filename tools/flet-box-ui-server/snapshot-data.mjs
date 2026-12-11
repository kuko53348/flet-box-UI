// Snapshot del catálogo para el despliegue estático (GitHub Pages).
//
// El servidor Node no puede correr en Pages, pero el marketplace y las
// plantillas son datos de lectura: este script fusiona cada catálogo
// (index.json de metadatos + <id>.js con el código) en un solo JSON que
// el build publica en www/api-data/. El cliente del Studio lo usa como
// fallback cuando la API en vivo no responde (p. ej. en producción
// estática), manteniendo el marketplace funcional sin servidor.
//
// Uso: node tools/flet-box-ui-server/snapshot-data.mjs <carpeta-destino>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = process.argv[2] || path.join(here, '..', '..', 'www', 'api-data');

const snapshot = async(kind) => {
    const dir = path.join(here, kind);
    let meta = [];
    try {
        meta = JSON.parse(await readFile(path.join(dir, 'index.json'), 'utf8'));
    } catch {
        meta = [];
    }
    const items = [];
    for (const entry of Array.isArray(meta) ? meta : []) {
        let code = '';
        try {
            code = await readFile(path.join(dir, `${entry.id}.js`), 'utf8');
        } catch {
            code = '';
        }
        items.push({ ...entry, code });
    }
    return items;
};

await mkdir(outDir, { recursive: true });
const components = await snapshot('components');
const templates = await snapshot('templates');
await writeFile(path.join(outDir, 'components.json'), `${JSON.stringify({ items: components }, null, 2)}\n`);
await writeFile(path.join(outDir, 'templates.json'), `${JSON.stringify({ items: templates }, null, 2)}\n`);
console.log(`api-data snapshot: ${components.length} componentes, ${templates.length} plantillas -> ${outDir}`);
