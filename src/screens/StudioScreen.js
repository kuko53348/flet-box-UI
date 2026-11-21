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

const STATUS = (page) => `${page} · iPhone 15 · 393 × 852 · zoom 100%`;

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

    const status = Text({ text: STATUS(page.valueOf()), size: 12, color: colors.textSecondary });

    let scaffold = null;
    const refresh = () => {
        status.update({ text: STATUS(page.valueOf()) });
        if (isWide) {
            scaffold.updateLeftNavBar(buildLeftPanel({
                page: page.valueOf(),
                setPage: selectPage,
                category: category.valueOf(),
                setCategory: selectCategory
            }));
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
            canvasToolbar(),
            phoneScreen(),
            status,
            ...(isWide ? [] : [Container({
                width: '100%',
                maxWidth: 480,
                padding: 16,
                borderRadius: 16,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                child: buildRightPanel()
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
                setCategory: selectCategory
            })
            : null,
        leftNavBarWidth: 252,
        rightNavBar: isWide ? () => buildRightPanel() : null,
        rightNavBarWidth: 300,
        bottomBar: studioBottomBar(),
        backgroundColor: colors.background
    });
    scaffold.style.height = '100%';
    return scaffold;
};

export default StudioScreen;
