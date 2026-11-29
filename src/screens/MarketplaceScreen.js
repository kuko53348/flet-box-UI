// screens/MarketplaceScreen.js
// Marketplace de componentes del Studio. Publica el widget seleccionado (o el
// screen activo), lista lo que hay en el servidor y permite copiar el código o
// soltar el componente en el lienzo actual.
import {
    Button,
    Card,
    Chip,
    Column,
    Container,
    GridView,
    Icon,
    Input,
    Row,
    SnackBar,
    Text,
    atLeast,
    clipboard,
    colors,
    goTo,
    useState
} from 'flet-box';
import {
    addComponentToCanvas,
    getActiveProject,
    getActiveScreen
} from '../database/projects/index.js';
import {
    listComponents,
    registerCopy
} from '../database/marketplace/index.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { getPublishModal } from '../components/layouts/MarketplacePublishModal.js';
import { showComponentCode } from '../components/layouts/MarketplaceCodeModal.js';
import { showComponentPreview } from '../components/layouts/MarketplacePreviewModal.js';

let loaded = false;

/**
 * @param {string} message
 * @param {'normal' | 'success' | 'error' | 'warning' | 'info'} [type]
 */
const notify = (message, type = 'success') =>
    SnackBar({ message, type, duration: 2600 }).show();

export const MarketplaceScreen = () => {
    const [query, setQuery] = useState('market.query', '');
    const [itemsHook, setItems] = useState('market.items', []);

    if (!loaded) {
        loaded = true;
        listComponents().then(setItems);
    }

    const stored = itemsHook.valueOf();
    const items = Array.isArray(stored) ? stored : [];
    const term = String(query.valueOf() || '').trim().toLowerCase();
    const filtered = items.filter((item) => [
        item.name,
        item.description,
        item.author,
        ...(Array.isArray(item.tags) ? item.tags : [])
    ].join(' ').toLowerCase().includes(term));

    const refresh = async() => setItems(await listComponents());

    const copyCode = async(item) => {
        try {
            clipboard.copy(String(item.code || ''));
            notify('Código copiado al portapapeles');
            await registerCopy(item.id).catch (() => null);
            await refresh();
        } catch {
            notify('No se pudo copiar el código', 'error');
        }
    };

    const useInCanvas = async(item) => {
        const node = addComponentToCanvas(item.tree);
        if (!node) {
            notify('Ese componente no trae un árbol usable', 'error');
            return;
        }
        notify(`"${item.name}" añadido a ${getActiveScreen()?.name || 'la screen'}`);
        await registerCopy(item.id).catch (() => null);
        goTo('/home');
    };

    const card = (item) => {
        const tags = Array.isArray(item.tags) ? item.tags : [];
        return Card({
            padding: 16,
            borderRadius: 16,
            elevation: 1,
            backgroundColor: colors.surface,
            child: Column({
                gap: 8,
                children: [
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Icon({ name: 'widgets', size: 20, color: colors.primary }),
                            Text({ text: item.name, size: 16, weight: '600', color: colors.text, flex: 1 })
                        ]
                    }),
                    Text({
                        text: item.description || 'Componente listo para usar.',
                        size: 12,
                        color: colors.textSecondary
                    }),
                    Row({
                        gap: 4,
                        children: [
                            ...tags.slice(0, 2).map((tag) =>
                                Chip({ label: tag, size: 12, variant: 'outlined' })
                            ),
                            ...(tags.length > 2
                                ? [Text({ text : `+${tags.length - 2}`, size: 12, color: colors.textSecondary })]
                                : [])
                        ]
                    }),
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Text({
                                text: `@${item.author || 'Anónimo'}`,
                                size: 12,
                                color: colors.textSecondary,
                                flex: 1
                            }),
                            Text({
                                text: `${Number(item.downloads || 0)} copias`,
                                size: 12,
                                color: colors.textSecondary
                            })
                        ]
                    }),
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Button({
                                text: 'Visualizar',
                                iconLeft: 'visibility',
                                variant: 'outlined',
                                onPress: () => showComponentPreview(item)
                            }),
                            Button({
                                text: 'Copiar',
                                iconLeft: 'content_copy',
                                variant: 'outlined',
                                onPress: () => copyCode(item)
                            }),
                            Button({
                                text: 'Ver código',
                                iconLeft: 'code',
                                variant: 'text',
                                onPress: () => showComponentCode(item)
                            }),
                            Button({
                                text: 'Usar',
                                iconLeft: 'add',
                                variant: 'outlined',
                                onPress: () => useInCanvas(item)
                            })
                        ]
                    })
                ]
            })
        });
    };

    return Container({
        flex: 1,
        width: '100%',
        minHeight: '100%',
        overflow: 'auto',
        padding: 24,
        backgroundColor: colors.background,
        child: Column({
            gap: 16,
            maxWidth: 960,
            margin: '0 auto',
            children: [
                Column({
                    gap: 8,
                    children: [
                        Text({ text: 'Marketplace de componentes', size: 32, weight: 'bold', color: colors.text }),
                        Text({
                            text: 'Publica lo que editas en el Studio, copia el código de otros y suelta sus componentes en tu lienzo.',
                            size: 16,
                            color: colors.textSecondary
                        }),
                        Text({
                            text: `Proyecto activo: ${getActiveProject()?.name || 'Proyecto'}`,
                            size: 12,
                            color: colors.primary
                        })
                    ]
                }),
                Container({
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 16,
                    padding: 12,
                    child: Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Input({
                                value: query.valueOf(),
                                placeholder: 'Buscar por nombre, etiqueta o autor',
                                iconLeft: 'search',
                                fullWidth: true,
                                borderRadius: 12,
                                onChange: (value) => setQuery(value)
                            }),
                            Button({
                                text: 'Publicar componente',
                                iconLeft: 'publish',
                                bgColor: colors.primary,
                                color: colors.onPrimary,
                                onPress: () => {
                                    getPublishModal(refresh);
                                    openStudioModal('publish');
                                }
                            })
                        ]
                    })
                }),
                Text({
                    text: `${filtered.length} componente${filtered.length === 1 ? '' : 's'}`,
                    size: 12,
                    color: colors.textSecondary
                }),
                filtered.length
                    ? GridView({
                        columns : atLeast('md') ? 3 : 1,
                        itemHeight: 250,
                        spacing: 12,
                        children: filtered.map(card)
                    })
                    : Container({
                        backgroundColor: colors.surface,
                        borderRadius: 16,
                        padding: 24,
                        child: Text({
                            text: 'No hay componentes que coincidan con esa búsqueda.',
                            size: 14,
                            color: colors.textSecondary
                        })
                    })
            ]
        })
    });
};

export default MarketplaceScreen;
