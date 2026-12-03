// Galería de componentes reutilizables del proyecto. Cada selección añade
// una referencia a la definición guardada, sin duplicar su árbol.
import { Button, Card, Column, Container, GridView, Icon, Modal, Row, SnackBar, Text, colors } from 'flet-box';
import { addReusableComponentInstanceToCanvas, getProjectComponents } from '../../database/projects/index.js';
import { renderNodeWidget } from '../../database/widgetPreview.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let modal = null;

const build = () => {
    const components = getProjectComponents();
    const columns = window.innerWidth < 640 ? 1 : 2;
    const grid = components.length
        ? GridView({
            width: '100%',
            height: '100%',
            columns,
            itemHeight: 228,
            spacing: 8,
            data: components,
            renderItem: (definition) => {
                const preview = renderNodeWidget(definition.tree);
                const previewFrame = Container({
                    width: '100%',
                    flex: 1,
                    minHeight: 132,
                    borderRadius: 10,
                    backgroundColor: colors.background,
                    overflow: 'hidden',
                    alignItems: 'center',
                    justifyContent: 'center',
                    child: preview
                });
                requestAnimationFrame(() => {
                    if (!previewFrame.isConnected || !preview.isConnected) return;
                    const frame = previewFrame.getBoundingClientRect();
                    const content = preview.getBoundingClientRect();
                    if (!frame.width || !frame.height || !content.width || !content.height) return;
                    preview.style.scale = String(Math.min(1, frame.width / content.width, frame.height / content.height));
                });
                const card = Card({
                    width: '100%',
                    height: 220,
                    padding: 6,
                    borderRadius: 14,
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.border}`,
                    child: Column({
                        width: '100%',
                        height: '100%',
                        gap: 6,
                        alignItems: 'stretch',
                        children: [
                            previewFrame,
                            Row({
                                width: '100%',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 8,
                                children: [
                                    Column({
                                        flex: 1,
                                        gap: 2,
                                        children: [
                                            Text({ text: definition.name, size: 13, weight: 700, color: colors.text, lineClamp: 1 }),
                                            Text({ text: definition.tree?.type || definition.tree?.name || 'Component', size: 11, color: colors.textSecondary })
                                        ]
                                    }),
                                    Button({
                                        icon: 'add',
                                        size: 'small',
                                        'aria-label': `Usar ${definition.name}`,
                                        title: 'Añadir al lienzo',
                                        onPress: () => {
                                            if (!addReusableComponentInstanceToCanvas(definition.id)) {
                                                SnackBar({ message: 'No se pudo añadir el componente', type: 'error' }).show();
                                                return;
                                            }
                                            modal?.close();
                                            SnackBar({ message: `${definition.name} añadido al lienzo`, type: 'success' }).show();
                                        }
                                    })
                                ]
                            })
                        ]
                    })
                });
                card.setAttribute('data-project-component-card', '');
                return card;
            }
        })
        : Column({
            width: '100%',
            height: '100%',
            gap: 8,
            alignItems: 'center',
            justifyContent: 'center',
            children: [
                Icon({ name: 'widgets', size: 30, color: colors.textSecondary }),
                Text({ text: 'Aún no tienes componentes guardados', size: 15, weight: 600, color: colors.text }),
                Text({ text: 'Añade un componente desde el marketplace para reutilizarlo en tus pantallas.', size: 12, color: colors.textSecondary, align: 'center' })
            ]
        });

    return Column({
        width: '100%',
        height: '100dvh',
        minHeight: '100dvh',
        padding: 8,
        boxSizing: 'border-box',
        gap: 8,
        alignItems: 'stretch',
        children: [
            Row({
                width: '100%',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                children: [
                    Column({
                        flex: 1,
                        gap: 2,
                        children: [
                            Text({ text: 'Mis componentes', size: 20, weight: 700, color: colors.text }),
                            Text({ text: `${components.length} componentes guardados en este proyecto`, size: 12, color: colors.textSecondary })
                        ]
                    }),
                    Button({
                        icon: 'close',
                        variant: 'outlined',
                        width: 40,
                        minWidth: 40,
                        height: 40,
                        padding: 0,
                        'aria-label': 'Cerrar Mis componentes',
                        onPress: () => modal?.close()
                    })
                ]
            }),
            Container({
                width: '100%',
                flex: 1,
                minHeight: 0,
                overflow: 'auto',
                ref: element => element?.setAttribute('data-project-components-grid', ''),
                child: grid
            })
        ]
    });
};

export const getProjectComponentsModal = () => {
    if (!modal) {
        modal = Modal({
            ariaLabel: 'Componentes de este proyecto',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: '100vw',
            minWidth: 0,
            maxWidth: '100vw',
            maxHeight: '100dvh',
            borderRadius: 0,
            border: 'none',
            elevation: 0,
            padding: 0,
            backgroundColor: 'transparent',
            contentBgColor: 'transparent',
            showCloseButton: false,
            overlayColor: 'rgba(0, 0, 0, 0.34)'
        });
        registerStudioModal('project-components', modal);
    } else {
        modal.updateContent(build());
    }
    return modal;
};

export const openProjectComponentsModal = () => {
    const instance = getProjectComponentsModal();
    openStudioModal('project-components');
    requestAnimationFrame(() => {
        const dialogs = [...document.querySelectorAll('[role="dialog"][aria-label="Componentes de este proyecto"]')];
        const dialog = dialogs.find(item => item.parentElement?.style.visibility === 'visible') || dialogs.at(-1);
        const overlay = dialog?.parentElement;
        if (dialog) {
            if (dialog.__projectComponentsDismiss) {
                dialog.removeEventListener('click', dialog.__projectComponentsDismiss);
            }
            const content = dialog.firstElementChild;
            const surface = content?.firstElementChild;
            dialog.__projectComponentsDismiss = (event) => {
                const target = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
                if (!target) return;
                const insideCard = target.closest('[data-project-component-card]');
                const insideButton = target.closest('button');
                const insideEmptyGrid = target.closest('[data-project-components-grid]');
                if (!insideCard && !insideButton && insideEmptyGrid) instance.close();
                if (target === dialog || target === content || target === surface) instance.close();
            };
            dialog.addEventListener('click', dialog.__projectComponentsDismiss);
            Object.assign(dialog.style, {
                width: '100vw',
                minWidth: '0',
                maxWidth: '100vw',
                height: '100dvh',
                minHeight: '100dvh',
                maxHeight: '100dvh',
                borderRadius: '0',
                border: '0',
                boxShadow: 'none',
                backgroundColor: 'transparent'
            });
            if (content) {
                content.style.height = '100%';
                content.style.minHeight = '100%';
                content.style.padding = '0';
                content.style.backgroundColor = 'transparent';
            }
        }
        if (overlay) {
            overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.34)';
            overlay.style.backdropFilter = 'blur(12px)';
            overlay.style.webkitBackdropFilter = 'blur(12px)';
        }
    });
    return instance;
};

export default openProjectComponentsModal;
