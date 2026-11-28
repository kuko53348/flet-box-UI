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
    Scaffold,
    Text,
    colors,
    useState as boxState,
    atLeast,
    onBreakpointChange
} from 'flet-box';

import { canvasToolbar, phoneScreen, studioChip } from '../components/studioParts.js';
import { buildLeftPanel, buildRightPanel } from '../components/studioPanels.js';

const STATUS = (page, count = 0, dragging = false) =>
    `${page} · iPhone 15 · 393 × 852 · zoom 100% · ${count} widgets${dragging ? ' · arrastrando…' : ''}`;

const studioAppBar = (isWide) =>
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
                        onPress: () => {}
                    }),
                    Button({
                        text: 'Publicar',
                        icon: 'rocket_launch',
                        bgColor: colors.primary,
                        textColor: colors.onPrimary,
                        onPress: () => {}
                    })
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

    const items = /** @type {any} */ (dropped.valueOf() || []);
    const selectedId = String( /** @type {any} */ (selected.valueOf()) || '');
    const selectedItem = items.find((item) => item.id === selectedId) || null;

    const status = Text({
        text: STATUS(page.valueOf(), items.length, !!dragging.valueOf()),
        size: 12,
        color: colors.textSecondary
    });

    const addWidget = (data) => {
        const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: data && data.name ? data.name : 'Widget',
            icon: data && data.icon ? data.icon : 'widgets',
            category: data && data.category ? data.category : ''
        };
        setDropped((previous) => [...( /** @type {any} */ (previous) || []), entry]);
        setSelected(entry.id);
    };
    const clearCanvas = () => {
        setDropped([]);
        setSelected(null);
    };
    const selectItem = (item) => setSelected(item.id);
    const reorderWidgets = (sourceId, targetId) => {
        setDropped((previous) => {
            const current = /** @type {any} */ (previous) || [];
            const from = current.findIndex((item) => item.id === sourceId);
            const to = current.findIndex((item) => item.id === targetId);
            if (from < 0 || to < 0 || from === to) return current;
            const next = [...current];
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            return next;
        });
    };
    const handleDragState = (value) => {
        setDragging(value);
        status.update({
            text: STATUS(page.valueOf(), items.length, value)
        });
    };

    let scaffold = null;
    const refresh = () => {
        status.update({
            text: STATUS(page.valueOf(), items.length, !!dragging.valueOf())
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
        justifyContent: 'center',
        bgColor: colors.background,
        bgImage: `radial-gradient(circle, ${colors.border} 1px, transparent 1px)`,
        bgSize: '16px 16px',
        children: [
            canvasToolbar({
                count: items.length,
                dragging: !!dragging.valueOf(),
                onClear: clearCanvas
            }),
            phoneScreen({
                items,
                onDrop: addWidget,
                onSelect: selectItem,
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
        appBar: studioAppBar(isWide),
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
