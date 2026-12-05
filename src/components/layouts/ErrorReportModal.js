// components/layouts/ErrorReportModal.js
// Un error detectado abre este modal con las acciones para reportarlo: copiar
// el informe (para la IA), el grupo de WhatsApp o el correo.
import { Button, Column, Modal, Text, clipboard, colors, formatErrorReport, subscribeErrors } from 'flet-box';

const SUPPORT_WHATSAPP = 'https://chat.whatsapp.com/Jqo7fxMOXXj5bcXpVd8SIE?mode=gi_t';
const SUPPORT_EMAIL = 'fletboxstudio@gmail.com';

const openExternal = (url) => {
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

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
            text: 'Copia el informe y envíalo por WhatsApp o email para analizarlo con la IA.',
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
                title: 'Se produjo un error',
                ariaLabel: 'Reportar error',
                content: content(entry),
                actions: [
                    Button({
                        text: 'Copiar informe',
                        iconLeft: 'content_copy',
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
                    }),
                    Button({ text: 'Cerrar', variant: 'outlined', onPress: () => modal.close() })
                ]
            });
        } else {
            modal.updateContent(content(entry));
        }
        modal.open();
    });
};

export default installErrorReportModal;
