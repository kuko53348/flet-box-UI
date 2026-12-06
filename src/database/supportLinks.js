// database/supportLinks.js
// Enlaces de soporte de esta app: el repo, el WhatsApp y el correo. El modal
// de errores ya viene por defecto desde el framework (errorReporter); aquí
// solo quedan las direcciones concretas de FletBox Studio.

export const GITHUB_REPO_URL = 'https://github.com/kuko53348/flet-box-UI';
export const SUPPORT_WHATSAPP = 'https://chat.whatsapp.com/Jqo7fxMOXXj5bcXpVd8SIE?mode=gi_t';
export const SUPPORT_EMAIL = 'fletboxstudio@gmail.com';

const openExternal = ( /** @type {string} */url) => {
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

/**
 * URL de alta de issue en GitHub con título y descripción ya rellenados.
 *
 * @param {string} reportText
 * @returns {string}
 */
export const githubIssueUrl = (reportText) =>
    `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent('Error en FletBox Studio')}&body=${encodeURIComponent(String(reportText || ''))}`;

/** @param {string} reportText */
export const openGithubIssue = (reportText) => openExternal(githubIssueUrl(reportText));
