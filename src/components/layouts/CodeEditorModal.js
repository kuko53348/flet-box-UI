import { Button, Column, Container, Modal, Text, colors, getCurrentPath, subscribe } from 'flet-box';
import { getScreenCode, saveScreenCodeOverride, clearScreenCodeOverride } from '../../database/projects/index.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let editorModal = null;
let openPath = '';
let codeInput = null;
let status = null;

const validScreenModule = (source) => {
    if (!/(^|\n)\s*export\s+default\b/m.test(source)) {
        return 'El módulo debe conservar una exportación «export default».';
    }
    const imports = [...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    if (imports.some((name) => name !== 'flet-box')) {
        return 'El proyecto exportado solo admite imports de «flet-box» en esta pantalla.';
    }
    return '';
};

const setStatus = (message) => status?.update({ text: message });

export const getCodeEditorModal = () => {
    if (!editorModal) {
        codeInput = document.createElement('textarea');
        codeInput.setAttribute('aria-label', 'Código FletBox de la pantalla');
        codeInput.spellcheck = false;
        codeInput.addEventListener('keydown', (event) => {
            if (event.key !== 'Tab') return;
            event.preventDefault();
            const start = codeInput.selectionStart;
            const end = codeInput.selectionEnd;
            codeInput.setRangeText('  ', start, end, 'end');
        });
        Object.assign(codeInput.style, {
            width: '100%',
            height: '100%',
            boxSizing: 'border-box',
            resize: 'vertical',
            border: '0',
            padding: '16px',
            backgroundColor: colors.surface,
            color: colors.text,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '13px',
            lineHeight: '1.6',
            tabSize: '2'
        });
        status = Text({
            text: 'Los cambios se guardan y afectan las pestañas App FletBox y Pantalla. La vista previa y las exportaciones Flet, Flutter y React siguen el lienzo visual.',
            size: 12,
            color: colors.textSecondary
        });

        editorModal = Modal({
            title: 'Editar código de pantalla',
            content: Column({
                width: '100%',
                gap: 12,
                alignItems: 'stretch',
                children: [
                    Container({
                        width: '100%',
                        height: '64vh',
                        minHeight: 320,
                        maxHeight: 760,
                        overflow: 'hidden',
                        border: `1px solid ${colors.border}`,
                        borderRadius: 12,
                        child: codeInput
                    }),
                    status
                ]
            }),
            actions: [
                Button({
                    text: 'Restaurar desde lienzo',
                    variant: 'outlined',
                    onPress: async() => {
                        const saved = await clearScreenCodeOverride();
                        codeInput.value = getScreenCode();
                        setStatus(saved
                            ? 'Código restaurado desde el lienzo.'
                            : 'Restaurado en memoria; el servidor no confirmó el guardado.');
                    }
                }),
                Button({
                    text: 'Guardar código',
                    bgColor: colors.primary,
                    color: colors.onPrimary,
                    onPress: async() => {
                        const issue = validScreenModule(codeInput.value);
                        if (issue) {
                            setStatus(issue);
                            return;
                        }
                        const saved = await saveScreenCodeOverride(codeInput.value);
                        if (!saved) {
                            setStatus('No se pudo confirmar el guardado en el servidor. El código permanece en esta sesión; intenta guardar de nuevo.');
                            return;
                        }
                        setStatus('Código guardado en el proyecto y listo para exportar.');
                        editorModal.close();
                    }
                })
            ],
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 1000,
            maxWidth: '96vw',
            maxHeight: '92vh',
            padding: 16,
            borderRadius: 16,
            onOpen: () => {
                openPath = getCurrentPath();
                codeInput.value = getScreenCode();
                setStatus('Los cambios se guardan y afectan las pestañas App FletBox y Pantalla. La vista previa y las exportaciones Flet, Flutter y React siguen el lienzo visual.');
            }
        });
        registerStudioModal('editCode', editorModal);
        subscribe(() => {
            if (editorModal?.isOpen && getCurrentPath() !== openPath) editorModal.close();
        });
    }
    return editorModal;
};

export const openCodeEditor = () => {
    getCodeEditorModal();
    openStudioModal('editCode');
};
