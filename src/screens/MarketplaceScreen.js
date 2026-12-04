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
    Row,
    Skeleton,
    SnackBar,
    Stack,
    Text,
    atLeast,
    colors,
    getCurrentPath,
    goTo,
    onBreakpointChange,
    stackPosition,
    subscribe,
    useState
} from 'flet-box';
import {
    addReusableComponentToCanvas,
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
    if (!breakpointListenerInstalled) {
        onBreakpointChange(() => setWide(atLeast('md')));
        breakpointListenerInstalled = true;
    }
    if (typeof window !== 'undefined') {
        /** @type {any} */ (window).__openMarketplaceFilters = () => openMarketplaceFiltersModal();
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
    if (typeof window !== 'undefined') /** @type {any} */ (window).__refreshMarketplace = refresh;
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

    const useInCanvas = (item) => {
        const node = addReusableComponentToCanvas(item.tree, {
            sourceId: item.id,
            name: item.name,
            description: item.description,
            icon: item.tree?.icon
        });
        if (!node) {
            notify('Ese componente no trae un árbol usable', 'error');
            return;
        }
        notify(`"${item.name}" añadido a ${getActiveScreen()?.name || 'la screen'}`);
        registerCopy(item.id).catch (() => null);
        goTo('/home');
    };

    const card = (item) => {
        const preview = item.tree
            ? renderNodeWidget(item.tree)
            : renderComponentCode(item.code) || Text({
                text: 'Este componente no tiene una vista previa compatible.',
                size: 12,
                color: colors.textSecondary
            });
        const previewFrame = Container({
            width: '100%',
            height: '100%',
            backgroundColor: colors.background,
            borderRadius: 8,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            child: Container({
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                child: preview
            })
        });
        requestAnimationFrame(() => {
            if (!previewFrame.isConnected || !preview.isConnected) return;
            const frame = previewFrame.getBoundingClientRect();
            const content = preview.getBoundingClientRect();
            if (!frame.width || !frame.height || !content.width || !content.height) return;
            const scale = Math.min(1, (frame.width - 12) / content.width, (frame.height - 12) / content.height);
            preview.style.transformOrigin = 'center center';
            preview.style.scale = String(Math.max(0.1, scale));
        });
        return Card({
            padding: 4,
            borderRadius: 12,
            elevation: 2,
            height: 220,
            backgroundColor: colors.surface,
            child: Stack({
                width: '100%',
                height: '100%',
                overflow: 'hidden',
                children: [
                    previewFrame,
                    stackPosition(Row({
                        width: 'auto',
                        justifyContent: 'flex-end',
                        gap: 8,
                        children: [
                            Chip({
                                label: 'Ver', icon: 'visibility', size: 12,
                                variant: 'outlined', color: colors.textSecondary,
                                textColor: colors.text, borderColor: colors.border,
                                onPress: () => showComponentPreview(item)
                            }),
                            Chip({
                                label: 'Código', icon: 'code', size: 12,
                                variant: 'outlined', color: colors.textSecondary,
                                textColor: colors.text, borderColor: colors.border,
                                onPress: () => showComponentCode(item)
                            }),
                            Chip({
                                label: 'Aplicar', icon: 'check', size: 12,
                                variant: 'filled', color: colors.primary,
                                textColor: colors.onPrimary,
                                onPress: () => useInCanvas(item)
                            })
                        ]
                    }), { position: 'stack', top: 8, right: 8 })
                ]
            })
        });
    };

    return Container({
        flex: 1,
        width: '100%',
        height: '100vh',
        minHeight: '100%',
        overflow: 'hidden',
        padding: isWide ? 12 : 8,
        backgroundColor: colors.background,
        child: Column({
            gap: 8,
            height: '100%',
            children: [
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
                            padding: isWide ? 24 : 16,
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
                                itemHeight: 228,
                                spacing: 8,
                                bufferSize: 2,
                                renderItem: (item) => card(item)
                            })
                            : Container({
                                backgroundColor: colors.surface,
                                border: `1px solid ${colors.border}`,
                                borderRadius: 16,
                                padding: isWide ? 24 : 16,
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
