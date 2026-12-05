#!/usr/bin/env node
// scripts/transpile-verify.mjs
// ===========================================================================
// FASE 4 — validación REAL de salida transpilada (no `Tipo no convertido`).
//
// HONESTIDAD:
//   - `flet-box` sigue siendo el único motor; esto NO renderiza React/Flet/
//     Flutter ni añade segundo engine. Genera los strings con los mismos
//     generadores que usa el Studio y los verifica con cada toolchain.
//   - Flet (Python): `python3 -m py_compile` (+ `import flet` si el paquete
//     existe). Sintaxis + import; NO ejecuta `ft.app`, NO prueba UI runtime.
//   - React: `esbuild` (JSX) parse/bundle. NO `vite build` completo, NO runtime.
//   - FletBox: `node --check` sobre el módulo ESM generado.
//   - Flutter: si `flutter`/`dart` están en PATH, `dart analyze`. Si NO, se
//     reporta `unavailable`, NO se finge éxito.
//   - No verifica pixel-perfect ni paridad total de props/eventos.
//
// Uso: npm run verify-transpile   (exit 1 si un toolchain disponible rechaza)
// ===========================================================================
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    fletScreenModule,
    flutterScreenModule,
    reactScreenModule,
    screenModule
} from '../src/database/projects/serialize.js';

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

export const verifyFletbox = (jsSrc, name = 'screen') => {
    const tmp = mkdtempSync(join(tmpdir(), 'fb-fletbox-'));
    const file = join(tmp, `${name}.mjs`);
    writeFileSync(file, jsSrc);
    const results = { node_check: run('node', ['--check', file]) };
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    return { available: which('node'), verifiedRunnableApp: false, results };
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

// ---------------------------------------------------------------------------
// Una pantalla de ejemplo con los tipos que el Studio produce.
// ---------------------------------------------------------------------------
const sampleScreen = () => {
    const node = (type, props, children = []) => ({
        id: `${type.toLowerCase()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        name: type,
        icon: 'widgets',
        props,
        children
    });
    const text = node('Text', { text: 'Hello FletBox', size: 20, weight: 700, color: '#6366f1' });
    const button = node('Button', {
        text: 'Get started',
        bgColor: '#6366f1',
        onPress: { type: 'navigate', config: { screenId: 'home' } }
    });
    const column = node('Column', { gap: 12, alignItems: 'center' }, [text, button]);
    const container = node('Container', { padding: 24, bgColor: '#ffffff', borderRadius: 16 }, [column]);
    return { id: 'home', name: 'Home', canvas: [container] };
};

const summarise = (label, result) => {
    const checks = Object.entries(result.results).map(([name, r]) => `${name}: ${r.ok ? 'OK' : 'FAILED'}`);
    return `${label.padEnd(10)} ${result.available ? checks.join(' · ') : 'unavailable (no se finge verde)'}`;
};

const main = () => {
    const screen = sampleScreen();
    const flutter = verifyFlutter(flutterScreenModule(screen, 'Demo'));
    const results = {
        FletBox: verifyFletbox(screenModule(screen, 'Demo')),
        Flet: verifyFlet(fletScreenModule(screen, 'Demo')),
        React: verifyReact(reactScreenModule(screen, 'Demo')),
        Flutter: flutter
    };
    console.log(JSON.stringify(report(), null, 2));
    for (const [label, result] of Object.entries(results)) {
        console.log(summarise(label, result));
        for (const [name, r] of Object.entries(result.results)) {
            if (!r.ok && r.status !== null) console.log(`  ${name}:\n${r.out.split('\n').slice(0, 6).join('\n')}`);
        }
    }
    const failed = Object.values(results).some(
        (result) => result.available && Object.values(result.results).some((r) => !r.ok)
    );
    process.exit(failed ? 1 : 0);
};

main();
