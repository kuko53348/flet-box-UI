import { CodeEditor, Column, Modal, Text, colors, getCurrentPath, subscribe } from 'flet-box';
import { t } from '../../database/i18n.js';
import { getScreenCode, previewScreenCode, saveScreenCodeOverride, clearScreenCodeOverride } from '../../database/projects/index.js';
import { getWidgetCodeDiagnostic } from '../../database/widgetPreview.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let editorModal = null;
let openPath = '';
let codeEditor = null;
let status = null;

const validScreenModule = (source) => {
    if (!/(^|\n)\s*export\s+default\b/m.test(source)) {
        return t('ceExportError');
    }
    return '';
};

const setStatus = (message, tone = 'info') => {
    if (!status) return;
    const toneColors = {
        error: colors.error || '#f87171',
        warning: colors.warning || '#fbbf24',
        success: colors.success || colors.primary || '#34d399',
        info: colors.textSecondary
    };
    status.update({ text: message, color: toneColors[tone] || toneColors.info });
    status.style.display = message ? 'block' : 'none';
};

const formatDiagnostic = (issue) => issue
    ? `${issue.message} (línea ${issue.line}, columna ${issue.column})`
    : '';

export const getCodeEditorModal = () => {
    if (!editorModal) {
        const restoreCode = async() => {
            const saved = await clearScreenCodeOverride();
            codeEditor.updateCode(getScreenCode());
            setStatus(saved
                ? t('ceRestoredCanvas')
                : t('ceRestoredUnconfirmed'));
        };
        const saveCode = async() => {
            const source = codeEditor.getValue();
            const diagnostic = getWidgetCodeDiagnostic(source);
            if (diagnostic?.severity === 'error') {
                setStatus(formatDiagnostic(diagnostic), 'error');
                return;
            }
            const issue = validScreenModule(source);
            if (issue) {
                setStatus(issue, 'error');
                return;
            }
            const result = await saveScreenCodeOverride(source);
            if (result === false || !result?.saved) {
                setStatus(t('ceSaveUnconfirmed'));
                return;
            }
            if (result.applied) {
                setStatus(t('ceAppliedOk'), 'success');
                editorModal.close();
                return;
            }
            setStatus(t('ceSavedDynamic'));
        };
        codeEditor = CodeEditor({
            value: '',
            label: t('ceScreenCode'),
            height: '100vh',
            minHeight: 0,
            maxHeight: '100vh',
            lineNumberWidth: 40,
            padding: 12,
            border: 'none',
            borderRadius: 0,
            fontSize: 14,
            lineNumbers: true,
            backgroundColor: colors.surface,
            color: colors.text,
            onChange: (source) => {
                const diagnostic = getWidgetCodeDiagnostic(source);
                const previewUpdated = previewScreenCode(source);
                setStatus(diagnostic
                    ? formatDiagnostic(diagnostic)
                    : previewUpdated
                        ? t('cePreviewUpdated')
                        : t('ceStaticHint'),
                    diagnostic?.severity === 'error' ? 'error'
                        : diagnostic?.severity === 'warning' ? 'warning'
                            : previewUpdated ? 'success' : 'info');
            },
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
            ariaLabel: t('ceTitle'),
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
                const source = getScreenCode();
                codeEditor.updateCode(source);
                setStatus(previewScreenCode(source)
                    ? t('cePreviewUpdated')
                    : '');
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
