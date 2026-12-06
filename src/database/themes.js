// database/themes.js
// Use the framework palettes directly so FletBox UI stays visually aligned with
// the framework examples and receives the same light/dark fixes automatically.
//
// Contrast lives here too: M3E's Standard/High switch maps to a high-contrast
// derivation of each base palette (stronger ink, hairlines and page), kept in
// snapshots so Standard always restores the framework palette untouched.
import { applyPalette, color, getTheme, palettes, registerPalette } from 'flet-box';

export const lightColors = palettes.light;
export const darkColors = palettes.dark;

const CONTRAST_STORAGE_KEY = 'fletbox-contrast';
const CONTRAST_KEYS = [
    'text', 'textSecondary', 'textDisabled', 'border', 'divider',
    'background', 'surface', 'card', 'focusRing'
];
const snapshots = {};

const readContrast = () => {
    try {
        return typeof window !== 'undefined' && window.localStorage.getItem(CONTRAST_STORAGE_KEY) === 'high';
    } catch {
        return false;
    }
};

export const isContrastHigh = () => readContrast();

const shifted = ( /** @type {string} */hex, /** @type {number} */amount, /** @type {'darken' | 'lighten'} */direction) => {
    const painted = direction === 'darken' ? color(hex).darken(amount) : color(hex).lighten(amount);
    return painted?.hex?. () || hex;
};

/** @param {'light' | 'dark'} mode */
const highPaletteFor = (mode) => {
    const base = snapshots[mode] || palettes[mode];
    if (mode === 'light') {
        return {
            text: shifted(base.text, 50, 'darken'),
            textSecondary: shifted(base.textSecondary, 35, 'darken'),
            textDisabled: shifted(base.textDisabled, 10, 'darken'),
            border: shifted(base.border, 35, 'darken'),
            divider: shifted(base.divider, 30, 'darken'),
            background: shifted(base.background, 100, 'lighten'),
            surface: shifted(base.surface, 100, 'lighten'),
            card: shifted(base.card, 100, 'lighten'),
            focusRing: shifted(base.focusRing, 20, 'darken')
        };
    }
    return {
        text: shifted(base.text, 70, 'lighten'),
        textSecondary: shifted(base.textSecondary, 40, 'lighten'),
        textDisabled: shifted(base.textDisabled, 20, 'lighten'),
        border: shifted(base.border, 30, 'lighten'),
        divider: shifted(base.divider, 25, 'lighten'),
        background: shifted(base.background, 90, 'darken'),
        surface: shifted(base.surface, 80, 'darken'),
        card: shifted(base.card, 70, 'darken'),
        focusRing: shifted(base.focusRing, 20, 'lighten')
    };
};

/**
 * Applies (or removes) the high-contrast derivation on both base palettes and
 * repaints the live one. The choice persists like the theme name does.
 *
 * @param {boolean} high
 */
export const applyContrast = (high) => {
    try {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(CONTRAST_STORAGE_KEY, high ? 'high' : 'standard');
        }
    } catch {
        // sin almacenamiento la elección dura lo que dura la sesión
    }
    for (const mode of ['light', 'dark']) {
        if (!snapshots[mode]) {
            snapshots[mode] = Object.fromEntries(
                CONTRAST_KEYS.map((key) => [key, ( /** @type {any} */ (palettes))[mode]?.[key]])
            );
        }
        registerPalette(mode, high ? highPaletteFor( /** @type {'light' | 'dark'} */ (mode)) : snapshots[mode]);
    }
    applyPalette(getTheme());
};

// La elección guardada se reaplica al arrancar, sobre las paletas intactas.
if (readContrast()) applyContrast(true);
