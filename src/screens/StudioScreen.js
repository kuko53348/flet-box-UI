// screens/StudioScreen.js
// Studio de diseño: un lienzo con la maqueta del teléfono y, en pantallas
// anchas, el navegador de widgets y el inspector. Es una ruta propia con su
// Scaffold, así que el shell de la app se oculta mientras está activa.
import {
    AppBar,
    BottomNavigation,
    Button,
    Column,
    Container,
    Row,
    Scaffold,
    Text,
    colors,
    goTo,
    useState as boxState,
    atLeast,
    onBreakpointChange
} from 'flet-box';

import { canvasToolbar, phoneScreen, studioChip } from '../components/studioParts.js';
import { buildLeftPanel, buildRightPanel } from '../components/studioPanels.js';
import { getPublishModal } from '../components/layouts/MarketplacePublishModal.js';
import { showComponentPreview } from '../components/layouts/MarketplacePreviewModal.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { getActiveProject } from '../database/projects/index.js';
import { nodeModule, screenModule } from '../database/projects/serialize.js';
import { appendNode, countNodes, createNode, findNode, moveNode, reorderNode } from '../database/widgetPreview.js';

const STATUS = (page, count = 0, dragging = false) =>
    `${page} · iPhone 15 · 393 × 852 · zoom 100% · ${count} widgets${dragging ? ' · arrastrando…' : ''}`;

const publishButton = (onPress, fullWidth = false) =>
    Button({
        text: 'Publicar',
        icon: 'rocket_launch',
        bgColor: colors.primary,
        textColor: colors.onPrimary,
        fullWidth,
        flex: fullWidth ? 1 : undefined,
        height: 40,
        onPress
    });

const studioAppBar = (isWide, onPreview, onPublish) =>
    AppBar({
        title: 'FletBox Studio',
        titleSize: 18,
        titleWeight: '700',
        bgColor: colors.surface,
        elevation: 1,
        actions: isWide
            ? [
                    studioChip({ label : 'Guardado', icon: 'cloud_done', active: true }),
                    Button({
                        text: 'Previsualizar',
                        icon: 'play_arrow',
                        variant: 'outlined',
                        color: colors.primary,
                        height: 40,
                        onPress: onPreview
                    }),
                    publishButton(onPublish)
              ]
            : []
    });

const studioBottomBar = () =>
    Column({
        width: '100%',
        bgColor: colors.surface,
        borderTop: `1px solid ${colors.border}`,
        children: [
            BottomNavigation({
                items: [
                    { icon: 'home', label: 'Inicio' },
                    { icon: 'menu_book', label: 'Docs' },
                    { icon: 'info', label: 'Acerca' },
                    { icon: 'code', label: 'Dev' }
                ],
                useRouter: false,
                selectedColor: colors.primary,
                unselectedColor: colors.textSecondary,
                iconSize: 20,
                height: 48
            }),
            Text({
                text: 'Hecho con FletBox v1.1.3 · 0 dependencias en runtime',
                size: 12,
                align: 'center',
                color: colors.textSecondary,
                paddingTop: 4,
                paddingBottom: 8,
                width: '100%'
            })
        ]
    });

export const StudioScreen = () => {
    const [wide, setWide] = boxState('studio.wide', atLeast('md'));
    onBreakpointChange(() => setWide(atLeast('md')));
    const isWide = !!wide.valueOf();

    const [page, setPage] = boxState('studio.page', 'Inicio');
    const [category, setCategory] = boxState('studio.category', 'Layout');
    const [dropped, setDropped] = boxState('studio.dropped', []);
    const [selected, setSelected] = boxState('studio.selected', null);
    const [dragging, setDragging] = boxState('studio.dragging', false);
    const [, setMarketItems] = boxState('market.items', []);
    const [, setMarketStatus] = boxState('market.status', 'ready');

    const storedItems = dropped.valueOf();
    const items = /** @type {any[]} */ (Array.isArray(storedItems) ? storedItems : []);
    const selectedId = String( /** @type {any} */ (selected.valueOf()) || '');
    const selectedItem = findNode(items, selectedId);
    const projectName = String(getActiveProject()?.name || 'Proyecto');

    const currentSource = () => {
        const pageName = String(page.valueOf() || 'Inicio');
        if (selectedItem) {
            return {
                name: selectedItem.name,
                tree: selectedItem,
                code: nodeModule(selectedItem, selectedItem.name)
            };
        }
        const screen = { id: 'studio-screen', name: pageName, canvas: items };
        return {
            name: `${pageName} · ${projectName}`,
            tree: {
                id: 'studio-root',
                name: 'Column',
                type: 'Column',
                icon: 'view_stream',
                family: 'Layout',
                props: { gap: 8 },
                children: items
            },
            code: screenModule(screen, projectName)
        };
    };
    const previewCurrent = () => {
        const source = currentSource();
        showComponentPreview({ ...source, author: projectName });
    };
    const publishCurrent = () => {
        const source = currentSource();
        getPublishModal((published) => {
            if (published) {
                setMarketItems((previous) => [
                    published,
                    ...(Array.isArray(previous) ? previous : []).filter((item) => item.id !== published.id)
                ]);
                setMarketStatus('ready');
            }
            goTo('/marketplace');
        }, source);
        openStudioModal('publish');
    };

    const status = Text({
        text: STATUS(page.valueOf(), countNodes(items), !!dragging.valueOf()),
        size: 12,
        color: colors.textSecondary
    });

    const addWidget = (data, parentId = null) => {
        const entry = createNode(data);
        setDropped((previous) => appendNode(previous || [], parentId, entry));
        setSelected(entry.id);
    };
    const clearCanvas = () => {
        setDropped([]);
        setSelected(null);
    };
    const selectItem = (item) => setSelected(item.id);
    const moveWidget = (sourceId, targetId) => {
        setDropped((previous) => moveNode(previous || [], sourceId, targetId));
        setSelected(sourceId);
    };
    const reorderWidgets = (sourceId, targetId) => {
        setDropped((previous) => reorderNode(previous || [], sourceId, targetId));
    };
    const handleDragState = (value) => {
        setDragging(value);
        status.update({
            text: STATUS(page.valueOf(), countNodes(items), value)
        });
    };

    let scaffold = null;
    const refresh = () => {
        status.update({
            text: STATUS(page.valueOf(), countNodes(items), !!dragging.valueOf())
        });
        if (isWide) {
            scaffold.updateLeftNavBar(buildLeftPanel({
                page: page.valueOf(),
                setPage: selectPage,
                category: category.valueOf(),
                setCategory: selectCategory,
                onAdd: addWidget,
                onDragState: handleDragState
            }));
            scaffold.updateRightNavBar(buildRightPanel({ items, selected: selectedItem }));
        }
    };
    const selectPage = (name) => {
        setPage(name);
        refresh();
    };
    const selectCategory = (name) => {
        setCategory(name);
        refresh();
    };

    const body = Container({
        width: '100%',
        minHeight: '100%',
        padding: 16,
        gap: 16,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: isWide ? 'center' : 'flex-start',
        bgColor: colors.background,
        bgImage: `radial-gradient(circle, ${colors.border} 1px, transparent 1px)`,
        bgSize: '16px 16px',
        children: [
            ...(!isWide
                ? [Row({
                    width : '100%',
                    maxWidth: 640,
                    gap: 8,
                    children: [
                        Button({
                            text: 'Previsualizar',
                            iconLeft: 'play_arrow',
                            variant: 'outlined',
                            color: colors.primary,
                            fullWidth: true,
                            flex: 1,
                            height: 40,
                            onPress: previewCurrent
                        }),
                        publishButton(publishCurrent, true)
                    ]
                })]
                : []),
            canvasToolbar({
                count: countNodes(items),
                dragging: !!dragging.valueOf(),
                onClear: clearCanvas
            }),
            phoneScreen({
                items,
                onDrop: addWidget,
                onSelect: selectItem,
                onMove: moveWidget,
                onReorder: reorderWidgets
            }),
            status,
            ...(isWide ? [] : [Container({
                width: '100%',
                maxWidth: 480,
                padding: 16,
                borderRadius: 16,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                child: buildRightPanel({ items, selected: selectedItem })
            })])
        ]
    });

    scaffold = Scaffold({
        appBar: studioAppBar(isWide, previewCurrent, publishCurrent),
        body: body,
        leftNavBar: isWide
            ? () => buildLeftPanel({
                page : page.valueOf(),
                setPage: selectPage,
                category: category.valueOf(),
                setCategory: selectCategory,
                onAdd: addWidget,
                onDragState: handleDragState
            })
            : null,
        leftNavBarWidth: 252,
        rightNavBar: isWide ? () => buildRightPanel({ items, selected : selectedItem }): null,
        rightNavBarWidth: 300,
        bottomBar: studioBottomBar(),
        backgroundColor: colors.background
    });
    scaffold.style.height = '100%';
    return scaffold;
};

export default StudioScreen;
