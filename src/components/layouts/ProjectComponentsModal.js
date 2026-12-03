// Galería de componentes que ya forman parte del proyecto. Cada selección
// añade una referencia a la definición guardada, no una copia de su árbol.
import { Button, Card, Column, Container, GridView, Icon, Modal, Row, SnackBar, Text, colors } from 'flet-box';
import { addReusableComponentInstanceToCanvas, getProjectComponents } from '../../database/projects/index.js';
import { renderNodeWidget } from '../../database/widgetPreview.js';
import { openStudioModal, registerStudioModal } from './studioModals.js';

let modal = null;

const build = () => {
    const components = getProjectComponents();
    return Container({
        width: '100%',
        height: 480,
        child: components.length
            ? GridView({
                width: '100%',
                height: '100%',
                columns: 2,
                itemHeight: 208,
                spacing: 12,
                data: components,
                renderItem: (definition) => Card({
                    width: '100%',
                    height: 196,
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.border}`,
                    child: Column({
                        width: '100%',
                        height: '100%',
                        gap: 8,
                        alignItems: 'stretch',
                        children: [
                            Container({
                                width: '100%',
                                flex: 1,
                                minHeight: 92,
                                borderRadius: 10,
                                backgroundColor: colors.background,
                                overflow: 'hidden',
                                alignItems: 'center',
                                justifyContent: 'center',
                                child: renderNodeWidget(definition.tree)
                            }),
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
                })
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
            })
    });
};

export const getProjectComponentsModal = () => {
    if (!modal) {
        modal = Modal({
            ariaLabel: 'Componentes de este proyecto',
            title: 'Mis componentes',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 580,
            borderRadius: 18,
            showCloseButton: true,
            padding: 16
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
    return instance;
};

export default openProjectComponentsModal;
