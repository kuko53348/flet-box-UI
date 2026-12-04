// screens/RootScreen.js
// Bienvenida a pantalla completa: introducción rápida a FletBox sin menús laterales.
import { Button, Column, Container, Icon, Row, Text, colors, goTo } from 'flet-box';

export const RootScreen = () => Container({
    width: '100%',
    minHeight: '100vh',
    padding: 24,
    backgroundColor: colors.background,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    child: Column({
        width: '100%',
        maxWidth: 720,
        gap: 24,
        alignItems: 'center',
        children: [
            Container({
                width: 96,
                height: 96,
                borderRadius: 24,
                backgroundColor: colors.primaryBg,
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: 'widgets', size: 48, color: colors.primary })
            }),
            Column({
                gap: 8,
                alignItems: 'center',
                children: [
                    Text({ text: 'Bienvenido a FletBox', size: 40, weight: 700, color: colors.text, align: 'center' }),
                    Text({
                        text: 'Crea interfaces en JavaScript vanilla con widgets, estado reactivo y una sola base de código para web, PWA, Android e iOS.',
                        size: 16,
                        color: colors.textSecondary,
                        align: 'center',
                        lineHeight: 1.5
                    })
                ]
            }),
            Container({
                width: '100%',
                padding: 16,
                borderRadius: 16,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                child: Column({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [
                        Text({ text: 'Empieza rápido', size: 16, weight: 600, color: colors.text }),
                        Text({ text: '• Widgets declarativos y DOM real, sin Virtual DOM.', size: 14, color: colors.textSecondary }),
                        Text({ text: '• Cero dependencias runtime y flujo npm/CLI.', size: 14, color: colors.textSecondary }),
                        Text({ text: '• Diseña en el lienzo, configura navegación y exporta tu app.', size: 14, color: colors.textSecondary })
                    ]
                })
            }),
            Row({
                gap: 12,
                wrap: true,
                justifyContent: 'center',
                children: [
                    Button({
                        text: 'Abrir lienzo',
                        iconLeft: 'dashboard',
                        bgColor: colors.primary,
                        color: colors.onPrimary,
                        onPress: () => goTo('/home')
                    }),
                    Button({
                        text: 'Acerca de FletBox',
                        iconLeft: 'info',
                        variant: 'outlined',
                        color: colors.primary,
                        onPress: () => goTo('/about')
                    })
                ]
            })
        ]
    })
});

export default RootScreen;
