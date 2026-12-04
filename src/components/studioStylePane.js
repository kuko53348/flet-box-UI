// components/studioStylePane.js
// Pestaña "Estilo" del inspector del Studio (radio, padding, elevación, borde,
// tema, paleta). Vive aparte de studioPanels para mantener cada archivo dentro
// del límite de campos por archivo (CROWDED_FORM).
import { Column, Container, Divider, Slider, Switch, Text, colors, toggleTheme } from 'flet-box';
import { propRow, sectionLabel, swatches } from './studioParts.js';

export const stylePane = () =>
    Column({
        width: '100%',
        gap: 8,
        paddingTop: 12,
        children: [
            sectionLabel('ESTILO'),
            propRow('Radio', Slider({
                value: 12,
                min: 0,
                max: 32,
                step: 2,
                width: 120,
                thumbColor: colors.primary,
                showValue: true
            })),
            propRow('Padding', Slider({
                value: 16,
                min: 0,
                max: 48,
                step: 2,
                width: 120,
                thumbColor: colors.primary,
                showValue: true
            })),
            propRow('Elevación', Slider({
                value: 2,
                min: 0,
                max: 5,
                step: 1,
                width: 120,
                thumbColor: colors.primary,
                showValue: true
            })),
            propRow('Borde', Switch({ label: 'Borde', value: true, activeColor: colors.primary })),
            propRow('Modo oscuro', Switch({
                label: 'Modo oscuro',
                value: false,
                activeColor: colors.primary,
                onPress: () => toggleTheme()
            })),
            Divider({ thickness: 1, color: colors.textSecondary }),
            sectionLabel('PALETA'),
            Container({
                width: '100%',
                padding: 8,
                gap: 8,
                borderRadius: 8,
                border: `1px solid ${colors.border}`,
                children: [
                    Text({ text: 'Tema teal', size: 12, weight: 600, color: colors.text }),
                    swatches([
                        colors.primary,
                        colors.secondary,
                        colors.primaryBg,
                        colors.border,
                        colors.background
                    ]),
                    Text({
                        text: 'Acento de FletBox · claro y oscuro',
                        size: 12,
                        color: colors.textSecondary
                    })
                ]
            })
        ]
    });
