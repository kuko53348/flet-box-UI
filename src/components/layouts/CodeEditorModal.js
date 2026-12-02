import { CodeEditor, Column, Modal, Text, colors, getCurrentPath, subscribe } from 'flet-box';
import { getScreenCode, saveScreenCodeOverride, clearScreenCodeOverride } from '../../database/projects/index.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let editorModal = null;
let openPath = '';
let codeEditor = null;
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

const setStatus = (message) => {
    if (!status) return;
    status.update({ text: message });
    status.style.display = message ? 'block' : 'none';
};

export const getCodeEditorModal = () => {
    if (!editorModal) {
        const restoreCode = async() => {
            const saved = await clearScreenCodeOverride();
            codeEditor.updateCode(getScreenCode());
            setStatus(saved
                ? 'Código restaurado desde el lienzo.'
                : 'Restaurado en memoria; el servidor no confirmó el guardado.');
        };
        const saveCode = async() => {
            const source = codeEditor.getValue();
            const issue = validScreenModule(source);
            if (issue) {
                setStatus(issue);
                return;
            }
            const saved = await saveScreenCodeOverride(source);
            if (!saved) {
                setStatus('No se pudo confirmar el guardado. El código sigue en esta sesión; intenta guardar de nuevo.');
                return;
            }
            setStatus('Código guardado y listo para exportar.');
            editorModal.close();
        };
        codeEditor = CodeEditor({
            value: '',
            label: 'Código FletBox de la pantalla',
            height: '100vh',
            minHeight: 0,
            maxHeight: '100vh',
            lineNumberWidth: 40,
            padding: 12,
            border: 'none',
            borderRadius: 0,
            fontSize: 13,
            lineNumbers: true,
            backgroundColor: colors.surface,
            color: colors.text,
            onChange: () => setStatus(''),
            onSave: saveCode,
            onRestore: restoreCode
        });
        status = Text({
            text: '',
            size: 12,
            color: colors.textSecondary
        });
        status.style.display = 'none';

        editorModal = Modal({
            ariaLabel: 'Editor de código de pantalla',
            content: Column({
                width: '100%',
                gap: 8,
                alignItems: 'stretch',
                children: [
                    codeEditor,
                    status
                ]
            }),
            showCloseButton: false,
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 1200,
            maxWidth: '100vw',
            maxHeight: '100vh',
            padding: 0,
            borderRadius: 0,
            onOpen: () => {
                openPath = getCurrentPath();
                codeEditor.updateCode(getScreenCode());
                setStatus('');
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
