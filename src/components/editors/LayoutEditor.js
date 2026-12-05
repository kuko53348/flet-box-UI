// components/editors/LayoutEditor.js
// Bloque "Layout" del inspector: un selector 3x3 de alineación y los cuatro
// ejes en la misma tarjeta. En FletBox no existe `clipBehavior`: el control
// "Clip behavior" edita `overflow`, que es la prop verificada que recorta o
// desplaza el contenido. Para Stack la rejilla escribe su única prop
// `alignment` (9 posiciones); para Container/Row/Column escribe el par
// `justifyContent` + `alignItems`, y gira cuando `direction` es column.
import { Column, Container, Dropdown, Row, Text, colors } from 'flet-box';

/** @type {Array<'flex-start' | 'center' | 'flex-end'>} */
const MAIN = ['flex-start', 'center', 'flex-end'];
/** @type {Array<'flex-start' | 'center' | 'flex-end'>} */
const CROSS = ['flex-start', 'center', 'flex-end'];

const CELL_LABELS = [
    ['arriba a la izquierda', 'arriba', 'arriba a la derecha'],
    ['izquierda', 'centro', 'derecha'],
    ['abajo a la izquierda', 'abajo', 'abajo a la derecha']
];

const STACK_VALUES = [
    ['top-left', 'top-center', 'top-right'],
    ['center-left', 'center', 'center-right'],
    ['bottom-left', 'bottom-center', 'bottom-right']
];

const JUSTIFY_FALLBACK = [
    'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'
];
const ALIGN_FALLBACK = [
    'flex-start', 'center', 'flex-end', 'start', 'end', 'baseline', 'stretch'
];

const optionsFor = (descriptor, fallback) =>
    Array.isArray(descriptor?.options) && descriptor.options.length
        ? descriptor.options
        : fallback;

const normalize = (value) => {
    const raw = String(value ?? '');
    if (raw === 'start') return 'flex-start';
    if (raw === 'end') return 'flex-end';
    return raw;
};

// Devuelve los descriptores que consume la tarjeta y las claves a ocultar del
// listado genérico. Si el widget no tiene ejes ni alignment de 9 posiciones,
// devuelve null y el inspector sigue con sus controles normales.
export const layoutSelection = (descriptors) => {
    const find = (name) => descriptors.find((descriptor) => descriptor.name === name);
    const stack = descriptors.find((descriptor) =>
        descriptor.name === 'alignment' &&
        Array.isArray(descriptor.options) &&
        descriptor.options.length === 9
    );
    const justify = find('justifyContent');
    const align = find('alignItems');

    if (!stack && !(justify && align)) return null;

    const direction = find('flexDirection') || find('direction');
    const overflow = find('overflow');
    const keys = new Set();
    if (stack) {
        keys.add('alignment');
    } else {
        keys.add(justify.name);
        keys.add(align.name);
    }
    if (direction) keys.add(direction.name);
    if (overflow) keys.add(overflow.name);

    return { stack, justify, align, direction, overflow, keys };
};

const field = (descriptor, label, fallback, values, onChange) => {
    const options = optionsFor(descriptor, fallback).map(String);
    const current = String(values[descriptor.name] ?? '');
    return Column({
        gap: 4,
        flex: 1,
        minWidth: 120,
        alignItems: 'stretch',
        children: [
            Dropdown({
                label: label,
                options: options,
                value: options.includes(current) ? current : undefined,
                onPress: (next) => onChange({ [descriptor.name]: next }, descriptor),
                width: '100%',
                borderRadius: 8
            })
        ]
    });
};

export const LayoutEditor = ({ layout, values, onChange }) => {
    const cells = [];
    const isStack = !!layout.stack;
    // Con direction: column el eje principal es el vertical: la rejilla gira
    // para que la columna elegida siga significando "main axis".
    const isColumn = !isStack && layout.direction
        ? String(values[layout.direction.name] ?? 'row').startsWith('column')
        : false;

    const pairFor = (row, col) => isColumn
        ? { main : MAIN[row], cross: CROSS[col] }
        : { main: MAIN[col], cross: CROSS[row] };

    const activeIndex = (() => {
        if (isStack) {
            const current = String(values[layout.stack.name] ?? 'top-left');
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    if (STACK_VALUES[row][col] === current) return row * 3 + col;
                }
            }
            return -1;
        }
        const main = normalize(values[layout.justify.name] ?? 'flex-start');
        const cross = normalize(values[layout.align.name] ?? 'flex-start');
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const pair = pairFor(row, col);
                if (pair.main === main && pair.cross === cross) return row * 3 + col;
            }
        }
        return -1;
    })();

    const paint = (selectedIndex) => {
        cells.forEach((entry, index) => {
            const active = index === selectedIndex;
            entry.element.style.backgroundColor = active ? colors.primaryBg : colors.surface;
            entry.element.style.borderColor = active ? colors.primary : colors.border;
            entry.element.setAttribute('aria-pressed', active ? 'true' : 'false');
            const pill = entry.element.firstElementChild;
            if (pill) pill.style.backgroundColor = active ? colors.primary : colors.textSecondary;
        });
    };

    const select = (row, col) => {
        paint(row * 3 + col);
        if (isStack) {
            onChange({ [layout.stack.name]: STACK_VALUES[row][col] }, layout.stack);
            return;
        }
        const pair = pairFor(row, col);
        onChange({
            [layout.justify.name]: pair.main,
            [layout.align.name]: pair.cross
        }, layout.justify);
    };

    const cell = (row, col) => {
        const index = row * 3 + col;
        const active = index === activeIndex;
        const pair = pairFor(row, col);
        return Container({
            width: 40,
            height: 40,
            borderRadius: 8,
            padding: 8,
            boxSizing: 'border-box',
            // La celda imita el eje del widget: con un Column el eje principal
            // es el vertical, así que la celda también es una columna. Si no,
            // la rejilla quedaba traspuesta: el punto de "arriba a la derecha"
            // se dibujaba abajo a la izquierda.
            direction: isColumn ? 'column' : 'row',
            justifyContent: pair.main,
            alignItems: pair.cross,
            backgroundColor: active ? colors.primaryBg : colors.surface,
            border: `1px solid ${active ? colors.primary : colors.border}`,
            onPress: () => select(row, col),
            'aria-label': `Alinear ${CELL_LABELS[row][col]}`,
            'aria-pressed': active ? 'true' : 'false',
            ref: (element) => cells.push({ element }),
            child: Container({
                width: 12,
                height: 6,
                borderRadius: 999,
                backgroundColor: active ? colors.primary : colors.textSecondary
            })
        });
    };

    const grid = Container({
        padding: 4,
        borderRadius: 12,
        border: `1px solid ${colors.border}`,
        backgroundColor: colors.background,
        child: Column({
            gap: 4,
            children: [0, 1, 2].map((row) => Row({
                gap: 4,
                width: '100%',
                // La rejilla ocupa el ancho de la tarjeta; las nueve celdas se
                // centran dentro de ese ancho en vez de quedarse a la izquierda.
                justifyContent: 'center',
                children: [0, 1, 2].map((col) => cell(row, col))
            }))
        })
    });

    const controls = [];
    if (!isStack && layout.justify) {
        controls.push(field(layout.justify, 'Main axis', JUSTIFY_FALLBACK, values, onChange));
    }
    if (!isStack && layout.align) {
        controls.push(field(layout.align, 'Cross axis', ALIGN_FALLBACK, values, onChange));
    }
    if (layout.direction) {
        controls.push(field(layout.direction, 'Direction', ['row', 'column'], values, onChange));
    }
    if (layout.overflow) {
        controls.push(field(layout.overflow, 'Clip behavior', ['visible', 'hidden', 'scroll', 'auto'], values, onChange));
    }

    return Row({
        gap: 12,
        wrap: 'wrap',
        alignItems: 'flex-end',
        width: '100%',
        children: [
            Column({
                gap: 4,
                flexShrink: 0,
                children: [
                    Text({ text: 'Alignment', size: 12, weight: 500, color: colors.textSecondary }),
                    grid
                ]
            }),
            ...controls
        ]
    });
};
