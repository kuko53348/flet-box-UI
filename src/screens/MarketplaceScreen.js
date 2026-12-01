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
    getCurrentPath,
    goTo,
    onBreakpointChange,
    subscribe,
    useState
} from 'flet-box';
import {
    addComponentToCanvas,
    getActiveScreen
} from '../database/projects/index.js';
import {
    listComponents,
    registerCopy
} from '../database/marketplace/index.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { openMarketplaceFiltersModal } from '../components/layouts/MarketplaceFiltersModal.js';
import { getPublishModal } from '../components/layouts/MarketplacePublishModal.js';
import { showComponentCode } from '../components/layouts/MarketplaceCodeModal.js';
import { showComponentPreview } from '../components/layouts/MarketplacePreviewModal.js';
import { CATEGORIES, categoryOf } from '../database/marketplace/categories.js';
import { renderComponentCode, renderNodeWidget } from '../database/widgetPreview.js';

let initialLoadStarted = false;
let loadVersion = 0;
let refreshOnMarketplaceEntry = null;
let routeListenerInstalled = false;
let lastRoutePath = '';
let breakpointListenerInstalled = false;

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
    const [showFilters, setShowFilters] = useState('market.showFilters', false);
    if (!breakpointListenerInstalled) {
        onBreakpointChange(() => setWide(atLeast('md')));
        breakpointListenerInstalled = true;
    }
    if (typeof window !== 'undefined') {
        window.__openMarketplaceFilters = () => openMarketplaceFiltersModal();
    }

    const isWide = !!wide.valueOf();
    const statusValue = String(status.valueOf() || 'loading');
    const stored = itemsHook.valueOf();
    const items = Array.isArray(stored)
        ? stored.filter((item) => !Array.isArray(item.tags) || !item.tags.includes('render-test'))
        : [];
    const term = String(query.valueOf() || '').trim().toLowerCase();
    const selectedCategory = CATEGORIES.some((entry) => entry.id === category.valueOf())
        ? String(category.valueOf())
        : 'all';
    const filteredAll = items.filter((item) => {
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

    refreshOnMarketplaceEntry = refresh;
    if (!routeListenerInstalled) {
        lastRoutePath = getCurrentPath();
        subscribe(() => {
            const nextPath = getCurrentPath();
            if (nextPath === '/marketplace' && lastRoutePath !== nextPath) {
                refreshOnMarketplaceEntry?. ();
            }
            lastRoutePath = nextPath;
        });
        routeListenerInstalled = true;
    }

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

    const useInCanvas = (item) => {
        const node = addComponentToCanvas(item.tree);
        if (!node) {
            notify('Ese componente no trae un árbol usable', 'error');
            return;
        }
        notify(`"${item.name}" añadido a ${getActiveScreen()?.name || 'la screen'}`);
        registerCopy(item.id).catch (() => null);
        goTo('/home');
    };

    const card = (item) => {
        const itemCategory = CATEGORIES.find((entry) => entry.id === categoryOf(item))?.label || 'Otros';
        const downloads = Number(item.downloads) || 0;
        const action = (label, icon, onPress, primary = false) => Chip({
            label,
            icon,
            size: 11,
            variant: primary ? 'filled' : 'outlined',
            color: primary ? colors.primary : colors.textSecondary,
            textColor: primary ? colors.onPrimary : colors.text,
            borderColor: colors.border,
            onPress
        });

        return Card({
            padding: 16,
            borderRadius: 12,
            elevation: 2,
            height: 360,
            backgroundColor: colors.surface,
            child: Column({
                height: '100%',
                gap: 8,
                children: [
                    Text({
                        text: item.name,
                        size: 14,
                        weight: '600',
                        color: colors.text,
                        lineClamp: 1,
                        overflow: 'hidden'
                    }),
                    Text({
                        text: `${itemCategory} · ${item.author ? `por ${item.author}` : 'Autor desconocido'} · ${downloads} ${downloads === 1 ? 'uso' : 'usos'}`,
                        size: 12,
                        color: colors.textSecondary,
                        lineClamp: 1,
                        overflow: 'hidden'
                    }),
                    Container({
                        width: '100%',
                        flex: 1,
                        height: 210,
                        minHeight: 150,
                        backgroundColor: colors.background,
                        border: `1px solid ${colors.border}`,
                        borderRadius: 8,
                        padding: 4,
                        overflow: 'auto',
                        child: Container({
                            minHeight: '100%',
                            alignItems: 'center',
                            justifyContent: 'center',
                            child: item.tree
                                ? renderNodeWidget(item.tree)
                                : renderComponentCode(item.code) || Text({
                                    text: 'Este componente no tiene una vista previa compatible.',
                                    size: 11,
                                    color: colors.textSecondary
                                })
                        })
                    }),
                    Row({
                        width: '100%',
                        wrap: true,
                        gap: 4,
                        children: [
                            action('Ver', 'visibility', () => showComponentPreview(item)),
                            action('Código', 'code', () => showComponentCode(item)),
                            action('Copiar', 'content_copy', () => copyCode(item)),
                            action('Usar', 'add', () => useInCanvas(item), true)
                        ]
                    })
                ]
            })
        });
    };

    const countText = statusValue === 'loading'
        ? 'Cargando componentes…'
        : statusValue === 'offline'
            ? `${filteredAll.length} ejemplos locales · sin conexión`
            : `${filteredAll.length} ${filteredAll.length === 1 ? 'componente' : 'componentes'}`;

    return Container({
        flex: 1,
        width: '100%',
        height: '100vh',
        minHeight: '100%',
        overflow: 'hidden',
        padding: isWide ? 16 : 10,
        backgroundColor: colors.background,
        child: Column({
            gap: 10,
            height: '100%',
            children: [
                Row({
                    width: '100%',
                    alignItems: 'center',
                    gap: 12,
                    children: [
                        Column({
                            flex: 1,
                            gap: 2,
                            children: [
                                Text({ text: 'Galería de componentes', size: isWide ? 24 : 20, weight: 'bold', color: colors.text }),
                                Text({ text: countText, size: 12, color: colors.textSecondary })
                            ]
                        }),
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
                ...(showFilters.valueOf() ? [Container({
                    width : '100%',
                    direction: isWide ? 'row' : 'column',
                    gap: 8,
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 16,
                    padding: 12,
                    children: [
                        Input({
                            value: query.valueOf(),
                            placeholder: 'Buscar componentes',
                            iconLeft: 'search',
                            fullWidth: true,
                            flex: isWide ? 1 : undefined,
                            height: 40,
                            borderRadius: 12,
                            onChange: (value) => setQuery(value)
                        }),
                        Button({
                            text: 'Cerrar',
                            variant: 'text',
                            color: colors.textSecondary,
                            onPress: () => setShowFilters(false)
                        })
                    ]
                }), Row({
                    wrap: true,
                    gap: 8,
                    children: CATEGORIES.map((entry) => {
                        const active = String(selectedCategory.valueOf()) === entry.id;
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
                })]: []),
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
                statusValue === 'loading'
                    ? Row({
                        wrap : true,
                        gap: 12,
                        children: Array.from({ length: isWide ? 2 : 3 }, () =>
                            Container({
                                width: isWide ? 'calc(50% - 6px)' : '100%',
                                child: Skeleton({
                                    width: '100%',
                                    height: 180,
                                    borderRadius: 16,
                                    bgColor: colors.surface,
                                    highlightColor: colors.border
                                })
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
                        : filteredAll.length
                            ? GridView({
                                width : '100%',
                                height: '100%',
                                flex: 1,
                                expand: true,
                                data: filteredAll,
                                columns: isWide ? 2 : 1,
                                itemHeight: 370,
                                spacing: 12,
                                bufferSize: 2,
                                renderItem: (item) => card(item)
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
