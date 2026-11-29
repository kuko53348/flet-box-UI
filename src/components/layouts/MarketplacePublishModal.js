// components/layouts/MarketplacePublishModal.js
// Publica el widget seleccionado (o el screen activo) en el marketplace. El
// código se genera con el mismo serializador que usa CodeViewer, así que lo que
// se publica es exactamente lo que se ve en el lienzo.
import {
    Button,
    Column,
    Container,
    Dropdown,
    Input,
    Modal,
    Row,
    SnackBar,
    Text,
    colors,
    getCurrentPath,
    subscribe,
    useState
} from 'flet-box';
import {
    getActiveProject,
    getActiveScreen,
    getScreenCode,
    getScreenTree,
    getSelectedNode
} from '../../database/projects/index.js';
import { nodeModule } from '../../database/projects/serialize.js';
import { publishComponent } from '../../database/marketplace/index.js';
import { registerStudioModal } from './studioModals.js';

const [nameValue, setNameValue] = useState('market.publish.name', '');
const [descriptionValue, setDescriptionValue] = useState('market.publish.description', '');
const [tagsValue, setTagsValue] = useState('market.publish.tags', '');
const [authorValue, setAuthorValue] = useState('market.publish.author', '');
const [sourceValue, setSourceValue] = useState('market.publish.source', 'selection');

let onPublished = () => {};
let publishModal = null;
let openPath = '';

const build = () => Container({
    maxWidth: 480,
    child: Column({
        gap: 12,
        children: [
            Input({
                label: 'Nombre',
                placeholder: 'Ej. Tarjeta de métrica',
                iconLeft: 'sell',
                fullWidth: true,
                value: nameValue.valueOf(),
                onChange: setNameValue
            }),
            Input({
                label: 'Descripción',
                placeholder: '¿Qué hace y cuándo usarlo?',
                iconLeft: 'notes',
                fullWidth: true,
                value: descriptionValue.valueOf(),
                onChange: setDescriptionValue
            }),
            Row({
                gap: 8,
                children: [
                    Input({
                        label: 'Etiquetas',
                        placeholder: 'card, stats, dark',
                        iconLeft: 'label',
                        fullWidth: true,
                        value: tagsValue.valueOf(),
                        onChange: setTagsValue
                    }),
                    Input({
                        label: 'Autor',
                        placeholder: 'Tu nombre',
                        iconLeft: 'person',
                        fullWidth: true,
                        value: authorValue.valueOf(),
                        onChange: setAuthorValue
                    })
                ]
            }),
            Dropdown({
                label: 'Publicar',
                options: [
                    { value: 'selection', label: 'Widget seleccionado' },
                    { value: 'screen', label: 'Screen activo' }
                ],
                value: sourceValue.valueOf(),
                onPress: (value) => setSourceValue(String(value || 'selection'))
            }),
            Text({
                text: 'Si eliges widget seleccionado pero no hay ninguno, se publica el screen activo.',
                size: 12,
                color: colors.textSecondary
            }),
            Button({
                text: 'Publicar componente',
                iconLeft: 'publish',
                bgColor: colors.primary,
                color: colors.onPrimary,
                fullWidth: true,
                onPress: async() => {
                    const selected = getSelectedNode();
                    const useSelection = sourceValue.valueOf() === 'selection';
                    const node = useSelection && selected ? selected : getScreenTree();
                    const name = String(nameValue.valueOf() || '').trim()
                        || (useSelection && selected
                            ? selected.name
                            : `${getActiveScreen()?.name || 'Screen'} · ${getActiveProject()?.name || 'Proyecto'}`);
                    const payload = {
                        name,
                        description: String(descriptionValue.valueOf() || '').trim(),
                        tags: String(tagsValue.valueOf() || '').trim(),
                        author: String(authorValue.valueOf() || '').trim(),
                        code: useSelection && selected ? nodeModule(node, name) : getScreenCode(),
                        tree: node
                    };
                    try {
                        await publishComponent(payload);
                        setNameValue('');
                        setDescriptionValue('');
                        setTagsValue('');
                        setAuthorValue('');
                        if (publishModal?.isOpen) publishModal.close();
                        SnackBar({ message: 'Componente publicado en el marketplace', type: 'success' }).show();
                        onPublished();
                    } catch (error) {
                        SnackBar({ message: `No se pudo publicar: ${error.message}`, type: 'error' }).show();
                    }
                }
            })
        ]
    })
});

export const getPublishModal = (callback) => {
    if (typeof callback === 'function') onPublished = callback;
    if (!publishModal) {
        publishModal = Modal({
            title: 'Publicar componente',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 520,
            borderRadius: 16,
            onOpen: () => { openPath = getCurrentPath(); }
        });
        registerStudioModal('publish', publishModal);

        subscribe(() => {
            if (publishModal && publishModal.isOpen && getCurrentPath() !== openPath) {
                publishModal.close();
            }
        });
    }
    return publishModal;
};

export default getPublishModal;
