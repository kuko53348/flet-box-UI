import { projectComponentFiles, projectModule, projectReusableComponentFiles, projectScreenFiles } from './serialize.js';
import { prepareProjectForExport } from './index.js';

const encoder = new TextEncoder();
const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
        let value = n;
        for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
        table[n] = value >>> 0;
    }
    return table;
})();
const crc32 = (bytes) => {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
};
const join = (chunks) => {
    const result = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
    return result;
};
const u16 = (view, offset, value) => view.setUint16(offset, value, true);
const u32 = (view, offset, value) => view.setUint32(offset, value >>> 0, true);

const makeZip = (files) => {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    const date = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const [name, content] of files) {
        const nameBytes = encoder.encode(name);
        const data = content instanceof Uint8Array ? content : encoder.encode(String(content));
        const checksum = crc32(data);
        const local = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(local.buffer);
        u32(lv, 0, 0x04034b50); u16(lv, 4, 20); u16(lv, 6, 0x0800); u16(lv, 8, 0);
        u16(lv, 10, time); u16(lv, 12, date); u32(lv, 14, checksum);
        u32(lv, 18, data.length); u32(lv, 22, data.length); u16(lv, 26, nameBytes.length);
        local.set(nameBytes, 30);
        localParts.push(local, data);
        const central = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(central.buffer);
        u32(cv, 0, 0x02014b50); u16(cv, 4, 20); u16(cv, 6, 20); u16(cv, 8, 0x0800);
        u16(cv, 10, 0); u16(cv, 12, time); u16(cv, 14, date); u32(cv, 16, checksum);
        u32(cv, 20, data.length); u32(cv, 24, data.length); u16(cv, 28, nameBytes.length);
        u32(cv, 42, offset); central.set(nameBytes, 46); centralParts.push(central);
        offset += local.length + data.length;
    }
    const directory = join(centralParts);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    u32(ev, 0, 0x06054b50); u16(ev, 8, files.length); u16(ev, 10, files.length);
    u32(ev, 12, directory.length); u32(ev, 16, offset);
    return new Blob([join(localParts), directory, end], { type: 'application/zip' });
};

const loadImage = (source) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo abrir la imagen del icono.'));
    image.src = source;
});
const png = async(image, size, maskable = false) => {
    // OffscreenCanvas: sin elemento DOM a mano, no se monta en el árbol.
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (maskable) {
        ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, size, size);
        const inset = size * 0.1;
        ctx.drawImage(image, inset, inset, size - inset * 2, size - inset * 2);
    } else ctx.drawImage(image, 0, 0, size, size);
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    const buffer = await blob.arrayBuffer();
    return new Uint8Array(buffer);
};
const slug = (value) => String(value || 'proyecto').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'proyecto';
const download = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    // No existe widget <a download>; ancla temporal fuera del árbol del framework.
    const anchor = /** @type {HTMLAnchorElement} */ (document.createElementNS('http://www.w3.org/1999/xhtml', 'a'));
    anchor.href = url; anchor.download = filename; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
};

// Contrato obligatorio del ZIP: la generación puede cambiar con el tiempo,
// pero nunca debe volver a mezclar el scaffold, las pantallas y su contenido.
export const validateProjectExportStructure = (project, files) => {
    const fileMap = new Map(files.map(([name, content]) => [
        name,
        typeof content === 'string' ? content : ''
    ]));
    const fail = (message) => { throw new Error(`Estructura de exportación inválida: ${message}`); };
    const main = fileMap.get('src/main.js');
    if (!main || !main.includes('AdaptiveScaffold')) fail('src/main.js debe iniciar la aplicación con AdaptiveScaffold.');
    if ((main.match(/const appBar =/g) || []).length !== 1 || (main.match(/const bottomBar =/g) || []).length !== 1) {
        fail('AppBar y BottomNavigation deben declararse una sola vez en el scaffold global.');
    }
    if (!/\n\s*appBar,\n/.test(main) || !/\n\s*bottomBar,\n/.test(main)) {
        fail('AdaptiveScaffold debe recibir las barras globales appBar y bottomBar.');
    }

    const screens = Array.isArray(project?.screens) ? project.screens : [];
    const reusableComponents = Array.isArray(project?.components) ? project.components : [];
    const reusableIds = new Set(reusableComponents.map((component) => String(component?.id || '')));
    if (reusableIds.size !== reusableComponents.length || reusableIds.has('')) {
        fail('cada componente reutilizable debe tener un id único.');
    }
    const checkReferences = (nodes) => {
        for (const node of nodes || []) {
            if (node?.componentId && !reusableIds.has(String(node.componentId))) {
                fail(`la instancia ${node.name || node.type || 'Component'} referencia un componente que no existe.`);
            }
            checkReferences(node?.children);
        }
    };
    for (const screen of screens) checkReferences(screen?.canvas);
    for (const component of reusableComponents) {
        if (!component.tree) fail(`el componente ${component.name || component.id} no tiene una definición.`);
        checkReferences([component.tree]);
    }
    const expectedRoutes = screens.length + (screens.length ? 1 : 0);
    // The generator prints a visible bar as a factory function
    // (`appBar: () => AppBar({...})`, possibly multi-line) and a hidden one
    // as `false`; both are explicit declarations. Counting only literals
    // rejected every project with chrome showing on any screen.
    const routeStarts = [...main.matchAll(/\n\s*"[^"]+": \{ body: Screen\d+,/g)];
    if (routeStarts.length !== expectedRoutes) {
        fail('cada ruta debe declarar explícitamente appBar y bottomBar como true o false.');
    }
    routeStarts.forEach((routeStart, index) => {
        const chunk = main.slice(routeStart.index, routeStarts[index + 1]?.index ?? main.length);
        if (!/appBar:/.test(chunk) || !/bottomBar:/.test(chunk)) {
            fail('cada ruta debe declarar explícitamente appBar y bottomBar como true o false.');
        }
    });

    for (const path of fileMap.keys()) {
        if (!path.startsWith('src/screens/') || !path.endsWith('.js')) continue;
        const screen = fileMap.get(path) || '';
        const match = screen.match(/import ScreenContent from '\.\.\/components\/([^']+)';/);
        if (!match || screen.trim() !== [
            screen.split('\n')[0],
            '// Mantén el contenido visual en src/components.',
            `import ScreenContent from '../components/${match?.[1] || ''}';`,
            '',
            'export default() => ScreenContent();',
            ''
        ].join('\n').trim()) fail(`${path} debe ser un esqueleto que delegue su contenido a src/components/.`);
        if (!fileMap.has(`src/components/${match[1]}`)) fail(`${path} referencia un componente que no se exportó.`);
    }

    if (screens.length && !fileMap.has('src/components/RootContent.js')) {
        fail('el contenido de la pantalla raíz debe existir en src/components/RootContent.js.');
    }
    const resolveImport = (sourcePath, specifier) => {
        if (!specifier.startsWith('.')) return null;
        const parts = sourcePath.split('/').slice(0, -1);
        for (const part of specifier.split('/')) {
            if (!part || part === '.') continue;
            if (part === '..') parts.pop();
            else parts.push(part);
        }
        return parts.join('/');
    };
    for (const [sourcePath, source] of fileMap) {
        const isGeneratedAppModule = sourcePath === 'src/app.js' || sourcePath === 'src/main.js' ||
            sourcePath.startsWith('src/screens/') || sourcePath.startsWith('src/components/');
        if (!isGeneratedAppModule) continue;
        for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
            const target = resolveImport(sourcePath, match[1]);
            if (target && !fileMap.has(target)) fail(`${sourcePath} importa ${match[1]}, pero ese módulo no está en el ZIP.`);
        }
    }
    if (!fileMap.has('PROJECT_STRUCTURE.md')) fail('falta el documento con las reglas de estructura.');
    const reusableFileCount = [...fileMap.keys()].filter((path) => path.startsWith('src/components/reusable/') && path.endsWith('.js')).length;
    if (reusableFileCount !== reusableComponents.length) fail('cada componente reutilizable debe exportarse una sola vez.');
    return true;
};

// Assets referenced from the canvas (Image src, bgImage url(...)) live in
// the builder's own assets/ folder; the exported app must carry them too,
// or every such image 404s there.
const collectAssetRefs = (nodes, refs = new Set()) => {
    for (const node of nodes || []) {
        for (const value of Object.values(node?.props || {})) {
            if (typeof value !== 'string') continue;
            if (/^assets\/[\w.\-/]+$/.test(value.trim())) refs.add(value.trim());
            for (const match of value.matchAll(/url\(['"]?(assets\/[\w.\-/]+)['"]?\)/g)) refs.add(match[1]);
        }
        collectAssetRefs(node?.children, refs);
    }
    return refs;
};
const loadProjectAssets = async(project) => {
    const refs = new Set();
    for (const screen of project?.screens || []) collectAssetRefs(screen.canvas, refs);
    for (const component of project?.components || []) collectAssetRefs([component.tree], refs);
    const files = [];
    for (const ref of refs) {
        try {
            const response = await fetch('/' + ref);
            if (!response.ok) continue;
            files.push([ref, new Uint8Array(await response.arrayBuffer())]);
        } catch {
            // An asset that only exists on the builder machine must not
            // sink the whole export.
        }
    }
    return files;
};

const fetchText = async(path) => {
    try {
        const response = await fetch('/' + path);
        return response.ok ? await response.text() : null;
    } catch {
        return null;
    }
};

// Lockfile transposed from the installed framework's own lock: root =
// this app's template deps, the flet-box entry pinned to the installed
// version, plus its real runtime subtree (chokidar/ws/readdirp) with
// registry resolutions intact. The Capacitor/Sharp subtrees are completed
// by the first npm install; shipping the lock is what makes `npm audit`
// work in the exported folder at all (ENOLOCK otherwise). Neither the
// server scaffold (flet-box create) nor the fallback ships one, so the
// exporter synthesizes it for both paths.
const synthesizeLockfile = async(appName, fletVersion) => {
    const fwLockText = await fetchText('node_modules/flet-box/package-lock.json');
    if (!fwLockText) return null;
    try {
        const fwLock = JSON.parse(fwLockText);
        const fwDeps = fwLock.packages?.['']?.dependencies || {};
        const packages = {
            '': {
                name: slug(appName),
                version: '1.0.0',
                dependencies: { '@capacitor/android': '^7.0.0', '@capacitor/core': '^7.0.0', '@capacitor/ios': '^7.0.0', 'flet-box': fletVersion },
                devDependencies: { '@capacitor/cli': '^7.0.0', sharp: '^0.35.5' },
                engines: { node: '>=20.9.0' }
            },
            'node_modules/flet-box': { version: fletVersion, dependencies: fwDeps }
        };
        const wanted = new Set(Object.keys(fwDeps));
        const queue = [...wanted];
        while (queue.length) {
            const name = queue.shift();
            const entry = fwLock.packages?.[`node_modules/${name}`];
            if (!entry) continue;
            packages[`node_modules/${name}`] = entry;
            for (const dep of Object.keys(entry.dependencies || {})) {
                if (!wanted.has(dep)) {
                    wanted.add(dep);
                    queue.push(dep);
                }
            }
        }
        return JSON.stringify({ name: slug(appName), version: '1.0.0', lockfileVersion: 3, requires: true, packages }, null, 2);
    } catch {
        return null;
    }
};

// The scaffold normally comes from the server endpoint, but that endpoint
// does not exist on every deployment (a static serve answers the SPA
// fallback HTML instead). Fall back to assembling the same shell from the
// builder's own files, so Exportar always produces a runnable folder.
const loadScaffold = async(settings) => {
    try {
        const response = await fetch('/api/export-scaffold', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings)
        });
        if (response.ok && (response.headers.get('content-type') || '').includes('json')) {
            const scaffold = await response.json();
            if (!scaffold.error && Array.isArray(scaffold.files)) return scaffold.files;
        }
    } catch {
        // Sin endpoint: se ensambla el shell desde el propio builder.
    }
    const appName = settings.appName || 'Mi aplicación';
    const files = [];
    const index = await fetchText('index.html');
    if (index) {
        // The dev server injects an initHMR() module into the HTML it
        // serves; in the published app that WebSocket does not exist and
        // the client retries against it 30 times. Strip it on export.
        const content = index
            .replace('<title>flet-box-UI</title>', `<title>${appName}</title>`)
            .replace(/<script type="module">[\s\S]*?initHMR\(\)[\s\S]*?<\/script>/g, '')
            // Relative assets (assets/…) must resolve against the app root,
            // not the current route: after router pushState to
            // /screens/<id> they would 404 under /screens/assets/…
            // `./` keeps subpath deployments (GitHub Pages) working.
            .replace(/<head([^>]*)>/i, (head, attrs) => /<base[\s>]/i.test(index) ? head : `<head${attrs}>\n    <base href="./">`);
        files.push({ path: 'index.html', content });
    }
    const manifestText = await fetchText('manifest.json');
    if (manifestText) {
        let content = manifestText;
        try {
            const manifest = JSON.parse(manifestText);
            manifest.name = appName;
            manifest.short_name = appName;
            manifest.description = `${appName} built with Flet-Box`;
            content = JSON.stringify(manifest, null, 2);
        } catch {
            // Un manifest no-JSON se copia tal cual.
        }
        files.push({ path: 'manifest.json', content });
    }
    const serviceWorker = await fetchText('service-worker.js');
    if (serviceWorker) {
        // loader.js/config.json belong to the builder's OTA system and are
        // not shipped; precaching them only logs 404s on worker install.
        const content = serviceWorker
            .replace(/BASE \+ '(?:loader\.js|config\.json)',\s*/g, '')
            .replace(/['"]\.\/(?:loader\.js|config\.json)['"],?\s*/g, '');
        files.push({ path: 'service-worker.js', content });
    }
    const themes = await fetchText('src/database/themes.js');
    if (themes) files.push({ path: 'src/database/themes.js', content: themes });
    // package.json mirrors the `flet-box create` template exactly (every
    // script target ships below), with flet-box pinned to the version the
    // builder actually runs against (often a linked local framework ahead
    // of the declared range): a stale pin installs a framework that lacks
    // exports the generated code uses, and the exported project's own
    // verify fails.
    let installedVersion = null;
    try {
        installedVersion = JSON.parse((await fetchText('node_modules/flet-box/package.json')) || '{}').version || null;
    } catch {
        // Sin framework legible: se usa la última versión conocida.
    }
    const fletVersion = installedVersion || '1.1.4';
    const templateDependencies = { '@capacitor/android': '^7.0.0', '@capacitor/core': '^7.0.0', '@capacitor/ios': '^7.0.0', 'flet-box': fletVersion };
    const templateDevDependencies = { '@capacitor/cli': '^7.0.0', sharp: '^0.35.5' };
    const templateScripts = {
        predev: 'flet-box check-api --emit-api && flet-box unpack --all --md',
        dev: 'bash run.sh',
        verify: 'flet-box verify',
        check: 'node scripts/check-app.mjs',
        ui: 'node scripts/check-ui.mjs',
        fix: 'flet-box audit-fix',
        metrics: 'flet-box metrics',
        api: 'flet-box unpack --all --md',
        build: 'flet-box createBundle www',
        start: 'npm run dev',
        'android:init': 'npm run build && cap add android',
        'android:sync': 'npm run build && cap sync android && npm run android:icons',
        'android:icons': 'node scripts/sync-android-icons.mjs',
        'android:open': 'cap open android',
        'android:run': 'cap run android',
        'ios:init': 'npm run build && cap add ios',
        'ios:sync': 'npm run build && cap sync ios && npm run ios:icons',
        'ios:icons': 'node scripts/sync-ios-assets.mjs',
        'ios:open': 'cap open ios',
        'ios:run': 'cap run ios'
    };
    files.push({
        path: 'package.json',
        content: JSON.stringify({
            name: slug(appName),
            version: '1.0.0',
            type: 'module',
            scripts: templateScripts,
            dependencies: templateDependencies,
            devDependencies: templateDevDependencies,
            engines: { node: '>=20.9.0' }
        }, null, 2)
    });
    const iconsCss = await fetchText('src/assets/fonts/icons.css');
    if (iconsCss) files.push({ path: 'src/assets/fonts/icons.css', content: iconsCss });
    try {
        const fontResponse = await fetch('/src/assets/fonts/MaterialIcons-Regular.woff2');
        if (fontResponse.ok) {
            const bytes = new Uint8Array(await fontResponse.arrayBuffer());
            let binary = '';
            for (let offset = 0; offset < bytes.length; offset += 0x8000) {
                binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
            }
            files.push({ path: 'src/assets/fonts/MaterialIcons-Regular.woff2', encoding: 'base64', content: btoa(binary) });
        }
    } catch {
        // Sin fuente de iconos el ZIP sale igual; el servidor la repone.
    }

    // The rest of the `flet-box create` structure, fetched from the builder
    // (itself a created app): configs, helper scripts, agent contract and
    // skills. Anything missing is skipped, never fatal.
    const pushFetched = async(from, to = from, transform) => {
        const text = await fetchText(from);
        if (text) files.push({ path: to, content: transform ? transform(text) : text });
    };
    await pushFetched('run.sh');
    await pushFetched('jsconfig.json');
    await pushFetched('.gitignore');
    await pushFetched('fletbox.config.json');
    await pushFetched('capacitor.config.json', 'capacitor.config.json', (text) => {
        try {
            const cfg = JSON.parse(text);
            cfg.appName = appName;
            cfg.appId = `com.fletbox.${slug(appName).replace(/-/g, '.') || 'app'}`;
            return JSON.stringify(cfg, null, 2);
        } catch {
            return text;
        }
    });
    await pushFetched('.github/workflows/build.yml');
    await pushFetched('.github/workflows/build-native.yml');
    await pushFetched('scripts/check-app.mjs');
    await pushFetched('scripts/check-ui.mjs');
    await pushFetched('scripts/sync-android-icons.mjs');
    await pushFetched('scripts/sync-ios-assets.mjs');
    await pushFetched('AGENTS.md', 'AGENTS.md', (text) => text.split('flet-box-UI').join(slug(appName)));
    await pushFetched('AGENTS_FOR_CODE_GEN.md');
    await pushFetched('.claude/CLAUDE.md');
    await pushFetched('.cursor/rules/fletbox.mdc');
    for (const skill of ['fletbox-rules', 'fletbox-design', 'fletbox-motion', 'fletbox-memory']) {
        const skillText = await fetchText(`skills/${skill}/SKILL.md`);
        if (!skillText) continue;
        files.push({ path: `skills/${skill}/SKILL.md`, content: skillText });
        files.push({ path: `.claude/skills/${skill}/SKILL.md`, content: skillText });
        files.push({ path: `.qoder/skills/${skill}/SKILL.md`, content: skillText });
        await pushFetched(`.cursor/rules/${skill}.mdc`);
    }
    await pushFetched('.fletbox/memory/MEMORY.md');
    await pushFetched('.fletbox/memory/notes/baseline.md');
    await pushFetched('.fletbox/memory/notes/current-status.md');
    // Only the cheatsheet travels: api.json/api.md are regenerable with
    // `npm run api` (and predev), and shipping megabytes of generated docs
    // in every ZIP only slows the download down.
    await pushFetched('.fletbox/api/cheatsheet.md');
    files.push({ path: 'README.md', content: `# ${appName}\n\nBuilt with FletBox Studio.\n` });
    const metricsLog = await fetchText('.fletbox/metrics/generations.md');
    files.push({
        path: '.fletbox/metrics/generations.md',
        content: metricsLog ? metricsLog.split('\n').slice(0, 6).join('\n') + '\n' : '# Generations\n'
    });

    const lockContent = await synthesizeLockfile(appName, fletVersion);
    if (lockContent) files.push({ path: 'package-lock.json', content: lockContent });
    return files;
};

export const exportProjectZip = async(project) => {
    project = await prepareProjectForExport(project?.id) || project;
    let image;
    if (project.appIcon && project.appIcon.source) image = await loadImage(project.appIcon.source);
    else image = await loadImage(new URL('/src/assets/icon-512.png', window.location.origin).href);
    const settings = project.exportSettings || {};
    const scaffoldFiles = await loadScaffold({
        appName: settings.appName || project.name || 'Mi aplicación',
        developer: settings.developer || '',
        domain: settings.domain || '',
        repository: settings.repository || '',
        version: settings.version || '1.0.0'
    });
    // Both scaffold sources (server endpoint and assembled fallback) get
    // the same guarantees: flet-box pinned to the installed version (a
    // template range installs a published framework that may lack exports
    // the generated code uses), no dev-server HMR injection, and a <base>
    // so relative assets resolve from nested routes, not /screens/assets/…
    let installedVersion = null;
    try {
        installedVersion = JSON.parse((await fetchText('node_modules/flet-box/package.json')) || '{}').version || null;
    } catch {
        // Sin framework legible: se conserva la versión del scaffold.
    }
    const normalizeScaffoldEntry = ([path, content]) => {
        if (typeof content !== 'string') return [path, content];
        if (path === 'package.json' && installedVersion) {
            try {
                const pkg = JSON.parse(content);
                pkg.dependencies = { ...(pkg.dependencies || {}), 'flet-box': installedVersion };
                return [path, JSON.stringify(pkg, null, 2) + '\n'];
            } catch {
                return [path, content];
            }
        }
        if (path === 'index.html') {
            const based = /<base[\s>]/i.test(content)
                ? content
                : content.replace(/<head([^>]*)>/i, '<head$1>\n    <base href="./">');
            return [path, based.replace(/<script type="module">[\s\S]*?initHMR\(\)[\s\S]*?<\/script>/g, '')];
        }
        return [path, content];
    };
    const files = scaffoldFiles
        .filter((entry) => !entry.path.startsWith('src/') ||
            entry.path === 'src/database/themes.js' ||
            entry.path.startsWith('src/assets/fonts/'))
        .filter((entry) => entry.path !== 'assets/logo.png')
        // Regenerable API docs (megabytes) stay out of the ZIP on both
        // scaffold paths; cheatsheet.md is the one that travels.
        .filter((entry) => entry.path !== '.fletbox/api/api.json' && entry.path !== '.fletbox/api/api.md')
        .map((entry) => [entry.path, entry.encoding === 'base64'
            ? Uint8Array.from(atob(entry.content), char => char.charCodeAt(0))
            : entry.content])
        .map(normalizeScaffoldEntry);
    const appName = String(settings.appName || project.name || 'Mi aplicación');
    const folder = slug(appName);
    const assetFiles = await loadProjectAssets(project);
    // The server scaffold (flet-box create) ships no lockfile either; add
    // the synthesized one so npm audit works in the exported folder.
    if (!scaffoldFiles.some((entry) => entry.path === 'package-lock.json')) {
        const lockContent = await synthesizeLockfile(appName, installedVersion || '1.1.4');
        if (lockContent) files.push(['package-lock.json', lockContent]);
    }
    files.push(
        ['src/app.js', "import './main.js';\n"],
        ['src/main.js', projectModule(project, { externalScreens: true, appName })],
        ...projectScreenFiles(project, appName).map((entry) => [entry.path, entry.content]),
        ...projectComponentFiles(project, appName).map((entry) => [entry.path, entry.content]),
        ...projectReusableComponentFiles(project).map((entry) => [entry.path, entry.content]),
        ['PROJECT_STRUCTURE.md', [
            '# Estructura obligatoria del proyecto',
            '',
            'Esta arquitectura es la regla del proyecto exportado.',
            '',
            '- `src/main.js` es la única raíz de la app y declara un `AdaptiveScaffold`.',
            '- `appBar` y `bottomBar` se configuran una sola vez en el scaffold global.',
            '- Cada ruta declara siempre `appBar: true|false` y `bottomBar: true|false`; no omitas esas opciones.',
            '- `true` muestra el elemento global en esa pantalla; `false` lo oculta sin eliminarlo del proyecto.',
            '- `src/screens/` contiene esqueletos de pantalla y enruta a su componente de contenido.',
            '- El contenido visual vive en `src/components/`; no construyas el lienzo dentro de los módulos de `screens`.',
            '- Cada componente tomado del marketplace se define una sola vez en `src/components/reusable/`; las pantallas solo guardan instancias con props propias.',
            '- Usa la galería `Mis componentes` del drawer para insertar una instancia existente en otra pantalla.',
            '- Al agregar AppBar o BottomNavigation desde Studio se reemplaza el elemento global y se activa en todas las pantallas. Cada pantalla puede ocultarlo cambiando su booleano.',
            '',
            'Ejemplo de ruta:',
            '',
            '```js',
            "'/': { body: RootScreen, appBar: false, bottomBar: false },",
            "'/profile': { body: ProfileScreen, appBar: true, bottomBar: true },",
            '```',
            ''
        ].join('\n')],
        ['src/assets/icon-192.png', await png(image, 192)],
        ['src/assets/icon-192-maskable.png', await png(image, 192, true)],
        ['src/assets/icon-512.png', await png(image, 512)],
        ['src/assets/icon-512-maskable.png', await png(image, 512, true)],
        ['assets/logo.png', await png(image, 1024, true)],
        ...assetFiles
    );
    validateProjectExportStructure(project, files);
    download(makeZip(files), folder + '.zip');
};

export const optimizeAppIcon = async(file) => {
    if (!file || !String(file.type || '').startsWith('image/')) throw new Error('Selecciona una imagen.');
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.floor((bitmap.width - side) / 2);
    const sy = Math.floor((bitmap.height - side) / 2);
    // OffscreenCanvas: sin elemento DOM a mano.
    const canvas = new OffscreenCanvas(512, 512);
    canvas.getContext('2d').drawImage(bitmap, sx, sy, side, side, 0, 0, 512, 512);
    bitmap.close();
    let blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.76 });
    if (blob && blob.size > 320_000) blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.58 });
    if (blob && blob.size > 320_000) {
        const smaller = new OffscreenCanvas(384, 384);
        smaller.getContext('2d').drawImage(canvas, 0, 0, 384, 384);
        blob = await smaller.convertToBlob({ type: 'image/webp', quality: 0.62 });
    }
    if (!blob || blob.size > 330_000) throw new Error('La imagen no se pudo reducir lo suficiente. Prueba otra.');
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        reader.readAsDataURL(blob);
    });
};
