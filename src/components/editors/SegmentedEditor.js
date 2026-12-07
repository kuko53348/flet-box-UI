import { Button, Column, Row, Text, colors } from 'flet-box';

const ALIGN_ICONS = {
    left: 'format_align_left',
    center: 'format_align_center',
    right: 'format_align_right',
    justify: 'format_align_justify',
    top: 'vertical_align_top',
    middle: 'vertical_align_center',
    bottom: 'vertical_align_bottom'
};
const ALIGN_LABELS = { left: 'Izquierda', center: 'Centro', right: 'Derecha', justify: 'Justificar', top: 'Arriba', middle: 'Centro', bottom: 'Abajo' };

export const SegmentedEditor = ({ label, options, value, onChange }) => {
    const buttons = [];
    const selected = String(value);
    const compact = options.length <= 3 && options.every(choice => String(choice).length <= 12);
    const iconOnly = options.every(choice => ALIGN_ICONS[choice]);
    const caption = label === 'verticalAlign'
        ? 'Alinear vertical'
        : label === 'align' || label === 'textAlign' ? 'Alinear' : label;

    if (!compact && !iconOnly) return null;

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            Text({ text: caption, size: 12, weight: 500, color: colors.textSecondary }),
            Row({ gap: 4, alignItems: 'stretch', width: '100%', children: options.map(optionValue => {
                const active = selected === String(optionValue);
                const icon = ALIGN_ICONS[optionValue];
                return Button({
                    text: icon ? '' : String(optionValue),
                    icon,
                    size: 'medium',
                    variant: active ? 'filled' : 'outlined',
                    bgColor: active ? colors.primaryBg : 'transparent',
                    color: active ? colors.primary : colors.textSecondary,
                    borderColor: active ? colors.primary : colors.border,
                    flex: 1,
                    minWidth: 0,
                    padding: 4,
                    'aria-label': icon ? `${caption}: ${ALIGN_LABELS[optionValue]}` : undefined,
                    'aria-pressed': active ? 'true' : 'false',
                    onPress: () => {
                        onChange(optionValue);
                        buttons.forEach(([button, choice, optionIcon]) => {
                            const selectedOption = choice === optionValue;
                            button.style.backgroundColor = selectedOption ? colors.primaryBg : 'transparent';
                            button.style.color = selectedOption ? colors.primary : colors.textSecondary;
                            button.style.borderColor = selectedOption ? colors.primary : colors.border;
                            if (optionIcon) optionIcon.style.color = selectedOption ? colors.primary : colors.textSecondary;
                            button.setAttribute('aria-pressed', selectedOption ? 'true' : 'false');
                        });
                    },
                    ref: (element) => buttons.push([element, optionValue, element?.querySelector('.material-icons')])
                });
            }) })
        ]
    });
};
