// screens/AboutScreen.js
// Pantalla informativa sobre FletBox: framework, npm, JS, CLI, docs y recursos.
import {
    Button,
    Card,
    Column,
    Container,
    Divider,
    Icon,
    Row,
    Text,
    colors,
    goTo
} from 'flet-box';

const HIGHLIGHTS = [
    { icon: 'javascript', title: 'JavaScript vanilla', text: 'ESM, sin JSX, sin Virtual DOM. Los widgets son funciones que devuelven elementos reales del DOM.' },
    { icon: 'inventory_2', title: 'npm / CLI', text: 'Paquete flet-box en npm. El CLI crea proyectos, ejecuta dev server, build, verificación y utilidades de API.' },
    { icon: 'widgets', title: '66 widgets', text: 'Catálogo con widgets de layout, formularios, datos, navegación, media, overlays y más, con props verificables.' },
    { icon: 'devices', title: 'Multiplataforma', text: 'Misma base de código para web, PWA, Android e iOS con el flujo de Capacitor/CLI.' }
];

const COMMANDS = [
    { cmd: 'npm install -g flet-box', desc: 'Instalar CLI globalmente (Node >= 20.9)' },
    { cmd: 'flet-box create my-app', desc: 'Crear un proyecto nuevo' },
    { cmd: 'npm run dev', desc: 'Servidor de desarrollo con hot reload' },
    { cmd: 'npm run build', desc: 'Bundle de producción' },
    { cmd: 'npm run verify', desc: 'Verificación de gates y calidad' },
    { cmd: 'npm run check -- --props Button', desc: 'Consultar props reales de un widget' }
];

const LINKS = [
    { label: 'Docs', icon: 'menu_book', url: 'https://kuko53348.github.io/flet-box-docs/' },
    { label: 'npm', icon: 'inventory_2', url: 'https://www.npmjs.com/package/flet-box' },
    { label: 'GitHub', icon: 'code', url: 'https://github.com/kuko53348/flet-box' },
    { label: 'Widgets', icon: 'widgets', url: 'https://kuko53348.github.io/flet-box-widgets-exemples/' }
];

const InfoCard = ({ icon, title, text }) => Card({
    width: '100%',
    boxSizing: 'border-box',
    elevation: 0,
    padding: 16,
    borderRadius: 16,
    bgColor: colors.card,
    borderColor: colors.border,
    child: Row({
        gap: 12,
        alignItems: 'flex-start',
        children: [
            Container({
                width: 40,
                height: 40,
                minWidth: 40,
                borderRadius: 12,
                backgroundColor: colors.primaryBg,
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: icon, size: 24, color: colors.primary })
            }),
            Column({
                flex: 1,
                minWidth: 0,
                gap: 4,
                alignItems: 'stretch',
                children: [
                    Text({ text: title, size: 16, weight: 600, color: colors.text }),
                    Text({ text, size: 14, color: colors.textSecondary, lineHeight: 1.5 })
                ]
            })
        ]
    })
});

const CommandRow = ({ cmd, desc }) => Container({
    width: '100%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    child: Column({
        gap: 4,
        alignItems: 'stretch',
        children: [
            Text({ text: cmd, size: 14, weight: 600, color: colors.text }),
            Text({ text: desc, size: 12, color: colors.textSecondary })
        ]
    })
});

export const AboutScreen = () => Container({
    flex: 1,
    padding: 24,
    overflow: 'auto',
    backgroundColor: colors.background,
    child: Column({
        gap: 24,
        maxWidth: typeof window !== 'undefined' && window.innerWidth >= 1280 ? 1120 : 760,
        margin: '0 auto',
        width: '100%',
        children: [
            Column({
                gap: 12,
                alignItems: 'stretch',
                children: [
                    Text({ text: 'Acerca de FletBox', size: 32, weight: 700, color: colors.text }),
                    Text({
                        text: 'FletBox 1.1.3 es un framework UI declarativo en JavaScript vanilla para crear interfaces web, PWA, Android e iOS desde una sola base de código, con cero dependencias runtime.',
                        size: 16,
                        color: colors.textSecondary,
                        lineHeight: 1.5
                    }),
                    Row({
                        gap: 12,
                        wrap: true,
                        children: [
                            Button({
                                text: 'Ir al lienzo',
                                iconLeft: 'dashboard',
                                bgColor: colors.primary,
                                color: colors.onPrimary,
                                onPress: () => goTo('/home')
                            }),
                            Button({
                                text: 'Gestionar proyectos',
                                iconLeft: 'folder_open',
                                variant: 'outlined',
                                color: colors.primary,
                                onPress: () => goTo('/projects')
                            })
                        ]
                    })
                ]
            }),

            Card({
                width: '100%',
                boxSizing: 'border-box',
                elevation: 0,
                padding: 16,
                borderRadius: 16,
                bgColor: colors.primaryBg,
                borderColor: colors.border,
                child: Column({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [
                        Row({ gap: 8, alignItems: 'center', children: [Icon({ name: 'bolt', size: 24, color: colors.primary }), Text({ text: 'Principios', size: 16, weight: 600, color: colors.text })] }),
                        Text({ text: '• DOM real, sin Virtual DOM.', size: 14, color: colors.textSecondary }),
                        Text({ text: '• API real: no inventar widgets ni props; verificar con cheatsheet/docs.', size: 14, color: colors.textSecondary }),
                        Text({ text: '• Estado con useState, routing, storage, HTTP, temas y utilidades incluidas.', size: 14, color: colors.textSecondary }),
                        Text({ text: '• Verificación antes de terminar: check, ui, verify.', size: 14, color: colors.textSecondary })
                    ]
                })
            }),

            Column({
                gap: 12,
                alignItems: 'stretch',
                children: [
                    Text({ text: 'Lo esencial', size: 24, weight: 700, color: colors.text }),
                    ...HIGHLIGHTS.map(InfoCard)
                ]
            }),

            Divider({ thickness: 1, color: colors.textSecondary }),

            Column({
                gap: 12,
                alignItems: 'stretch',
                children: [
                    Text({ text: 'Comandos npm / CLI', size: 24, weight: 700, color: colors.text }),
                    ...COMMANDS.map(CommandRow)
                ]
            }),

            Divider({ thickness: 1, color: colors.textSecondary }),

            Column({
                gap: 12,
                alignItems: 'stretch',
                children: [
                    Text({ text: 'Documentación y recursos', size: 24, weight: 700, color: colors.text }),
                    Row({
                        gap: 8,
                        wrap: true,
                        children: LINKS.map((link) => Button({
                            text: link.label,
                            iconLeft: link.icon,
                            variant: 'outlined',
                            color: colors.primary,
                            onPress: () => window.open(link.url, '_blank', 'noopener,noreferrer')
                        }))
                    }),
                    Text({
                        text: 'Referencia local: node_modules/flet-box/docs, .fletbox/api/cheatsheet.md y comandos como flet-box check-api / flet-box unpack.',
                        size: 12,
                        color: colors.textSecondary,
                        lineHeight: 1.5
                    })
                ]
            })
        ]
    })
});

export default AboutScreen;
