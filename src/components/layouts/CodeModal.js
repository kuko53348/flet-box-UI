// components/layouts/CodeModal.js
// Muestra el screen activo en cuatro pestañas: FletBox, Flet, Flutter y React.
import { Button, CodeViewer, Modal, Tabs, clipboard, colors, getCurrentPath, subscribe } from 'flet-box';
import { t } from '../../database/i18n.js';
import { getActiveProject, getActiveScreen, getScreens } from '../../database/projects/index.js';
import {
    fletScreenModule,
    flutterScreenModule,
    projectModule,
    reactScreenModule,
    screenModule
} from '../../database/projects/serialize.js';
import { projectPrompt } from '../../database/projects/prompt.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let codeModal = null;
let openPath = '';
let activeCodeTab = 0;
let requestedCodeTab = 0;
let activeCode = '';

const viewer = (code, maxHeight = 480) => CodeViewer({
    code,
    showHeader: false,
    showLineNumbers: true,
    fontSize: 12,
    maxHeight,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    ref: (element) => {
        queueMicrotask(() => {
            // CodeViewer always renders Copy; this modal owns the footer action.
            const copyButton = [...element.querySelectorAll('button')]
                .find((button) => button.textContent === 'Copy');
            if (copyButton) copyButton.style.display = 'none';
        });
    }
});

const build = () => {
    const screen = getActiveScreen();
    const project = getActiveProject();
    const screens = getScreens();
    const projectName = project.name;
    const examples = [
        projectModule(project),
        screenModule(screen, projectName, screens, [], project.datasets),
        fletScreenModule(screen, projectName),
        flutterScreenModule(screen, projectName),
        reactScreenModule(screen, projectName),
        // Un prompt listo para pegar en una IA: el proyecto entero descrito con
        // sus pantallas, acciones, datos y reglas del framework.
        projectPrompt(project)
    ];
    activeCode = examples[activeCodeTab] || '';
    return Tabs({
        tabs: ['App FletBox', t('cmScreenTab'), 'Flet', 'Flutter', 'React', 'Prompt IA'],
        activeIndex: activeCodeTab,
        variant: 'pills',
        size: 'medium',
        fullWidth: true,
        width: '100%',
        color: colors.primary,
        activeTextColor: colors.onPrimary,
        textColor: colors.textSecondary,
        bgColor: colors.surface,
        onChange: (index) => {
            activeCodeTab = Number(index) || 0;
            activeCode = examples[activeCodeTab] || '';
        },
        children: examples.map((code) => viewer(code))
    });
};

export const getCodeModal = (tab = 0) => {
    requestedCodeTab = Math.max(0, Math.min(5, Number(tab) || 0));
    if (!codeModal) {
        codeModal = Modal({
            content: build(),
            actions: [
                Button({
                    text: t('cmCopyCode'),
                    bgColor: colors.primary,
                    color: colors.onPrimary,
                    onPress: () => clipboard.copy(activeCode)
                })
            ],
            showCloseButton: false,
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: typeof window !== 'undefined' && window.innerWidth >= 1280 ? '96vw' : 960,
            maxWidth: '96vw',
            maxHeight: '92vh',
            padding: 16,
            borderRadius: 16,
            overlayColor: 'rgba(15, 23, 42, 0.45)',
            footerBorder: false,
            footerPadding: '0 16px 16px',
            onOpen: () => {
                openPath = getCurrentPath();
                activeCodeTab = requestedCodeTab;
                codeModal.updateContent(build());
            }
        });
        registerStudioModal('code', codeModal);

        subscribe(() => {
            if (!codeModal || !codeModal.isOpen) return;
            if (getCurrentPath() !== openPath) {
                codeModal.close();
                return;
            }
            codeModal.updateContent(build());
        });
    }
    return codeModal;
};

export const openScreenCode = () => {
    getCodeModal(1);
    openStudioModal('code');
};

export default getCodeModal;
