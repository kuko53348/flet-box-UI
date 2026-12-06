// database/supportLinks.js
// Enlaces de soporte y el repo de GitHub del usuario: los issues y las
// publicaciones (GitHub Pages) usan SU repo si lo configuró; si no, el de
// FletBox Studio. El modal de errores ya viene por defecto desde el framework.

export const GITHUB_REPO_URL = 'https://github.com/kuko53348/flet-box-UI';
export const SUPPORT_WHATSAPP = 'https://chat.whatsapp.com/Jqo7fxMOXXj5bcXpVd8SIE?mode=gi_t';
export const SUPPORT_EMAIL = 'fletboxstudio@gmail.com';

const GITHUB_REPO_STORAGE_KEY = 'fletbox-github-repo';
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** @returns {string} `usuario/repo` guardado, o el de FletBox Studio. */
export const getGithubRepo = () => {
    try {
        const saved = typeof window !== 'undefined' ? window.localStorage.getItem(GITHUB_REPO_STORAGE_KEY) : null;
        return saved && REPO_PATTERN.test(saved) ? saved : 'kuko53348/flet-box-UI';
    } catch {
        return 'kuko53348/flet-box-UI';
    }
};

/**
 * Guarda el repo del usuario cuando tiene forma `usuario/repo`.
 *
 * @param {string} value
 * @returns {boolean}
 */
export const setGithubRepo = (value) => {
    const repo = String(value || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/, '');
    if (!REPO_PATTERN.test(repo)) return false;
    try {
        if (typeof window !== 'undefined') window.localStorage.setItem(GITHUB_REPO_STORAGE_KEY, repo);
    } catch {
        // sin almacenamiento, el repo dura lo que dura la sesión
    }
    return true;
};

const openExternal = ( /** @type {string} */url) => {
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

/**
 * URL de alta de issue en GitHub con título y descripción ya rellenados, sobre
 * el repo guardado del usuario.
 *
 * @param {string} reportText
 * @returns {string}
 */
export const githubIssueUrl = (reportText) =>
    `https://github.com/${getGithubRepo()}/issues/new?title=${encodeURIComponent('Error en FletBox Studio')}&body=${encodeURIComponent(String(reportText || ''))}`;

/** @param {string} reportText */
export const openGithubIssue = (reportText) => openExternal(githubIssueUrl(reportText));
