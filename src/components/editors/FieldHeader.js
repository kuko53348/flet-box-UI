// components/editors/FieldHeader.js
// Cabecera común de un control: nombre de la prop a la izquierda y su valor
// actual (o una acción corta) a la derecha. Mantiene la misma jerarquía en
// todos los editores del inspector.
import { Row, Text, colors } from 'flet-box';

export const FieldHeader = ({ label = '', value = null, action = null }) => Row({
    gap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    children: [
        Text({
            text: label,
            size: 12,
            weight: 500,
            color: colors.textSecondary,
            flex: 1,
            lineClamp: 1,
            overflow: 'hidden'
        }),
        ...(value !== undefined && value !== null && String(value) !== ''
            ? [Text({ text : String(value), size: 12, weight: 600, color: colors.text })]
            : []),
        ...(action ? [action] : [])
    ]
});
