// components/layouts/ErrorReportModal.js
// Un error detectado abre este modal con las acciones para reportarlo: copiar
// el issue, el grupo de WhatsApp o el correo.
import { Button, Column, Modal, Text, clipboard, colors, formatErrorReport, subscribeErrors } from 'flet-box';

const SUPPORT_WHATSAPP = 'https://chat.whatsapp.com/Jqo7fxMOXXj5bcXpVd8SIE?mode=gi_t';
const SUPPORT_EMAIL = 'fletboxstudio@gmail.com';
export const GITHUB_REPO_URL = 'https://github.com/kuko53348/flet-box-UI';

const openExternal = (url) => {
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

/**
 * URL de alta de issue en GitHub con título y descripción ya rellenados: el
 * botón «Reportar issue» no puede publicar sin una cuenta, pero deja el
 * reporte listo para enviar con un clic. Es el mismo cuerpo que «Copiar
 * issue» pega como texto.
 */
export const githubIssueUrl = (reportText) =>
    `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent('Error en FletBox Studio')}&body=${encodeURIComponent(String(reportText || ''))}`;

export const openGithubIssue = (reportText) => openExternal(githubIssueUrl(reportText));

/** El cuerpo del modal para un error concreto. */
const content = (entry) => Column({
    gap: 8,
    alignItems: 'stretch',
    children: [
        Text({ text: entry.message, size: 16, weight: 600, color: colors.dangerStrong }),
        Text({
            text: `${entry.phase}${entry.widgetName ? ` · ${entry.widgetName}` : ''}${entry.event ? ` · ${entry.event}` : ''}`,
            size: 14,
            color: colors.textSecondary
        }),
        Text({
            text: 'Créealo directamente en GitHub con la descripción ya rellenada, o copia el issue y envíalo por WhatsApp o email.',
            size: 14,
            color: colors.textSecondary
        })
    ]
});

/**
 * Instala el modal de reporte. Una vez por app: cada error nuevo lo actualiza y
 * lo abre, con un freno para que un error que se repite en cada render no lo
 * abra en bucle.
 */
export const installErrorReportModal = () => {
    let modal = null;
    let last = { key: '', at: 0 };

    subscribeErrors((entry) => {
        const key = `${entry.message}\u0000${entry.phase}\u0000${entry.widgetName || ''}`;
        const now = Date.now();
        if (key === last.key && now - last.at < 3000) return;
        last = { key, at: now };

        const report = () => formatErrorReport({ app: 'FletBox Studio' });

        if (!modal) {
            modal = Modal({
                title: 'Reportar issue',
                ariaLabel: 'Reportar error',
                content: content(entry),
                actions: [
                    Button({
                        text: 'Crear issue en GitHub',
                        iconLeft: 'bug_report',
                        onPress: () => openGithubIssue(report())
                    }),
                    Button({
                        text: 'Copiar issue',
                        iconLeft: 'content_copy',
                        variant: 'outlined',
                        onPress: () => clipboard.copy(report())
                    }),
                    Button({
                        text: 'WhatsApp',
                        variant: 'outlined',
                        iconLeft: 'chat',
                        onPress: () => openExternal(SUPPORT_WHATSAPP)
                    }),
                    Button({
                        text: 'Email',
                        variant: 'outlined',
                        iconLeft: 'mail',
                        onPress: () => openExternal(
                            `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Error en FletBox Studio')}&body=${encodeURIComponent(report())}`
                        )
                    })
                ]
            });
        } else {
            modal.updateContent(content(entry));
        }
        modal.open();
    });
};

export default installErrorReportModal;
