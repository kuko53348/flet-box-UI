// database/language.js
// Idiomas que ofrece el selector (el mismo gesto que el menú de M3E): cada
// entrada se muestra en su propio nombre, como en el menú original. La
// elección se guarda y la pantalla de proyectos la aplica al instante; el
// resto del Studio sigue en español por ahora.

export const LANGUAGES = [
    { code: 'es', label: 'Español' },
    { code: 'en', label: 'English' },
    { code: 'fr', label: 'Français' },
    { code: 'pt', label: 'Português' },
    { code: 'de', label: 'Deutsch' },
    { code: 'ja', label: '日本語' },
    { code: 'zh', label: '中文' },
    { code: 'ko', label: '한국어' },
    { code: 'ru', label: 'Русский' },
    { code: 'da', label: 'Dansk' }
];

const LANGUAGE_STORAGE_KEY = 'fletbox-lang';

/** @returns {string} Código de idioma guardado, o 'es' por defecto. */
export const getLanguage = () => {
    try {
        const saved = typeof window !== 'undefined' ? window.localStorage.getItem(LANGUAGE_STORAGE_KEY) : null;
        return LANGUAGES.some((language) => language.code === saved) ? saved : 'es';
    } catch {
        return 'es';
    }
};

/** @param {string} code */
export const setLanguage = (code) => {
    try {
        if (typeof window !== 'undefined' && LANGUAGES.some((language) => language.code === code)) {
            window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
        }
    } catch {
        // sin almacenamiento, la elección dura lo que dura la sesión
    }
};
