#!/usr/bin/env node
// scripts/transpile-verify.mjs
// ===========================================================================
// FASE 4 — validación REAL de salida transpilada (no `Tipo no convertido`).
//
// HONESTIDAD:
//   - `flet-box` sigue siendo el único motor; esto NO renderiza React/Flet/
//     Flutter ni añade segundo engine. Verifica *strings* generados por
//     `fletScreenModule` / `flutterScreenModule` / `reactScreenModule`.
//   - Flet (Python): `python3 -m py_compile` (+ `import flet` si el paquete
//     existe). Sintaxis + import; NO ejecuta `ft.app`, NO prueba UI runtime,
//     NO prueba semántica de controles (p.ej. `Radio`, `GridView`).
//   - React: `esbuild` (JSX) parse/bundle. NO `vite build` completo, NO
//     runtime.
//   - Flutter: si `flutter`/`dart` están en PATH, `dart analyze`/`flutter
//     analyze`. Si NO, se reporta `unavailable`, NO se finge éxito.
//   - No verifica pixel-perfect ni paridad total de props/eventos.
// ===========================================================================
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const which = (bin) => spawnSync('/bin/sh', ['-c', `command -v ${bin}`], { encoding: 'utf8' }).status === 0;
const run = (cmd, args, cwd) => {
    const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 120000 });
    return { ok: r.status === 0, status: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
};

export const verifyFlet = (pythonSrc, name = 'screen') => {
    const tmp = mkdtempSync(join(tmpdir(), 'fb-flet-'));
    const file = join(tmp, `${name}.py`);
    writeFileSync(file, pythonSrc);
    const results = {};
    results.py_compile = run('python3', ['-m', 'py_compile', file]);
    if (which('python3')) {
        results.import_flet = run('python3', ['-c', 'import flet'], tmp);
    } else results.import_flet = { ok: false, status: null, out: 'python3 no disponible' };
    // no `flet` runtime: no `ft.app`, no UI.
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    return { available: which('python3'), verifiedRunnableApp: false, results };
};

const ESBUILD_BINS = [
    'node_modules/.bin/esbuild',
    'node_modules/flet-box/node_modules/.bin/esbuild'
];
const esbuildBin = (root) => ESBUILD_BINS.map((p) => join(root, p)).find((p) => existsSync(p)) || null;

export const verifyReact = (tsxSrc, name = 'screen', root = process.cwd()) => {
    const tmp = mkdtempSync(join(tmpdir(), 'fb-react-'));
    const file = join(tmp, `${name}.jsx`);
    writeFileSync(file, tsxSrc);
    const bin = esbuildBin(root);
    const results = {};
    if (bin) {
        results.esbuild = run(bin, ['--loader:.jsx=jsx', '--loader:.tsx=tsx', '--bundle', '--packages=external', '--format=esm', '--outfile=' + join(tmp, 'out.js'), file], root);
    } else results.esbuild = { ok: false, status: null, out: 'esbuild no disponible' };
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    return { available: !!bin, verifiedRunnableApp: false, results };
};

export const verifyFlutter = (dartSrc, name = 'screen') => {
    const hasFlutter = which('flutter');
    const hasDart = which('dart');
    const tmp = mkdtempSync(join(tmpdir(), 'fb-flutter-'));
    const file = join(tmp, `${name}.dart`);
    writeFileSync(file, dartSrc);
    const results = {};
    if (hasDart) results.dart_analyze = run('dart', ['analyze', file], tmp);
    else results.dart_analyze = { ok: false, status: null, out: 'dart no disponible' };
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    return { available: hasFlutter || hasDart, verifiedRunnableApp: false, results };
};

export const report = () => ({
    toolchains: {
        python3: which('python3'),
        fletPackage: which('python3') && run('python3', ['-c', 'import flet']).ok,
        flutter: which('flutter'),
        dart: which('dart'),
        esbuild: !!esbuildBin(process.cwd())
    },
    note: 'Sintaxis/compilación parcial; no `verifiedRunnable`. Flutter NO disponible => no se finge verde.'
});

// CLI: `npm run verify-transpile` imprime el reporte de toolchains.
console.log(JSON.stringify(report(), null, 2));
