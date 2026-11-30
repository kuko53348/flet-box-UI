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
    Skeleton,
    SnackBar,
    Text,
    atLeast,
    clipboard,
    colors,
    goTo,
    onBreakpointChange,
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
import { CATEGORIES, categoryOf } from '../database/marketplace/categories.js';

let initialLoadStarted = false;
let loadVersion = 0;

/**
 * @param {string} message
 * @param {'normal' | 'success' | 'error' | 'warning' | 'info'} [type]
 */
const notify = (message, type = 'success') =>
    SnackBar({ message, type, duration: 2600 }).show();

export const MarketplaceScreen = () => {
    const [query, setQuery] = useState('market.query', '');
    const [category, setCategory] = useState('market.category', 'all');
    const [itemsHook, setItems] = useState('market.items', []);
    const [status, setStatus] = useState('market.status', 'loading');
    const [wide, setWide] = useState('market.wide', atLeast('md'));
    onBreakpointChange(() => setWide(atLeast('md')));

    const isWide = !!wide.valueOf();
    const statusValue = String(status.valueOf() || 'loading');
    const stored = itemsHook.valueOf();
    const items = Array.isArray(stored) ? stored : [];
    const term = String(query.valueOf() || '').trim().toLowerCase();
    const selectedCategory = CATEGORIES.some((entry) => entry.id === category.valueOf())
        ? String(category.valueOf())
        : 'all';
    const filtered = items.filter((item) => {
        const matchesCategory = selectedCategory === 'all' || categoryOf(item) === selectedCategory;
        const haystack = [
            item.name,
            item.description,
            item.author,
            CATEGORIES.find((entry) => entry.id === categoryOf(item))?.label,
            ...(Array.isArray(item.tags) ? item.tags : [])
        ].join(' ').toLowerCase();
        return matchesCategory && haystack.includes(term);
    });

    const refresh = async() => {
        const version = ++loadVersion;
        setStatus('loading');
        try {
            const result = await listComponents();
            if (version !== loadVersion) return;
            setItems(result.items);
            setStatus(result.offline ? 'offline' : 'ready');
        } catch {
            if (version === loadVersion) setStatus('error');
        }
    };

    if (!initialLoadStarted) {
        initialLoadStarted = true;
        refresh();
    }

    const openPublish = () => {
        getPublishModal(refresh);
        openStudioModal('publish');
    };
    const clearFilters = () => {
        setQuery('');
        setCategory('all');
    };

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
        const action = (label, icon, variant, onPress, primary = false) =>
            Container({
                flex: 1,
                minWidth: 0,
                child: Button({
                    text: label,
                    iconLeft: isWide ? icon : undefined,
                    variant,
                    bgColor: primary ? colors.primary : undefined,
                    color: primary ? colors.onPrimary : colors.text,
                    fullWidth: true,
                    height: 40,
                    onPress
                })
            });

        return Card({
            padding: 16,
            borderRadius: 12,
            elevation: 2,
            backgroundColor: colors.surface,
            child: Column({
                height: '100%',
                justifyContent: 'space-between',
                gap: 16,
                children: [
                    Column({
                        gap: 8,
                        children: [
                            Row({
                                gap: 8,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'widgets', size: 20, color: colors.primary }),
                                    Text({
                                        text: item.name,
                                        size: 16,
                                        weight: '600',
                                        color: colors.text,
                                        flex: 1,
                                        lineClamp: 1,
                                        overflow: 'hidden'
                                    })
                                ]
                            }),
                            Text({
                                text: item.description || 'Componente listo para usar.',
                                size: 12,
                                color: colors.textSecondary,
                                lineClamp: 3,
                                overflow: 'hidden'
                            }),
                            Row({
                                gap: 4,
                                children: [
                                    ...tags.slice(0, 2).map((tag) =>
                                        Chip({ label: tag, size: 12, variant: 'outlined', color: colors.textSecondary })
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
                                        flex: 1,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                    }),
                                    Text({
                                        text: `${Number(item.downloads || 0)} copias`,
                                        size: 12,
                                        color: colors.textSecondary
                                    })
                                ]
                            })
                        ]
                    }),
                    Column({
                        gap: 8,
                        children: [
                            Row({
                                gap: 8,
                                children: [
                                    action('Visualizar', 'visibility', 'outlined', () => showComponentPreview(item)),
                                    action('Copiar', 'content_copy', 'outlined', () => copyCode(item))
                                ]
                            }),
                            Row({
                                gap: 8,
                                children: [
                                    action('Ver código', 'code', 'text', () => showComponentCode(item)),
                                    action('Usar', 'add', 'filled', () => useInCanvas(item), true)
                                ]
                            })
                        ]
                    })
                ]
            })
        });
    };

    const countText = statusValue === 'loading'
        ? 'Cargando componentes…'
        : statusValue === 'offline'
            ? `${items.length} ejemplos locales · sin conexión`
            : `${filtered.length} componente${filtered.length === 1 ? '' : 's'}`;

    return Container({
        flex: 1,
        width: '100%',
        minHeight: '100%',
        overflow: 'auto',
        padding: isWide ? 24 : 16,
        backgroundColor: colors.background,
        child: Column({
            gap: 16,
            maxWidth: 960,
            margin: '0 auto',
            children: [
                Column({
                    gap: 8,
                    children: [
                        Text({ text: 'Marketplace de componentes', size: isWide ? 32 : 24, weight: 'bold', color: colors.text }),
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
                    width: '100%',
                    direction: isWide ? 'row' : 'column',
                    gap: 8,
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 16,
                    padding: 12,
                    children: [
                        Input({
                            value: query.valueOf(),
                            placeholder: isWide ? 'Buscar por nombre, etiqueta o autor' : 'Buscar componentes',
                            iconLeft: 'search',
                            fullWidth: true,
                            flex: isWide ? 1 : undefined,
                            height: 40,
                            borderRadius: 12,
                            onChange: (value) => setQuery(value)
                        }),
                        Button({
                            text: 'Publicar componente',
                            iconLeft: 'publish',
                            bgColor: colors.primary,
                            color: colors.onPrimary,
                            fullWidth: !isWide,
                            height: 40,
                            onPress: openPublish
                        })
                    ]
                }),
                Row({
                    wrap: true,
                    gap: 8,
                    children: CATEGORIES.map((entry) => {
                        const active = selectedCategory === entry.id;
                        return Chip({
                            label: entry.label,
                            icon: entry.icon,
                            size: 12,
                            variant: active ? 'filled' : 'outlined',
                            color: active ? colors.primary : colors.textSecondary,
                            bgColor: active ? colors.primary : undefined,
                            textColor: active ? colors.onPrimary : colors.textSecondary,
                            borderColor: colors.border,
                            onPress: () => setCategory(entry.id)
                        });
                    })
                }),
                ...(statusValue === 'offline'
                    ? [Container({
                        width : '100%',
                        direction: isWide ? 'row' : 'column',
                        gap: 8,
                        alignItems: isWide ? 'center' : 'stretch',
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: colors.warningBg,
                        border: `1px solid ${colors.warning}`,
                        children: [
                            Icon({ name: 'cloud_off', size: 20, color: colors.warningStrong }),
                            Text({
                                text: 'Estás viendo ejemplos locales porque el servidor no responde.',
                                size: 12,
                                color: colors.text,
                                flex: isWide ? 1 : undefined
                            }),
                            Button({
                                text: 'Reintentar',
                                iconLeft: 'refresh',
                                variant: 'text',
                                color: colors.warningStrong,
                                height: 40,
                                onPress: refresh
                            })
                        ]
                    })]
                    : []),
                Row({
                    width: '100%',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    children: [
                        Text({ text: countText, size: 12, color: colors.textSecondary, flex: 1 }),
                        Button({
                            text: 'Actualizar',
                            iconLeft: 'refresh',
                            variant: 'text',
                            color: colors.textSecondary,
                            height: 40,
                            disabled: statusValue === 'loading',
                            onPress: refresh
                        })
                    ]
                }),
                statusValue === 'loading'
                    ? GridView({
                        columns : isWide ? 2 : 1,
                        itemHeight: 180,
                        spacing: 12,
                        children: Array.from({ length: isWide ? 2 : 3 }, () =>
                            Skeleton({
                                width: '100%',
                                height: 180,
                                borderRadius: 16,
                                bgColor: colors.surface,
                                highlightColor: colors.border
                            })
                        )
                    })
                    : statusValue === 'error'
                        ? Container({
                            backgroundColor : colors.surface,
                            border: `1px solid ${colors.border}`,
                            borderRadius: 16,
                            padding: 32,
                            child: Column({
                                gap: 12,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'cloud_off', size: 40, color: colors.danger }),
                                    Text({
                                        text: 'No se pudo cargar el marketplace',
                                        size: 16,
                                        weight: '600',
                                        color: colors.text,
                                        align: 'center'
                                    }),
                                    Text({
                                        text: 'Comprueba el servidor local y vuelve a intentarlo.',
                                        size: 14,
                                        color: colors.textSecondary,
                                        align: 'center'
                                    }),
                                    Button({ text: 'Reintentar', iconLeft: 'refresh', variant: 'outlined', color: colors.primary, onPress: refresh })
                                ]
                            })
                        })
                        : filtered.length
                            ? GridView({
                                columns : isWide ? 2 : 1,
                                itemHeight: 420,
                                spacing: 12,
                                children: filtered.map(card)
                            })
                            : Container({
                                backgroundColor: colors.surface,
                                border: `1px solid ${colors.border}`,
                                borderRadius: 16,
                                padding: 32,
                                child: Column({
                                    gap: 12,
                                    alignItems: 'center',
                                    children: [
                                        Icon({ name: items.length ? 'search_off' : 'widgets', size: 40, color: colors.textSecondary }),
                                        Text({
                                            text: items.length ? 'No hay componentes que coincidan' : 'Todavía no hay componentes',
                                            size: 16,
                                            weight: '600',
                                            color: colors.text,
                                            align: 'center'
                                        }),
                                        Text({
                                            text: items.length
                                                ? 'Prueba con otra búsqueda o vuelve a ver todas las categorías.'
                                                : 'Publica el widget seleccionado o la screen activo para empezar el catálogo.',
                                            size: 14,
                                            color: colors.textSecondary,
                                            align: 'center'
                                        }),
                                        items.length
                                            ? Button({ text : 'Limpiar filtros', iconLeft: 'filter_alt_off', variant: 'outlined', color: colors.primary, onPress: clearFilters })
                                            : Button({ text: 'Publicar componente', iconLeft: 'publish', variant: 'outlined', color: colors.primary, onPress: openPublish })
                                    ]
                                })
                            })
            ]
        })
    });
};

export default MarketplaceScreen;
