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
import { t } from '../database/i18n.js';
import {
    addReusableComponentToCanvas,
    applyTemplateToScreen,
    getActiveScreen
} from '../database/projects/index.js';
import {
    listComponents,
    listTemplates,
    registerCopy,
    registerTemplateUse
} from '../database/marketplace/index.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { openMarketplaceFiltersModal } from '../components/layouts/MarketplaceFiltersModal.js';
import { getPublishModal } from '../components/layouts/MarketplacePublishModal.js';
import { showComponentCode } from '../components/layouts/MarketplaceCodeModal.js';
import { showComponentPreview } from '../components/layouts/MarketplacePreviewModal.js';
import { CATEGORIES, TEMPLATE_CATEGORIES, categoryOf, templateCategoryOf } from '../database/marketplace/categories.js';
import { renderComponentCode, renderNodeWidget } from '../database/widgetPreview.js';

let initialLoadStarted = false;
let loadVersion = 0;
let templateLoadVersion = 0;
let refreshOnMarketplaceEntry = null;
let enterTemplatesSection = null;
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
    const [section, setSection] = useState('market.section', getCurrentPath() === '/templates' ? 'templates' : 'components');
    const [templateCategory, setTemplateCategory] = useState('market.templateCategory', 'all');
    const [templateItemsHook, setTemplateItems] = useState('market.templates', []);
    const [templateStatus, setTemplateStatus] = useState('market.templatesStatus', 'loading');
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
    const templateStored = templateItemsHook.valueOf();
    const templates = Array.isArray(templateStored) ? templateStored : [];
    const templateStatusValue = String(templateStatus.valueOf() || 'loading');
    const selectedSection = String(section.valueOf() || 'components') === 'templates' ? 'templates' : 'components';
    const selectedTemplateCategory = TEMPLATE_CATEGORIES.some((entry) => entry.id === templateCategory.valueOf())
        ? String(templateCategory.valueOf())
        : 'all';
    const filteredTemplates = templates.filter((item) => {
        const itemCategory = templateCategoryOf(item);
        const matchesCategory = selectedTemplateCategory === 'all' || itemCategory === selectedTemplateCategory;
        const categoryLabel = TEMPLATE_CATEGORIES.find((entry) => entry.id === itemCategory)?.labelKey;
        const haystack = [
            item.name,
            item.description,
            item.author,
            categoryLabel ? t(categoryLabel) : itemCategory,
            ...(Array.isArray(item.tags) ? item.tags : []),
            ...(Array.isArray(item.widgets) ? item.widgets : []),
            ...(Array.isArray(item.sourceComponents) ? item.sourceComponents : [])
        ].join(' ').toLowerCase();
        return matchesCategory && haystack.includes(term);
    });
    const refreshTemplates = async() => {
        const version = ++templateLoadVersion;
        setTemplateStatus('loading');
        try {
            const result = await listTemplates();
            if (version !== templateLoadVersion) return;
            setTemplateItems(result.items);
            setTemplateStatus(result.offline === 'static' ? 'static' : result.offline ? 'offline' : 'ready');
        } catch {
            if (version === templateLoadVersion) setTemplateStatus('error');
        }
    };
    const refresh = async() => {
        const version = ++loadVersion;
        setStatus('loading');
        try {
            const result = await listComponents();
            if (version !== loadVersion) return;
            setItems(result.items);
            setStatus(result.offline === 'static' ? 'static' : result.offline ? 'offline' : 'ready');
        } catch {
            if (version === loadVersion) setStatus('error');
        }
        refreshTemplates();
    };

    refreshOnMarketplaceEntry = refresh;
    enterTemplatesSection = () => setSection('templates');
    if (typeof window !== 'undefined') /** @type {any} */ (window).__refreshMarketplace = refresh;
    if (!routeListenerInstalled) {
        lastRoutePath = getCurrentPath();
        subscribe(() => {
            const nextPath = getCurrentPath();
            if ((nextPath === '/marketplace' || nextPath === '/templates') && lastRoutePath !== nextPath) {
                if (nextPath === '/templates') enterTemplatesSection?. ();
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
            notify(t('mkNoTree'), 'error');
            return;
        }
        notify(`"${item.name}" añadido a ${getActiveScreen()?.name || 'la screen'}`);
        registerCopy(item.id).catch (() => null);
        goTo('/home');
    };

    const applyTemplate = (item) => {
        const screen = applyTemplateToScreen(item.tree, { name: item.name });
        if (!screen) {
            notify(t('tplNoTree'), 'error');
            return;
        }
        notify(t('tplCreated')(item.name));
        registerTemplateUse(item.id).catch (() => null);
        goTo('/home');
    };

    const card = (item) => {
        const preview = item.tree
            ? renderNodeWidget(item.tree)
            : renderComponentCode(item.code) || Text({
                text: t('mkPreviewIncompatible'),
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
                                label: t('codeWord'), icon: 'code', size: 12,
                                variant: 'outlined', color: colors.textSecondary,
                                textColor: colors.text, borderColor: colors.border,
                                onPress: () => showComponentCode(item)
                            }),
                            Chip({
                                label: t('applyWord'), icon: 'check', size: 12,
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

    const templateCard = (item) => {
        const preview = item.tree
            ? renderNodeWidget(item.tree)
            : Text({
                text: t('mkPreviewIncompatible'),
                size: 12,
                color: colors.textSecondary
            });
        const previewFrame = Container({
            width: '100%',
            height: 204,
            backgroundColor: colors.background,
            borderRadius: 12,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'flex-start',
            child: Container({
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                alignItems: 'center',
                justifyContent: 'flex-start',
                overflow: 'hidden',
                child: preview
            })
        });
        requestAnimationFrame(() => {
            if (!previewFrame.isConnected || !preview.isConnected) return;
            const frame = previewFrame.getBoundingClientRect();
            const content = preview.getBoundingClientRect();
            if (!frame.width || !content.width) return;
            // Una plantilla es una pantalla: se recorta por abajo en la tarjeta
            // en vez de encogerla entera hasta hacerla ilegible.
            const scale = Math.min(1, (frame.width - 12) / content.width);
            preview.style.transformOrigin = 'top center';
            preview.style.scale = String(Math.max(0.1, scale));
        });
        const categoryEntry = TEMPLATE_CATEGORIES.find((entry) => entry.id === templateCategoryOf(item))
            || TEMPLATE_CATEGORIES[0];
        const widgetCount = Array.isArray(item.widgets) ? item.widgets.length : 0;
        return Card({
            padding: 12,
            borderRadius: 16,
            elevation: 2,
            height: 332,
            backgroundColor: colors.surface,
            child: Column({
                gap: 12,
                height: '100%',
                children: [
                    previewFrame,
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Icon({ name: item.icon || categoryEntry.icon || 'dashboard', size: 20, color: colors.primary }),
                            Text({
                                text: item.name,
                                size: 16,
                                weight: '700',
                                color: colors.text,
                                flex: 1,
                                lineClamp: 1,
                                overflow: 'hidden'
                            }),
                            Chip({
                                label: t(categoryEntry.labelKey),
                                icon: categoryEntry.icon,
                                size: 12,
                                variant: 'outlined',
                                color: colors.textSecondary,
                                textColor: colors.text,
                                borderColor: colors.border
                            })
                        ]
                    }),
                    Text({
                        text: item.description || '',
                        size: 12,
                        color: colors.textSecondary,
                        lineClamp: 2,
                        overflow: 'hidden'
                    }),
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Text({
                                text: widgetCount ? `${widgetCount} ${t('tplWidgetsWord')}` : '',
                                size: 12,
                                color: colors.textSecondary,
                                flex: 1,
                                lineClamp: 1,
                                overflow: 'hidden'
                            }),
                            Button({
                                icon: 'visibility',
                                'aria-label': t('tplTemplatesWord'),
                                variant: 'text',
                                width: 40,
                                height: 40,
                                padding: 0,
                                color: colors.textSecondary,
                                onPress: () => showComponentPreview(item)
                            }),
                            Button({
                                text: t('codeWord'),
                                iconLeft: 'code',
                                variant: 'outlined',
                                size: 'small',
                                height: 40,
                                color: colors.text,
                                onPress: () => showComponentCode(item)
                            }),
                            Button({
                                text: t('tplUse'),
                                iconLeft: 'check',
                                size: 'small',
                                height: 40,
                                onPress: () => applyTemplate(item)
                            })
                        ]
                    })
                ]
            })
        });
    };

    const templateContent = templateStatusValue === 'loading'
        ? Row({
            wrap: true,
            gap: 12,
            children: Array.from({ length: isWide ? 2 : 2 }, () =>
                Container({
                    width: isWide ? 'calc(50% - 6px)' : '100%',
                    child: Skeleton({
                        width: '100%',
                        height: 332,
                        borderRadius: 16,
                        bgColor: colors.surface,
                        highlightColor: colors.border
                    })
                }))
        })
        : templateStatusValue === 'error'
            ? Container({
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 16,
                padding: isWide ? 24 : 16,
                child: Column({
                    gap: 12,
                    alignItems: 'center',
                    children: [
                        Icon({ name: 'cloud_off', size: 40, color: colors.danger }),
                        Text({
                            text: t('mkLoadError'),
                            size: 16,
                            weight: '600',
                            color: colors.text,
                            align: 'center'
                        }),
                        Text({
                            text: t('mkServerRetry'),
                            size: 14,
                            color: colors.textSecondary,
                            align: 'center'
                        }),
                        Button({ text: t('mkRetry'), iconLeft: 'refresh', variant: 'outlined', color: colors.primary, onPress: refreshTemplates })
                    ]
                })
            })
            : filteredTemplates.length
                ? GridView({
                    width: '100%',
                    height: '100%',
                    flex: 1,
                    expand: true,
                    overflowY: 'auto',
                    data: filteredTemplates,
                    columns: isWide ? 2 : 1,
                    itemHeight: 340,
                    spacing: 8,
                    renderItem: (item) => templateCard(item)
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
                            Icon({ name: 'dashboard', size: 40, color: colors.textSecondary }),
                            Text({
                                text: templates.length ? t('mkNoComponents') : t('tplEmptyTitle'),
                                size: 16,
                                weight: '600',
                                color: colors.text,
                                align: 'center'
                            }),
                            Text({
                                text: templates.length ? t('piTryOther') : t('tplEmptyHint'),
                                size: 14,
                                color: colors.textSecondary,
                                align: 'center'
                            }),
                            templates.length
                                ? Button({ text: t('piClearFilters'), iconLeft: 'filter_alt_off', variant: 'outlined', color: colors.primary, onPress: clearFilters })
                                : Button({ text: t('mkRetry'), iconLeft: 'refresh', variant: 'outlined', color: colors.primary, onPress: refreshTemplates })
                        ]
                    })
                });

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
                ...(statusValue === 'offline' || statusValue === 'static'
                    ? [Container({
                        width: '100%',
                        direction: isWide ? 'row' : 'column',
                        gap: 8,
                        alignItems: isWide ? 'center' : 'stretch',
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: statusValue === 'static' ? colors.infoBg : colors.warningBg,
                        border: `1px solid ${statusValue === 'static' ? colors.info : colors.warning}`,
                        children: [
                            Icon({ name: statusValue === 'static' ? 'cloud' : 'cloud_off', size: 20, color: statusValue === 'static' ? colors.infoStrong : colors.warningStrong }),
                            Text({
                                text: statusValue === 'static' ? t('mkStaticSnapshot') : t('mkLocalExamples'),
                                size: 12,
                                color: colors.text,
                                flex: isWide ? 1 : undefined
                            }),
                            Button({
                                text: t('mkRetry'),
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
                    gap: 8,
                    width: '100%',
                    children: [
                        Button({
                            text: t('tplComponentsWord'),
                            iconLeft: 'widgets',
                            variant: selectedSection === 'components' ? 'filled' : 'outlined',
                            bgColor: selectedSection === 'components' ? colors.primary : colors.surface,
                            color: selectedSection === 'components' ? colors.onPrimary : colors.text,
                            borderColor: colors.border,
                            height: 40,
                            flex: 1,
                            onPress: () => setSection('components')
                        }),
                        Button({
                            text: t('tplTemplatesWord'),
                            iconLeft: 'dashboard',
                            variant: selectedSection === 'templates' ? 'filled' : 'outlined',
                            bgColor: selectedSection === 'templates' ? colors.primary : colors.surface,
                            color: selectedSection === 'templates' ? colors.onPrimary : colors.text,
                            borderColor: colors.border,
                            height: 40,
                            flex: 1,
                            onPress: () => setSection('templates')
                        })
                    ]
                }),
                ...(selectedSection === 'templates'
                    ? [
                        Text({
                            text: t('tplHint'),
                            size: 12,
                            color: colors.textSecondary
                        }),
                        Row({
                            wrap: true,
                            gap: 8,
                            width: '100%',
                            children: TEMPLATE_CATEGORIES.map((entry) => Chip({
                                label: t(entry.labelKey),
                                icon: entry.icon,
                                size: 12,
                                variant: selectedTemplateCategory === entry.id ? 'filled' : 'outlined',
                                color: selectedTemplateCategory === entry.id ? colors.primary : colors.textSecondary,
                                textColor: selectedTemplateCategory === entry.id ? colors.onPrimary : colors.text,
                                borderColor: colors.border,
                                onPress: () => setTemplateCategory(entry.id)
                            }))
                        })
                    ]
                    : []),
                selectedSection === 'templates'
                    ? templateContent
                    : statusValue === 'loading'
                    ? Row({
                        wrap: true,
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
                            backgroundColor: colors.surface,
                            border: `1px solid ${colors.border}`,
                            borderRadius: 16,
                            padding: isWide ? 24 : 16,
                            child: Column({
                                gap: 12,
                                alignItems: 'center',
                                children: [
                                    Icon({ name: 'cloud_off', size: 40, color: colors.danger }),
                                    Text({
                                        text: t('mkLoadError'),
                                        size: 16,
                                        weight: '600',
                                        color: colors.text,
                                        align: 'center'
                                    }),
                                    Text({
                                        text: t('mkServerRetry'),
                                        size: 14,
                                        color: colors.textSecondary,
                                        align: 'center'
                                    }),
                                    Button({ text: t('mkRetry'), iconLeft: 'refresh', variant: 'outlined', color: colors.primary, onPress: refresh })
                                ]
                            })
                        })
                        : filteredAll.length
                            ? GridView({
                                width: '100%',
                                height: '100%',
                                flex: 1,
                                expand: true,
                                overflowY: 'auto',
                                data: filteredAll,
                                columns: isWide ? 2 : 1,
                                itemHeight: 228,
                                spacing: 8,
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
                                            text: items.length ? t('mkNoComponents') : t('mkNoYet'),
                                            size: 16,
                                            weight: '600',
                                            color: colors.text,
                                            align: 'center'
                                        }),
                                        Text({
                                            text: items.length
                                                ? t('piTryOther')
                                                : t('mkPublishHint'),
                                            size: 14,
                                            color: colors.textSecondary,
                                            align: 'center'
                                        }),
                                        items.length
                                            ? Button({ text: t('piClearFilters'), iconLeft: 'filter_alt_off', variant: 'outlined', color: colors.primary, onPress: clearFilters })
                                            : Button({ text: 'Publicar componente', iconLeft: 'publish', variant: 'outlined', color: colors.primary, onPress: openPublish })
                                    ]
                                })
                            })
            ]
        })
    });
};

export default MarketplaceScreen;
