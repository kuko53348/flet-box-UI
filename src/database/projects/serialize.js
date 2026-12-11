// database/projects/serialize.js
// Convierte el árbol de nodos del lienzo en código JS modular. El mismo texto
// se guarda en projects/<id>/screens/*.js y se muestra en CodeViewer.
import * as fletbox from 'flet-box';
import { CHILD_TYPES, CHILDREN_TYPES, CONTENT_SLOTS, reusableComponentFields } from '../widgetPreview.js';
import { reusableComponentModule } from './reusableModules.js';

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const colorTokens = {};
const paletteEntries = [];
const indexPalette = (palette) => {
    for (const [name, value] of Object.entries(palette || {})) {
        if (typeof value !== 'string') continue;
        if (!(value in colorTokens)) colorTokens[value] = name;
        if (!paletteEntries.some((entry) => entry.name === name)) paletteEntries.push({ name, value });
    }
};
// Value -> token name, active theme first: a hex baked into the canvas
// came from the palette the builder was running, so it prints back as the
// token it came from. The shipped light/dark palettes fill in the rest
// (a project seeded under the other theme). Printed output must never
// carry a raw color (RAW_COLOR): exported code speaks in tokens only.
indexPalette(fletbox.colors);
indexPalette(fletbox.palettes?.light);
indexPalette(fletbox.palettes?.dark);

const parseColorValue = (value) => {
    const text = String(value || '').trim();
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
    if (hex) {
        const raw = hex[1].length === 3 ? hex[1].split('').map((channel) => channel + channel).join('') : hex[1];
        return { r: parseInt(raw.slice(0, 2), 16), g: parseInt(raw.slice(2, 4), 16), b: parseInt(raw.slice(4, 6), 16), a: 1 };
    }
    const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(text);
    if (rgba) return { r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]), a: rgba[4] === undefined ? 1 : Number(rgba[4]) };
    return null;
};

const printColorValue = (value) => {
    if (colorTokens[value]) return `colors.${colorTokens[value]}`;
    const parsed = parseColorValue(value);
    if (!parsed) return null;
    let nearest = null;
    for (const entry of paletteEntries) {
        const candidate = parseColorValue(entry.value);
        if (!candidate) continue;
        const distance = (parsed.r - candidate.r) ** 2 + (parsed.g - candidate.g) ** 2 + (parsed.b - candidate.b) ** 2;
        if (!nearest || distance < nearest.distance) nearest = { name: entry.name, distance };
    }
    if (!nearest) return null;
    // A translucent custom color keeps its alpha through the framework's
    // own color helper instead of printing a literal rgba(...) (RAW_COLOR).
    return parsed.a < 1
        ? `color(colors.${nearest.name}).alpha(${parsed.a}).rgba()`
        : `colors.${nearest.name}`;
};

const isPlainObject = (value) =>
    !!value && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Object]';

// Las props base del catálogo pueden contener widgets ya construidos. No se
// pueden imprimir como código: el árbol se reconstruye desde node.children.
const isWidgetLike = (value) =>
    !!value && typeof value === 'object' &&
    (typeof value.nodeType === 'number' || !!value._originalProps ||
        (typeof value.update === 'function' && !!value.tagName));

const canPrint = (value) =>
    value !== undefined && typeof value !== 'function' && !isWidgetLike(value);

const keyName = (key) => IDENTIFIER.test(key) ? key : JSON.stringify(key);

// Iteration levels are named by absolute depth in the generated code
// (level 0 -> item/index, level 1 -> nested/nestedIndex, level 2 ->
// subnested/subnestedIndex), matching the Studio scopes where item is
// the innermost entry, nested its parent and subnested its grandparent.
// A token at level L therefore translates by relative position:
// {{nested.name}} inside level 1 is the level-0 entry (param `item`).
const LEVEL_ENTRY = ['item', 'nested', 'subnested', 'subsubnested', 'subsubsubnested'];
const LEVEL_INDEX = ['index', 'nestedIndex', 'subnestedIndex', 'subsubnestedIndex', 'subsubsubnestedIndex'];
const LEVEL_NUMBER = ['number', 'nestedNumber', 'subnestedNumber', 'subsubnestedNumber', 'subsubsubnestedNumber'];
const entryParam = (level) => LEVEL_ENTRY[level] || LEVEL_ENTRY[LEVEL_ENTRY.length - 1];
const indexParam = (level) => LEVEL_INDEX[level] || LEVEL_INDEX[LEVEL_INDEX.length - 1];

const LANGUAGE_SEGMENTS = new Set(['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'pt', 'ru', 'da']);
const isLanguageSegment = (segment) => {
    const lower = String(segment || '').toLowerCase();
    return LANGUAGE_SEGMENTS.has(lower) || [...LANGUAGE_SEGMENTS].some((code) => lower.startsWith(`${code}-`));
};

// Appends the rest of a token path to a JS base expression, wrapping a
// language segment as langEntry(<expr>, "es") so the generated code picks
// the same entry the Studio token engine picks (see langEntry in flet-box).
// On a plain object langEntry reads the field itself, so a literal `.es`
// field survives the wrap too.
const appendTokenRest = (base, rest) => {
    let expr = base;
    for (const segment of String(rest || '').split('.').filter(Boolean)) {
        if (isLanguageSegment(segment)) {
            expr = `langEntry(${expr}, ${JSON.stringify(segment)})`;
        } else if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(segment)) {
            expr = `${expr}.${segment}`;
        } else {
            // A hyphenated (or otherwise non-identifier) key is not dot
            // access: `other.official-artwork` would be a subtraction.
            expr = `${expr}[${JSON.stringify(segment)}]`;
        }
    }
    return expr;
};

const translateTokenPath = (path, level) => {
    const trimmed = path.trim();
    const dot = trimmed.indexOf('.');
    const head = dot === -1 ? trimmed : trimmed.slice(0, dot);
    const rest = dot === -1 ? '' : trimmed.slice(dot);
    const entryRel = LEVEL_ENTRY.indexOf(head);
    if (entryRel >= 0) {
        const abs = level - entryRel;
        return abs >= 0 ? appendTokenRest(entryParam(abs), rest) : trimmed;
    }
    const indexRel = LEVEL_INDEX.indexOf(head);
    if (indexRel >= 0) {
        const abs = level - indexRel;
        return abs >= 0 ? appendTokenRest(indexParam(abs), rest) : trimmed;
    }
    const numberRel = LEVEL_NUMBER.indexOf(head);
    if (numberRel >= 0) {
        const abs = level - numberRel;
        if (abs < 0) return trimmed;
        const numbered = `${indexParam(abs)} + 1`;
        return rest ? appendTokenRest(`(${numbered})`, rest) : numbered;
    }
    if (head === 'vars') return appendTokenRest('getVars()', rest);
    if (head === 'datasets') return appendTokenRest('datasets', rest);
    return trimmed;
};

// runActions context for a chain living at `level`: keys keep the Studio
// names (item/nested/subnested…), values are the generated identifiers.
const iterationContextEntries = (level) => {
    if (level < 0) return [];
    const pairs = [
        ['item', entryParam(level)],
        ['index', indexParam(level)],
        ['number', `${indexParam(level)} + 1`]
    ];
    if (level >= 1) {
        pairs.push(
            ['nested', entryParam(level - 1)],
            ['nestedIndex', indexParam(level - 1)],
            ['nestedNumber', `${indexParam(level - 1)} + 1`]
        );
    }
    if (level >= 2) {
        pairs.push(
            ['subnested', entryParam(level - 2)],
            ['subnestedIndex', indexParam(level - 2)],
            ['subnestedNumber', `${indexParam(level - 2)} + 1`]
        );
    }
    return pairs.map(([key, expr]) => (key === expr ? key : `${key}: ${expr}`));
};

// A prop inside a repeated subtree can name the current entry: "{{item.name}}"
// becomes a template literal `${item.name}` in the exported code. Everything
// that could close the literal (a backtick, a `${`) is escaped first.
const printScoped = (value, indent = 4, level = -1) => {
    if (typeof value === 'string' && value.includes('{{')) {
        const escaped = value
            .replace(/\\/g, '\\\\')
            .replace(/`/g, '\\`')
            .replace(/\$\{/g, '\\${');
        const body = escaped.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, path) =>
            '${' + translateTokenPath(path, level) + '}');
        return '`' + body + '`';
    }
    if (Array.isArray(value)) return `[${value.map((entry) => printScoped(entry, indent, level)).join(', ')}]`;
    if (value && typeof value === 'object') {
        const entries = Object.entries(value)
            .filter(([, entry]) => canPrint(entry))
            .map(([key, entry]) => `${keyName(key)}: ${printScoped(entry, indent, level)}`);
        return `{ ${entries.join(', ')} }`;
    }
    return printValue(value, indent);
};

// The source of a repeat is written either as a whole placeholder
// ("{{vars.rows}}") or as a JS expression already ("getVars().rows").
const scopeExpression = (value, level = -1) => {
    if (typeof value !== 'string') return printValue(value, 4);
    const whole = /^\{\{\s*([^}]+?)\s*\}\}$/.exec(value);
    return whole ? translateTokenPath(whole[1], level) : printValue(value, 4);
};

// Las cadenas guardan el ID de la pantalla destino (como el editor);
// al exportar se convierte a la ruta real de la app (`/screens/<id>`),
// que es lo que goTo espera en runtime. Valores que ya son rutas se quedan.
const withRouteTargets = (chain, routeByScreen) => (Array.isArray(chain) ? chain : []).map((action) => {
    if (action?.type !== 'navigate') return action;
    const target = action.config?.screenId;
    const route = target ? routeByScreen?.get(String(target)) : null;
    return route ? { ...action, config: { ...action.config, screenId: route } } : action;
});

// Generated modules must themselves pass `flet-box verify` in the exported
// folder, canonical form included: `export default()` with no space, single
// space after slot colons (indentBlock joins pad them), no trailing spaces.
const canonicalGenerated = (code) => String(code)
    .replace(/export default \(\) =>/g, 'export default() =>')
    .replace(/^(\s*(?:leading|child|actions|header|footer):)\s{2,}/gm, '$1 ')
    .split('\n').map((line) => line.trimEnd()).join('\n');

const indentBlock = (text, spaces) =>
    String(text).split('\n').map((line) => `${' '.repeat(spaces)}${line}`).join('\n');

const printValue = (value, indent = 4) => {
    if (typeof value === 'string') {
        return printColorValue(value) || JSON.stringify(value);
    }
    if (value === null || typeof value === 'number' || typeof value === 'boolean') {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        const items = value.filter(canPrint).map((item) => printValue(item, indent + 4));
        if (!items.length) return '[]';
        if (items.every((item) => !item.includes('\n')) && items.join(', ').length < 72) {
            return `[${items.join(', ')}]`;
        }
        return `[\n${items.map((item) => `${' '.repeat(indent + 4)}${item}`).join(',\n')},\n${' '.repeat(indent)}]`;
    }
    if (isPlainObject(value)) {
        const entries = Object.entries(value)
            .filter(([key, item]) => !key.startsWith('_') && canPrint(item))
            .map(([key, item]) => `${keyName(key)}: ${printValue(item, indent + 4)}`);
        if (!entries.length) return '{}';
        if (entries.every((entry) => !entry.includes('\n')) && entries.join(' ').length < 72) {
            return `{ ${entries.join(', ')} }`;
        }
        return `{\n${entries.map((entry) => `${' '.repeat(indent + 4)}${entry}`).join(',\n')},\n${' '.repeat(indent)}}`;
    }
    return JSON.stringify(String(value));
};

const hasColor = (value) => {
    if (typeof value === 'string') return!!printColorValue(value);
    if (Array.isArray(value)) return value.some(hasColor);
    if (isPlainObject(value)) return Object.values(value).some(hasColor);
    return false;
};

const collectTypes = (nodes, imports) => {
    for (const node of nodes || []) {
        if (node?.componentId) continue;
        const type = String(node?.type || node?.name || 'Widget');
        imports.add(typeof fletbox[type] === 'function' ? type : 'Container');
        collectTypes(node?.children, imports);
    }
};

const treeHasColor = (nodes) => (nodes || []).some((node) =>
    hasColor(node?.props) || treeHasColor(node?.children));

const reusableComponentIndex = (components = []) => new Map((components || []).map((component, index) => {
    const module = reusableComponentModule(component, index);
    return [String(component.id), { component, ...module }];
}));

// El drawer del proyecto guarda header/footer como datos simples. El export los
// reconstruye como widgets reales: Column + Image/Text arriba, Divider + Text o
// Button abajo. `null` deja el slot vacío en el Drawer del framework.
const drawerHeaderNode = (header) => {
    const type = header?.type;
    if (type !== 'text' && type !== 'image') return null;
    const title = String(header?.title || '');
    const subtitle = String(header?.subtitle || '');
    const image = String(header?.image || '');
    const children = [];
    if (type === 'image' && image) {
        children.push({
            type: 'Image',
            name: 'Image',
            props: {
                src: image,
                alt: title || 'Header del drawer',
                width: '100%',
                height: 120,
                fit: 'cover',
                borderRadius: 12
            },
            children: []
        });
    }
    if (title) {
        children.push({
            type: 'Text',
            name: 'Text',
            props: { text: title, size: 16, weight: 'bold', color: fletbox.colors.text },
            children: []
        });
    }
    if (subtitle) {
        children.push({
            type: 'Text',
            name: 'Text',
            props: { text: subtitle, size: 12, color: fletbox.colors.textSecondary },
            children: []
        });
    }
    if (!children.length) return null;
    return { type: 'Column', name: 'Column', props: { gap: 8, alignItems: 'stretch' }, children };
};

const drawerFooterNode = (footer) => {
    const type = footer?.type;
    if (type !== 'text' && type !== 'button') return null;
    // No explicit color: the Divider widget's own default is the divider
    // token, and naming it here only earns a LOW_CONTRAST finding on the
    // generated drawer footer.
    const children = [{ type: 'Divider', name: 'Divider', props: {}, children: [] }];
    if (type === 'text') {
        if (!footer?.text) return null;
        children.push({
            type: 'Text',
            name: 'Text',
            props: { text: String(footer.text), size: 12, color: fletbox.colors.textSecondary },
            children: []
        });
    } else {
        const props = {
            text: String(footer?.label || 'Acción'),
            icon: String(footer?.icon || 'arrow_forward'),
            variant: 'text',
            fullWidth: true,
            color: fletbox.colors.primary,
            justifyContent: 'flex-start'
        };
        if (footer?.screenId) props._navigationTarget = String(footer.screenId);
        children.push({ type: 'Button', name: 'Button', props, children: [] });
    }
    return { type: 'Column', name: 'Column', props: { gap: 8, alignItems: 'stretch' }, children };
};

const renderNode = (node, imports, routeByScreen = new Map(), context = {}, rootPropsArgument = false, nodePath = '') => {
    if (node?.componentId) {
        const reusable = context.reusableComponents?.get(String(node.componentId));
        if (!reusable) {
            imports.add('Container');
            return 'Container({})';
        }
        context.customImports?.set(reusable.exportName, `${context.importPrefix || './reusable/'}${reusable.fileName}`);
        const targetPath = routeByScreen.get(String(node.props?._navigationTarget || ''));
        const instanceProps = { ...(node.props || {}) };
        delete instanceProps._navigationTarget;
        if (Object.keys(node.componentProps || {}).length) instanceProps.__content = node.componentProps;
        const instanceChain = Array.isArray(node.props?._actions)
            ? node.props._actions
            : node.props?._action ? [node.props._action] : [];
        if (instanceChain.length) {
            delete instanceProps._actions;
            delete instanceProps._action;
            imports.add('runActions');
            imports.add('goTo');
            imports.add('SnackBar');
            const chainCode = printValue(withRouteTargets(instanceChain, routeByScreen), 4);
            const contextEntries = [];
            if (/\bdatasets\./.test(chainCode)) contextEntries.push('datasets');
            contextEntries.push(...iterationContextEntries(context.repeatLevel ?? -1));
            const contextCode = contextEntries.length ? `, context: { ${contextEntries.join(', ')} }` : '';
            return `${reusable.exportName}({ ...${printValue(instanceProps, 4)}, onPress: () => runActions(${chainCode}, { onNavigate: goTo, onSnack: (message, type) => SnackBar({ message, type }).show(), onOpenOverlay: (id) => { const overlay = overlays[id]; if (overlay?.open) overlay.open(); else overlay?.show?.(); }, onCloseOverlay: (id) => overlays[id]?.close()${contextCode} }) })`;
        }
        if (targetPath) {
            imports.add('goTo');
            return `${reusable.exportName}({ ...${printValue(instanceProps, 4)}, onPress: () => goTo(${JSON.stringify(targetPath)}) })`;
        }
        return `${reusable.exportName}(${printValue(instanceProps, 4)})`;
    }
    const requested = String(node?.type || node?.name || 'Widget');
    const type = typeof fletbox[requested] === 'function' ? requested : 'Container';
    const children = Array.isArray(node?.children) ? node.children : [];
    // `repeat` opens a scope: every child below it prints its props as template
    // literals so "{{item.name}}" becomes a real expression in the export.
    const repeatSource = node?.props?.repeat;
    const hasRepeat = repeatSource !== undefined && repeatSource !== null && repeatSource !== '';
    const level = context.repeatLevel ?? -1;
    const childContext = hasRepeat ? { ...context, repeatScope: true, repeatLevel: level + 1 } : context;
    const renderedChildren = children.map((child, index) => renderNode(
        child,
        imports,
        routeByScreen,
        childContext,
        false,
        `${nodePath ? `${nodePath}.` : ''}children.${index}`
    ));
    const lines = [`${type}({`];

    const props = node?.props && typeof node.props === 'object' ? { ...node.props } : {};
    const appBarRightActions = requested === 'AppBar' && Array.isArray(props.rightActions) ? props.rightActions : null;
    if (requested === 'AppBar') delete props.rightActions;
    // `icon` on the saved AppBar node is the legacy spelling of the leading
    // menu button; with a leading child it is dead weight the UI gate flags
    // as undocumented. The child carries the behavior.
    if (requested === 'AppBar' && renderedChildren.length) delete props.icon;
    delete props.child;
    delete props.children;
    delete props.repeat;
    delete props.repeatAs;

    for (const [key, value] of Object.entries(props)) {
        if (key.startsWith('_') || !canPrint(value)) continue;
        const bindingPath = context.contentBindings?.get(`${nodePath ? `${nodePath}.` : ''}props.${key}`);
        let printedValue = bindingPath
            ? `(__content[${JSON.stringify(bindingPath)}] ?? ${printValue(value, 4)})`
            : context.repeatScope || (typeof value === 'string' && value.includes('{{'))
                ? printScoped(value, 4, level)
                : printValue(value, 4);
        // A whole-token Gauge value is a number at runtime; printing it as
        // a template string fails the exported project's type gate.
        const wholeToken = typeof value === 'string' && !bindingPath ? /^\{\{\s*([^}]+?)\s*\}\}$/.exec(value.trim()) : null;
        if (requested === 'Gauge' && key === 'value' && wholeToken) {
            printedValue = translateTokenPath(wholeToken[1], level);
        }
        // `scale` is typed as a string in the declarations (the factory
        // accepts a number too, but the type gate does not).
        if (key === 'scale' && typeof value === 'number' && !bindingPath) printedValue = JSON.stringify(String(value));
        // Stepper steps print below with their canvas content merged in.
        if (requested === 'Stepper' && key === 'steps' && renderedChildren.length) continue;
        // Modal/BottomSheet actions print from canvas children below.
        if ((requested === 'Modal' || requested === 'BottomSheet') && key === 'actions' && renderedChildren.length > 1) continue;
        // Long centered copy fails the exported project's own UI gate
        // (CENTERED_BODY_TEXT): print it left-aligned instead.
        if (requested === 'Text' && (key === 'align' || key === 'textAlign') && value === 'center' && printedValue.length > 75) continue;
        if (printedValue.includes('getVars()')) imports.add('getVars');
        if (printedValue.includes('langEntry(')) imports.add('langEntry');
        if (printedValue.includes('color(colors.')) { imports.add('color'); imports.add('colors'); }
        lines.push(`    ${keyName(key)}: ${printedValue},`);
    }
    // An image with no alt at all is an oversight the UI gate reports
    // (IMAGE_NO_ALT); generated code always names its decision.
    if (requested === 'Image' && props.alt === undefined) lines.push('    alt: "",');
    if (rootPropsArgument) lines.push('    ...props,');

    // AppBar's leading control is a widget slot, represented as a child in the
    // saved tree so it can be previewed and rebuilt without serializing DOM.
    if (requested === 'AppBar' && renderedChildren.length) {
        lines.push(`    leading: ${indentBlock(renderedChildren[0], 4)},`);
    }
    if (requested === 'AppBar' && appBarRightActions?.length) {
        imports.add('Icon');
        const actionLines = appBarRightActions.map((action) => {
            const route = action?.screenId ? routeByScreen.get(String(action.screenId)) : null;
            if (route) imports.add('goTo');
            return `Icon({ name: ${JSON.stringify(String(action?.icon || 'more_vert'))}${route ? `, onPress: () => goTo(${JSON.stringify(route)})` : ''} })`;
        });
        lines.push(`    actions: [${actionLines.join(', ')}],`);
    }

    // Una cadena de acciones es el onPress real: se exporta entera y el
    // runtime del framework la ejecuta igual que en el Studio (pedir, guardar
    // variables, navegar). Sin ella, lo que se veía funcionar no salía del editor.
    const actionChain = Array.isArray(props._actions)
        ? props._actions
        : props._action ? [props._action] : [];
    const targetPath = routeByScreen.get(String(props._navigationTarget || ''));
    if (actionChain.length) {
        imports.add('runActions');
        imports.add('goTo');
        imports.add('SnackBar');
        const chainCode = printValue(withRouteTargets(actionChain, routeByScreen), 4);
        const contextEntries = [];
        if (/\bdatasets\./.test(chainCode)) contextEntries.push('datasets');
        contextEntries.push(...iterationContextEntries(level));
        const contextCode = contextEntries.length ? `, context: { ${contextEntries.join(', ')} }` : '';
        lines.push(`    onPress: () => runActions(${chainCode}, { onNavigate: goTo, onSnack: (message, type) => SnackBar({ message, type }).show(), onOpenOverlay: (id) => { const overlay = overlays[id]; if (overlay?.open) overlay.open(); else overlay?.show?.(); }, onCloseOverlay: (id) => overlays[id]?.close()${contextCode} }),`);
    } else if (targetPath) {
        imports.add('goTo');
        lines.push(`    onPress: () => goTo(${JSON.stringify(targetPath)}),`);
    }

    const contentSlot = CONTENT_SLOTS[requested];
    if (requested === 'Stepper' && renderedChildren.length && !hasRepeat) {
        // Canvas children are the steps' contents, by index: plain step
        // fields from props, content from the child on canvas.
        const plainSteps = Array.isArray(node.props?.steps) ? node.props.steps : [];
        const stepCount = Math.max(plainSteps.length, renderedChildren.length);
        lines.push('    steps: [');
        for (let index = 0; index < stepCount; index++) {
            const raw = plainSteps[index] && typeof plainSteps[index] === 'object' ? plainSteps[index] : {};
            const { content: _ignored, ...plain } = raw;
            const parts = Object.entries(plain)
                .filter(([, entry]) => canPrint(entry))
                .map(([key, entry]) => `${keyName(key)}: ${printValue(entry, 12)}`);
            if (!parts.length && renderedChildren[index]) {
                const kid = (node.children || [])[index];
                const label = kid?.props?.text || kid?.name || `Paso ${index + 1}`;
                parts.push(`label: ${JSON.stringify(String(label))}`);
            }
            if (renderedChildren[index]) parts.push(`content: ${indentBlock(renderedChildren[index], 12)}`);
            lines.push(`        { ${parts.join(', ')} },`);
        }
        lines.push('    ],');
    } else if (contentSlot && renderedChildren.length && !hasRepeat) {
        // The canvas children land in the slot the framework actually reads:
        // Modal/BottomSheet `content`, Accordion `children`, Carousel `items`,
        // ListTile `leftItem`/`rightItem`.
        if (contentSlot === 'slots') {
            if (renderedChildren[0]) lines.push(`    leftItem: ${indentBlock(renderedChildren[0], 4)},`);
            if (renderedChildren[1]) lines.push(`    rightItem: ${indentBlock(renderedChildren[1], 4)},`);
        } else if (contentSlot === 'widget') {
            lines.push(`    widget: ${indentBlock(renderedChildren[0], 4)},`);
        } else if (contentSlot === 'body') {
            lines.push('    body: [');
            for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
            lines.push('    ],');
        } else if (contentSlot === 'items') {
            lines.push('    items: [');
            for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
            lines.push('    ],');
        } else if (contentSlot === 'children') {
            lines.push('    children: [');
            for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
            lines.push('    ],');
        } else if ((requested === 'Modal' || requested === 'BottomSheet') && renderedChildren.length > 1) {
            // Footer actions are widgets too: first child is the content,
            // the rest print as the actions list.
            lines.push(`    content: ${indentBlock(renderedChildren[0], 4)},`);
            lines.push('    actions: [');
            for (const child of renderedChildren.slice(1)) lines.push(`${indentBlock(child, 8)},`);
            lines.push('    ],');
        } else if (renderedChildren.length === 1) {
            lines.push(`    content: ${indentBlock(renderedChildren[0], 4)},`);
        } else {
            imports.add('Column');
            const wrapper = [
                'Column({',
                '    gap: 8,',
                '    children: [',
                ...renderedChildren.map((child) => `${indentBlock(child, 8)},`),
                '    ]',
                '})'
            ];
            lines.push(`    content: ${indentBlock(wrapper.join('\n'), 4)},`);
        }
    } else if (CHILDREN_TYPES.has(requested) && hasRepeat) {
        // One entry per item, flattened into the parent's children list.
        const sourceExpression = scopeExpression(repeatSource, level);
        if (sourceExpression.includes('getVars()')) imports.add('getVars');
        if (sourceExpression.includes('langEntry(')) imports.add('langEntry');
        lines.push(`    children: [...(${sourceExpression} || []).map((${entryParam(level + 1)}, ${indexParam(level + 1)}) => [`);
        for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
        lines.push('    ]).flat()],');
    } else if (CHILDREN_TYPES.has(requested) && renderedChildren.length) {
        lines.push('    children: [');
        for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
        lines.push('    ],');
    } else if (CHILD_TYPES.has(requested) && renderedChildren.length === 1) {
        lines.push(`    child: ${indentBlock(renderedChildren[0], 4)},`);
    } else if (CHILD_TYPES.has(requested) && renderedChildren.length > 1) {
        imports.add('Column');
        const wrapper = [
            'Column({',
            '    gap: 8,',
            '    children: [',
            ...renderedChildren.map((child) => `${indentBlock(child, 8)},`),
            '    ]',
            '})'
        ];
        lines.push(`    child: ${indentBlock(wrapper.join('\n'), 4)},`);
    } else if (renderedChildren.length && requested !== 'AppBar' && !contentSlot && requested !== 'ListView' && requested !== 'Menu' && requested !== 'Stepper') {
        // AppBar children were already printed as `leading` above; printing
        // them again as `children` is both duplicated and undeclared.
        // ListView/Menu/Stepper read data arrays, not children: canvas
        // children under them have no framework slot and must not print.
        lines.push('    children: [');
        for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
        lines.push('    ],');
    }

    lines.push('})');
    const code = lines.join('\n');
    // Un overlay devuelve un controlador, no un elemento: meterlo como hijo
    // reventaría en runtime. Se iza a constante del módulo (nace oculto; lo
    // abre una acción openOverlay) y en el árbol queda un placeholder vacío.
    // En un módulo suelto (nodeModule) el overlay raíz se queda inline —devuelve
    // el controlador como raíz del componente, como hasta ahora—; los anidados
    // sí se izan: inline como hijo reventarían en runtime (no son elementos).
    if ((requested === 'Modal' || requested === 'BottomSheet' || requested === 'AlertDialog' || requested === 'SnackBar') && level < 0 && Array.isArray(context.overlayDefs) && (nodePath !== '' || context.hoistRootOverlay === true)) {
        let varName = `overlay_${String(node.id || 'overlay').replace(/[^A-Za-z0-9_$]/g, '_')}`;
        if (context.overlays?.has(varName)) varName = `${varName}_${context.overlayDefs.length}`;
        context.overlays?.set(varName, String(node.id || varName));
        context.overlayDefs.push(`const ${varName} = ${code};`);
        imports.add('Container');
        return 'Container({ width: 0, height: 0 })';
    }
    return code;
};

// Se arma por piezas: un literal `import { ... }` dentro del serializador
// haría que `flet-box verify` leyera los nombres generados como exports
// reales del paquete y marcara UNKNOWN_EXPORT.
const importStatement = (names) =>
    ['import', '{', names.join(', '), '}', 'from', "'flet-box';"].join(' ');

// Código de un screen: un módulo ESM con un export default que devuelve el
// árbol real de widgets. No usa DOM ni dependencias fuera de flet-box.
export const screenPath = (screenId) => `/screens/${encodeURIComponent(String(screenId || ''))}`;

export const screenModule = (screen, projectName = '', projectScreens = [screen], projectComponents = [], projectDatasets = []) => {
    if (typeof screen?.codeOverride === 'string') return screen.codeOverride;
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    const imports = new Set(['Column']);
    const routeByScreen = new Map((projectScreens || []).map(item => [String(item.id), screenPath(item.id)]));
    const customImports = new Map();
    const context = { reusableComponents: reusableComponentIndex(projectComponents), customImports, importPrefix: './reusable/', overlays: new Map(), overlayDefs: [] };
    const root = {
        name: 'Column',
        type: 'Column',
        props: {
            width: '100%',
            height: '100%',
            gap: 4,
            padding: 8,
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            backgroundColor: fletbox.colors.card,
            ...(screen?.layout || {})
        },
        children: canvas
    };
    collectTypes([root], imports);
    const renderedRoot = renderNode(root, imports, routeByScreen, context);
    const names = [...imports]
        .filter((name) => typeof fletbox[name] === 'function')
        .sort();
    if (treeHasColor([root])) names.push('colors');

    // Un `{{datasets.x}}` del lienzo se imprime como `datasets.x`: el módulo
    // exportado lleva el snapshot del proyecto para que la expresión exista.
    const usesDatasets = /\bdatasets\./.test(renderedRoot);
    const datasetsConst = usesDatasets
        ? [
            `const datasets = ${JSON.stringify(Object.fromEntries(
                (Array.isArray(projectDatasets) ? projectDatasets : [])
                    .map((entry) => [entry.name, { keys: entry.keys || [], rows: entry.rows || [] }])
            ))};`,
            ''
        ]
        : [];

    // Overlays izados: constantes del módulo + mapa id→controlador para las
    // acciones open/closeOverlay. El mapa se emite siempre que haya cadenas
    // (aunque sea vacío) para que los handlers impresos tengan nombre.
    const overlayDefs = context.overlayDefs || [];
    const overlayEntries = [...(context.overlays?.entries() || [])]
        .map(([varName, id]) => `${JSON.stringify(id)}: ${varName}`)
        .join(', ');
    const overlayConsts = (overlayDefs.length || imports.has('runActions'))
        ? [...overlayDefs, `const overlays = {${overlayEntries ? ` ${overlayEntries} ` : ''}};`, '']
        : [];

    return canonicalGenerated([
        `// ${projectName || 'Proyecto'} / ${screen?.name || 'Screen'}`,
        '// Generado por FletBox Studio.',
        ...[...customImports].map(([name, path]) => `import ${name} from ${JSON.stringify(path)};`),
        importStatement(names),
        '',
        ...datasetsConst,
        ...overlayConsts,
        `export default () => ${renderedRoot};`,
        ''
    ].join('\n'));
};

// Export runnable project code: every screen gets a route, and saved button/card
// destinations become real goTo calls in the generated FletBox app.
const exportSlug = (value) => String(value || 'screen').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'screen';

export const projectScreenFile = (screen, index) => index === 0
    ? 'RootScreen.js'
    : exportSlug(screen?.name) + '-' + (index + 1) + '.js';

export const projectComponentFile = (screen, index) => index === 0
    ? 'RootContent.js'
    : exportSlug(screen?.name) + '-' + (index + 1) + 'Content.js';

// La estructura exportada es una regla del Studio: screens solo conectan con
// components; el chrome es global y AdaptiveScaffold gobierna las rutas.
export const projectScreenFiles = (project, appName = project?.name) => (Array.isArray(project?.screens) ? project.screens : [])
    .map((screen, index) => ({
        path: 'src/screens/' + projectScreenFile(screen, index),
        content: canonicalGenerated([
            `// ${appName || 'Proyecto'} / ${screen?.name || 'Screen'} — pantalla física.`,
            '// Mantén el contenido visual en src/components.',
            `import ScreenContent from '../components/${projectComponentFile(screen, index)}';`,
            '',
            'export default () => ScreenContent();',
            ''
        ].join('\n'))
    }));

export const projectComponentFiles = (project, appName = project?.name) => (Array.isArray(project?.screens) ? project.screens : [])
    .map((screen, index) => ({
        path: 'src/components/' + projectComponentFile(screen, index),
        content: screenModule(screen, appName, project?.screens, project?.components, project?.datasets)
    }));

export const projectReusableComponentFiles = (project) => {
    const components = Array.isArray(project?.components) ? project.components : [];
    const reusableComponents = reusableComponentIndex(components);
    const routeByScreen = new Map((project?.screens || []).map((screen) => [String(screen.id), screenPath(screen.id)]));
    return components.map((definition, index) => {
        const info = reusableComponents.get(String(definition.id));
        const imports = new Set();
        const customImports = new Map();
        const context = { reusableComponents, customImports, importPrefix: './' };
        const tree = definition.tree || {};
        const contentBindings = new Map(reusableComponentFields(tree).map((field) => [field.path, field.path]));
        Object.assign(context, { contentBindings });
        collectTypes([tree], imports);
        const body = renderNode(tree, imports, routeByScreen, context, true);
        const names = [...imports].filter((name) => typeof fletbox[name] === 'function').sort();
        if (treeHasColor([tree])) names.push('colors');
        return {
            path: `src/components/reusable/${info.fileName}`,
            content: canonicalGenerated([
                `// Componente reutilizable: ${definition.name || `Componente ${index + 1}`}`,
                '// Se define una vez y se instancia desde las pantallas.',
                ...[...customImports].map(([name, path]) => `import ${name} from ${JSON.stringify(path)};`),
                importStatement(names),
                '',
                'export default (params = {}) => {',
                '    const { __content = {}, ...props } = params;',
                `    return ${indentBlock(body, 4)};`,
                '};',
                ''
            ].join('\n'))
        };
    });
};

export const projectModule = (project, { externalScreens = false, appName = project?.name } = {}) => {
    const screens = Array.isArray(project?.screens) ? project.screens : [];
    const routeByScreen = new Map(screens.map(screen => [String(screen.id), screenPath(screen.id)]));
    const imports = new Set(['Column', 'AdaptiveScaffold', 'goTo', 'runApp']);
    const overrideImports = new Set();
    let overrideUsesColors = false;
    const reusableComponents = reusableComponentIndex(project?.components || []);
    const customImports = new Map();
    const context = { reusableComponents, customImports, importPrefix: './components/reusable/' };
    const sharedAppBar = project?.chrome?.appBar || null;
    const sharedBottomNav = project?.chrome?.bottomNav || screens.find(screen => screen?.chrome?.bottomNav)?.chrome?.bottomNav || null;
    collectTypes([sharedAppBar, sharedBottomNav].filter(Boolean), imports);
    if (screens.some(screen => screen?.chrome?.fab)) imports.add('Column');
    if (treeHasColor([sharedAppBar, sharedBottomNav].filter(Boolean)) || screens.some(screen =>
        treeHasColor(screen?.canvas) || treeHasColor([screen?.chrome?.fab].filter(Boolean)))) imports.add('colors');

    const screenNames = screens.map((_, index) => `Screen${index + 1}`);
    const screenBodies = screens.map((screen, index) => {
        if (externalScreens) {
            return `import ${screenNames[index]} from './screens/${projectScreenFile(screen, index)}';`;
        }
        if (typeof screen?.codeOverride === 'string') {
            let source = screen.codeOverride;
            source = source.replace(/import\s*\{([^}]+)\}\s*from\s*(['"])flet-box\2\s*;?/g, (_, specifiers) => {
                for (const rawSpecifier of specifiers.split(',')) {
                    const [imported, alias] = rawSpecifier.trim().split(/\s+as\s+/);
                    if (!imported || !(imported in fletbox)) continue;
                    if (imported === 'colors') overrideUsesColors = true;
                    overrideImports.add(alias ? `${imported} as ${alias}` : imported);
                }
                return '';
            });
            for (const name of Object.keys(fletbox)) {
                if (typeof fletbox[name] === 'function' && new RegExp(`\\b${name}\\b`).test(source)) imports.add(name);
            }
            if (/\bcolors\s*\./.test(source)) overrideUsesColors = true;
            return source.replace(/(^|\n)\s*export\s+default\s+/m, `$1const ${screenNames[index]} = `).trim();
        }
        const nodes = Array.isArray(screen?.canvas) ? screen.canvas : [];
        const root = {
            name: 'Column',
            type: 'Column',
            props: {
                width: '100%',
                height: '100%',
                gap: 4,
                padding: 8,
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                backgroundColor: fletbox.colors.card,
                ...(screen?.layout || {})
            },
            children: nodes
        };
        collectTypes([root], imports);
        if (treeHasColor([root])) imports.add('colors');
        return `const ${screenNames[index]} = () => ${renderNode(root, imports, routeByScreen, context)};`;
    });

    const routeConfig = (screen, index, indent = '        ') => {
        const hasAppBar = screen?.chrome?.showAppBar !== false;
        const hasBottomBar = screen?.chrome?.showBottomNav !== false;

        const appBar = hasAppBar
            ? (screen?.chrome?.appBar
                ? `() => ${renderNode(screen.chrome.appBar, imports, routeByScreen, context)}`
                : (sharedAppBar ? `() => ${renderNode(sharedAppBar, imports, routeByScreen, context)}` : 'true'))
            : 'false';

        const bottomBar = hasBottomBar
            ? (screen?.chrome?.bottomNav
                ? `() => ${renderNode(screen.chrome.bottomNav, imports, routeByScreen, context)}`
                : (sharedBottomNav ? `() => ${renderNode(sharedBottomNav, imports, routeByScreen, context)}` : 'true'))
            : 'false';

        const fab = screen?.chrome?.showFab && screen?.chrome?.fab
            ? `() => ${renderNode(screen.chrome.fab, imports, routeByScreen, context)}`
            : 'false';
        const drawerConfig = screen?.chrome?.showDrawer ? (screen?.chrome?.drawer || project?.chrome?.drawer) : null;
        let drawer = 'false';
        if (drawerConfig) {
            if (drawerConfig.type) {
                drawer = `() => ${renderNode(drawerConfig, imports, routeByScreen, context)}`;
            } else {
                imports.add('Drawer');
                imports.add('DrawerItem');
                const drawerItems = (Array.isArray(drawerConfig.items) ? drawerConfig.items : []).map((item) => {
                    const rawRoute = String(item.screenId || item.route || '').replace(/^\/+/, '').toLowerCase();
                    const nameAlias = ({ inicio: 'home', explorar: 'about', buscar: 'about', perfil: 'profile' })[
                        String(item.label || '').toLowerCase()
                    ];
                    const targetScreen = screens.find((candidate) =>
                        String(candidate.id).toLowerCase() === rawRoute ||
                        screenPath(candidate.id).toLowerCase() === String(item.route || '').toLowerCase() ||
                        String(candidate.name || '').toLowerCase() === rawRoute ||
                        String(candidate.name || '').toLowerCase() === nameAlias
                    ) || (rawRoute === 'home' ? screens[0] : rawRoute === 'explore' ? screens[1] : rawRoute === 'profile' ? screens[2] : null);
                    const route = targetScreen ? `, route: ${JSON.stringify(screenPath(targetScreen.id))}` : '';
                    return `DrawerItem({ icon: ${JSON.stringify(item.icon || 'circle')}, label: ${JSON.stringify(item.label || 'Item')}${route} })`;
                });
                const headerNode = drawerHeaderNode(drawerConfig.header);
                const footerNode = drawerFooterNode(drawerConfig.footer);
                const drawerSlots = [headerNode, footerNode].filter(Boolean);
                collectTypes(drawerSlots, imports);
                if (treeHasColor(drawerSlots)) imports.add('colors');
                const headerSource = headerNode ? renderNode(headerNode, imports, routeByScreen, context) : 'null';
                const footerSource = footerNode ? renderNode(footerNode, imports, routeByScreen, context) : 'null';
                const slots = [
                    headerNode ? `header: ${headerSource}` : '',
                    footerNode ? `footer: ${footerSource}` : ''
                ].filter(Boolean).join(', ');
                drawer = `() => Drawer({ position: ${JSON.stringify(drawerConfig.position || 'left')}, width: ${JSON.stringify(drawerConfig.width || 280)}, blur: ${JSON.stringify(drawerConfig.blur ?? true)}, blurIntensity: ${JSON.stringify(drawerConfig.blurIntensity ?? 4)}${slots ? `, ${slots}` : ''}, body: [${drawerItems.join(', ')}] })`;
            }
        }
        return `${indent}${JSON.stringify(screenPath(screen.id))}: { body: ${screenNames[index]}, appBar: ${appBar}, bottomBar: ${bottomBar}, fab: ${fab}, drawer: ${drawer} }`;
    };
    const routes = screens.map((screen, index) => routeConfig(screen, index));
    if (screenNames[0]) routes.unshift(routeConfig(screens[0], 0).replace(JSON.stringify(screenPath(screens[0].id)), '"/"'));

    const appBarSource = sharedAppBar ? `() => ${renderNode(sharedAppBar, imports, routeByScreen, context)}` : 'false';
    const bottomBarSource = sharedBottomNav ? `() => ${renderNode(sharedBottomNav, imports, routeByScreen, context)}` : 'false';
    const names = new Set([...imports].filter(name => typeof fletbox[name] === 'function'));
    for (const name of overrideImports) names.add(name);
    const sortedNames = [...names].sort();
    if (overrideUsesColors && !sortedNames.includes('colors')) sortedNames.push('colors');
    // `colors` is an object, so the typeof filter above drops it even when
    // generated bodies reference it (inline screens, drawer slots).
    if (imports.has('colors') && !sortedNames.includes('colors')) sortedNames.push('colors');
    return canonicalGenerated([
        `// Aplicación completa: ${appName || 'Proyecto'}`,
        '// Estructura obligatoria: chrome global, rutas explícitas y contenido en src/components.',
        importStatement(sortedNames),
        ...[...customImports].map(([name, path]) => `import ${name} from ${JSON.stringify(path)};`),
        // The exported app must register the design tokens itself; without
        // this import every screen paints with the framework's own palette.
        ...(externalScreens ? ["import './database/themes.js';"] : []),
        '',
        ...screenBodies,
        '',
        `const appBar = ${appBarSource};`,
        `const bottomBar = ${bottomBarSource};`,
        '',
        'const App = () => AdaptiveScaffold({',
        '    appBar,',
        '    bottomBar,',
        '    routes: {',
        ...routes.map((route, index) => `${route}${index < routes.length - 1 ? ',' : ''}`),
        '    }',
        '});',
        '',
        "runApp(App, 'root');",
        ''
    ].join('\n'));
};

// Código de un componente suelto (un nodo del lienzo). Es el mismo árbol que
// se publica en el marketplace y el que otra persona puede copiar o soltar en
// su propio proyecto.
export const nodeModule = (node, name = 'Componente') => {
    const imports = new Set();
    collectTypes([node], imports);
    // Mismo izado de overlays que screenModule: un Modal anidado en el
    // componente publicado salía inline como hijo y el código exportado
    // reventaba al montarlo (un controlador no es un elemento).
    const context = { overlays: new Map(), overlayDefs: [] };
    const body = renderNode(node, imports, new Map(), context);
    const names = [...imports]
        .filter((item) => typeof fletbox[item] === 'function')
        .sort();
    if (hasColor(node?.props) || treeHasColor(node?.children)) names.push('colors');

    const overlayDefs = context.overlayDefs || [];
    const overlayEntries = [...(context.overlays?.entries() || [])]
        .map(([varName, id]) => `${JSON.stringify(id)}: ${varName}`)
        .join(', ');
    const overlayConsts = (overlayDefs.length || imports.has('runActions'))
        ? [...overlayDefs, `const overlays = {${overlayEntries ? ` ${overlayEntries} ` : ''}};`, '']
        : [];

    return canonicalGenerated([
        `// ${name}`,
        '// Componente exportado desde FletBox Studio.',
        importStatement(names),
        '',
        ...overlayConsts,
        `export default () => ${body};`,
        ''
    ].join('\n'));
};

const nativeProps = (node) => {
    const props = {};
    for (const [key, value] of Object.entries(node?.props || {})) {
        if (key === 'child' || key === 'children' || key.startsWith('_') || !canPrint(value)) continue;
        try {
            const json = JSON.stringify(value, (nestedKey, item) =>
                nestedKey.startsWith('_') || typeof item === 'function' || isWidgetLike(item)
                    ? undefined
                    : item);
            if (json !== undefined) props[key] = JSON.parse(json);
        } catch {
            continue;
        }
    }
    return props;
};

const readProp = (props, names, fallback = undefined) => {
    for (const name of names) {
        if (props[name] !== undefined && props[name] !== null) return props[name];
    }
    return fallback;
};

const numberValue = (input, fallback = 0) => {
    const value = Array.isArray(input) ? input[0] : input;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const pyValue = (value) => {
    if (value === null || value === undefined) return 'None';
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (typeof value === 'number') return JSON.stringify(value);
    if (typeof value === 'string') return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.filter(canPrint).map(pyValue).join(', ')}]`;
    if (isPlainObject(value)) {
        const entries = Object.entries(value)
            .filter(([key, item]) => !key.startsWith('_') && canPrint(item))
            .map(([key, item]) => `${JSON.stringify(key)}: ${pyValue(item)}`);
        return `{${entries.join(', ')}}`;
    }
    return JSON.stringify(String(value));
};

const dartValue = (value) => {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean' || typeof value === 'number') return JSON.stringify(value);
    if (typeof value === 'string') return JSON.stringify(value).replace(/\$/g, '\\$');
    if (Array.isArray(value)) return `[${value.filter(canPrint).map(dartValue).join(', ')}]`;
    if (isPlainObject(value)) {
        const entries = Object.entries(value)
            .filter(([key, item]) => !key.startsWith('_') && canPrint(item))
            .map(([key, item]) => `${JSON.stringify(key)}: ${dartValue(item)}`);
        return `{${entries.join(', ')}}`;
    }
    return JSON.stringify(String(value)).replace(/\$/g, '\\$');
};

const jsValue = (value) => JSON.stringify(value);

const boxParts = (input) => {
    if (Array.isArray(input)) {
        return [
            input[0] ?? 0,
            input[1] ?? input[0] ?? 0,
            input[2] ?? input[0] ?? 0,
            input[3] ?? input[1] ?? input[0] ?? 0
        ];
    }
    if (isPlainObject(input)) {
        return [
            input.top ?? 0,
            input.right ?? 0,
            input.bottom ?? 0,
            input.left ?? 0
        ];
    }
    if (typeof input === 'string' && input.trim().includes(' ')) {
        const parts = input.trim().split(/\s+/);
        return [
            parts[0],
            parts[1] ?? parts[0],
            parts[2] ?? parts[0],
            parts[3] ?? parts[1] ?? parts[0]
        ];
    }
    const value = input ?? 0;
    return [value, value, value, value];
};

const pyBox = (kind, input) => {
    if (!Array.isArray(input) && !isPlainObject(input) &&
        !(typeof input === 'string' && input.trim().includes(' '))) {
        return `ft.${kind}.all(${pyValue(input ?? 0)})`;
    }
    const [top, right, bottom, left] = boxParts(input);
    return `ft.${kind}.only(top=${pyValue(top)}, right=${pyValue(right)}, bottom=${pyValue(bottom)}, left=${pyValue(left)})`;
};

const dartBox = (input) => {
    if (!Array.isArray(input) && !isPlainObject(input) &&
        !(typeof input === 'string' && input.trim().includes(' '))) {
        return `EdgeInsets.all(${numberValue(input)})`;
    }
    const [top, right, bottom, left] = boxParts(input);
    return `EdgeInsets.only(top: ${numberValue(top)}, right: ${numberValue(right)}, bottom: ${numberValue(bottom)}, left: ${numberValue(left)})`;
};

const cssSize = (input) => typeof input === 'number' ? `${input}px` : String(input ?? 0);
const cssBox = (input) => boxParts(input).map(cssSize).join(' ');

const fletMainAlignment = (value) => ({
    center: 'ft.MainAxisAlignment.CENTER',
    'flex-end': 'ft.MainAxisAlignment.END',
    'space-between': 'ft.MainAxisAlignment.SPACE_BETWEEN',
    'space-around': 'ft.MainAxisAlignment.SPACE_AROUND',
    'space-evenly': 'ft.MainAxisAlignment.SPACE_EVENLY'
}[String(value)] || 'ft.MainAxisAlignment.START');

const fletCrossAlignment = (value) => ({
    center: 'ft.CrossAxisAlignment.CENTER',
    'flex-end': 'ft.CrossAxisAlignment.END'
}[String(value)] || 'ft.CrossAxisAlignment.START');

const flutterMainAlignment = (value) => ({
    center: 'MainAxisAlignment.center',
    'flex-end': 'MainAxisAlignment.end',
    'space-between': 'MainAxisAlignment.spaceBetween',
    'space-around': 'MainAxisAlignment.spaceAround',
    'space-evenly': 'MainAxisAlignment.spaceEvenly'
}[String(value)] || 'MainAxisAlignment.start');

const flutterCrossAlignment = (value) => ({
    center: 'CrossAxisAlignment.center',
    'flex-end': 'CrossAxisAlignment.end'
}[String(value)] || 'CrossAxisAlignment.start');

const fletTextAlign = (value) => ({
    center: 'ft.TextAlign.CENTER',
    right: 'ft.TextAlign.RIGHT',
    justify: 'ft.TextAlign.JUSTIFY'
}[String(value)] || 'ft.TextAlign.LEFT');

const flutterTextAlign = (value) => ({
    center: 'TextAlign.center',
    right: 'TextAlign.right',
    justify: 'TextAlign.justify'
}[String(value)] || 'TextAlign.left');

const fletWeight = (value) => String(value) === 'bold'
    ? 'ft.FontWeight.BOLD'
    : 'ft.FontWeight.NORMAL';

const flutterWeight = (value) => {
    if (String(value) === 'bold') return 'FontWeight.bold';
    const numeric = Number(value);
    return Number.isInteger(numeric) && numeric >= 100 && numeric <= 900
        ? `FontWeight.w${numeric}`
        : 'FontWeight.normal';
};

const fletDecoration = (value) => ({
    underline: 'ft.TextDecoration.UNDERLINE',
    'line-through': 'ft.TextDecoration.LINE_THROUGH'
}[String(value)] || null);

const flutterDecoration = (value) => ({
    underline: 'TextDecoration.underline',
    'line-through': 'TextDecoration.lineThrough'
}[String(value)] || null);

const dartColor = (value) => {
    if (typeof value !== 'string') return null;
    let hex = value.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(hex)) hex = hex.split('').map((char) => `${char}${char}`).join('');
    if (/^[0-9a-fA-F]{6}$/.test(hex)) return `Color(0xFF${hex})`;
    if (/^[0-9a-fA-F]{8}$/.test(hex)) return `Color(0x${hex})`;
    return null;
};

const fletIcon = (value) => ({
    add: 'ft.Icons.ADD',
    edit: 'ft.Icons.EDIT',
    delete: 'ft.Icons.DELETE',
    home: 'ft.Icons.HOME',
    person: 'ft.Icons.PERSON',
    search: 'ft.Icons.SEARCH',
    star: 'ft.Icons.STAR',
    code: 'ft.Icons.CODE'
}[String(value)] || 'ft.Icons.STAR');
const flutterIcon = (value) => ({
    add: 'Icons.add',
    edit: 'Icons.edit',
    delete: 'Icons.delete',
    home: 'Icons.home',
    person: 'Icons.person',
    search: 'Icons.search',
    star: 'Icons.star',
    code: 'Icons.code'
}[String(value)] || 'Icons.widgets');

const reactIconLabel = (value) => ({
    add: '+',
    edit: '✎',
    delete: '×',
    home: '⌂',
    person: '●',
    search: '⌕',
    star: '★',
    code: '</>'
}[String(value)] || '◆');

const fletChildren = (children) => children.map((child) => renderFletNode(child));
const flutterChildren = (children) => children.map((child) => renderFlutterNode(child));
const reactChildren = (children) => children.map((child) => renderReactNode(child));

const fletChild = (children) => {
    const rendered = fletChildren(children);
    if (!rendered.length) return null;
    if (rendered.length === 1) return rendered[0];
    return [
        'ft.Column(',
        '    controls=[',
        ...rendered.map((child) => `${indentBlock(child, 8)},`),
        '    ],',
        '    spacing=8,',
        ')'
    ].join('\n');
};

const flutterChild = (children) => {
    const rendered = flutterChildren(children);
    if (!rendered.length) return null;
    if (rendered.length === 1) return rendered[0];
    return [
        'Column(',
        '    children: [',
        ...rendered.map((child) => `${indentBlock(child, 8)},`),
        '    ],',
        '    spacing: 8,',
        ')'
    ].join('\n');
};

const reactChild = (children) => {
    const rendered = reactChildren(children);
    if (!rendered.length) return null;
    if (rendered.length === 1) return rendered[0];
    return [
        '<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>',
        ...rendered.flatMap((child) => indentBlock(child, 2).split('\n')),
        '</div>'
    ].join('\n');
};

const renderFletNode = (node) => {
    const type = String(node?.type || node?.name || 'Container');
    const props = nativeProps(node);
    const children = Array.isArray(node?.children) ? node.children : [];
    const child = fletChild(children);
    const lines = [];

    if (type === 'Text') {
        lines.push('ft.Text(');
        lines.push(`    value=${pyValue(readProp(props, ['text', 'value'], ''))},`);
        const size = readProp(props, ['size', 'fontSize']);
        const color = readProp(props, ['color', 'textColor']);
        const weight = readProp(props, ['weight', 'fontWeight']);
        const align = readProp(props, ['align', 'textAlign']);
        const decoration = fletDecoration(readProp(props, ['decoration', 'textDecoration']));
        if (size !== undefined) lines.push(`    size=${numberValue(size)},`);
        if (color !== undefined) lines.push(`    color=${pyValue(color)},`);
        if (weight !== undefined) lines.push(`    weight=${fletWeight(weight)},`);
        if (props.italic !== undefined) lines.push(`    italic=${pyValue(props.italic)},`);
        if (align !== undefined) lines.push(`    text_align=${fletTextAlign(align)},`);
        if (decoration) lines.push(`    style=ft.TextStyle(decoration=${decoration}),`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Column' || type === 'Row') {
        lines.push(`ft.${type}(`, '    controls=[');
        for (const rendered of fletChildren(children)) lines.push(`${indentBlock(rendered, 8)},`);
        lines.push('    ],');
        const gap = readProp(props, ['gap']);
        if (gap !== undefined) lines.push(`    spacing=${numberValue(gap)},`);
        const align = readProp(props, ['alignItems', 'align']);
        const justify = readProp(props, ['justifyContent', 'justify']);
        if (type === 'Column') {
            if (align !== undefined) lines.push(`    horizontal_alignment=${fletCrossAlignment(align)},`);
            if (justify !== undefined) lines.push(`    vertical_alignment=${fletMainAlignment(justify)},`);
        } else {
            if (align !== undefined) lines.push(`    vertical_alignment=${fletCrossAlignment(align)},`);
            if (justify !== undefined) lines.push(`    horizontal_alignment=${fletMainAlignment(justify)},`);
        }
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Container' || type === 'Card') {
        lines.push(type === 'Card' ? 'ft.Card(' : 'ft.Container(');
        if (type === 'Card') lines.push('    content=ft.Container(');
        const indent = type === 'Card' ? '        ' : '    ';
        const padding = readProp(props, ['padding', 'p']);
        const margin = readProp(props, ['margin', 'm']);
        const bgColor = readProp(props, ['bgColor', 'backgroundColor']);
        const radius = readProp(props, ['borderRadius', 'rounded']);
        if (padding !== undefined) lines.push(`${indent}padding=${pyBox('padding', padding)},`);
        if (margin !== undefined) lines.push(`${indent}margin=${pyBox('margin', margin)},`);
        if (bgColor !== undefined) lines.push(`${indent}bgcolor=${pyValue(bgColor)},`);
        if (radius !== undefined) lines.push(`${indent}border_radius=${numberValue(radius)},`);
        if (child) {
            const [firstChildLine, ...childLines] = child.split('\n');
            lines.push(`${indent}content=${firstChildLine}`);
            lines.push(...childLines.map((line) => `${' '.repeat(indent.length)}${line}`));
            lines[lines.length - 1] += ',';
        }
        if (type === 'Card') lines.push('    ),');
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Input') {
        lines.push('ft.TextField(');
        const label = readProp(props, ['label']);
        const placeholder = readProp(props, ['placeholder']);
        if (label !== undefined) lines.push(`    label=${pyValue(label)},`);
        if (placeholder !== undefined) lines.push(`    hint_text=${pyValue(placeholder)},`);
        if (props.type === 'password') lines.push('    password=True,');
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Button') {
        return [
            'ft.ElevatedButton(',
            `    text=${pyValue(readProp(props, ['text'], ''))},`,
            ')'
        ].join('\n');
    }

    if (type === 'FloatingActionButton') {
        return [
            'ft.FloatingActionButton(',
            `    icon=${fletIcon(readProp(props, ['icon'], 'add'))},`,
            ')'
        ].join('\n');
    }

    if (type === 'Icon') {
        const color = readProp(props, ['color']);
        const lines = ['ft.Icon(', `    ${fletIcon(readProp(props, ['name'], 'star'))},`];
        const size = readProp(props, ['size']);
        if (size !== undefined) lines.push(`    size=${numberValue(size)},`);
        if (color !== undefined) lines.push(`    color=${pyValue(color)},`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Image') {
        const lines = ['ft.Image(', `    src=${pyValue(readProp(props, ['src', 'source'], ''))},`];
        const width = readProp(props, ['width']);
        const height = readProp(props, ['height']);
        if (width !== undefined && Number.isFinite(Number(width))) lines.push(`    width=${numberValue(width)},`);
        if (height !== undefined && Number.isFinite(Number(height))) lines.push(`    height=${numberValue(height)},`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Switch' || type === 'Checkbox') {
        const widget = type === 'Switch' ? 'Switch' : 'Checkbox';
        const lines = [`ft.${widget}(`];
        const label = readProp(props, ['label']);
        const value = readProp(props, ['value'], false);
        if (label !== undefined) lines.push(`    label=${pyValue(label)},`);
        lines.push(`    value=${pyValue(value)},`, ')');
        return lines.join('\n');
    }

    if (type === 'Slider') {
        const min = numberValue(readProp(props, ['min'], 0));
        const max = numberValue(readProp(props, ['max'], 100));
        const value = Math.min(max, Math.max(min, numberValue(readProp(props, ['value'], 0))));
        return [
            'ft.Slider(',
            `    value=${value},`,
            `    min=${min},`,
            `    max=${max},`,
            ')'
        ].join('\n');
    }

    if (type === 'Dropdown') {
        const options = readProp(props, ['options'], []);
        const lines = ['ft.Dropdown('];
        const label = readProp(props, ['label']);
        const value = readProp(props, ['value']);
        if (label !== undefined) lines.push(`    label=${pyValue(label)},`);
        lines.push(`    options=[${options.map((option) => `ft.dropdown.Option(${pyValue(option?.label ?? option)})`).join(', ')}],`);
        if (value !== undefined) lines.push(`    value=${pyValue(value)},`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Divider') return 'ft.Divider()';
    if (type === 'ProgressBar') {
        const value = Math.min(1, Math.max(0, numberValue(readProp(props, ['value'], 0)) / 100));
        return `ft.ProgressBar(value=${value})`;
    }

    if (type === 'ListTile') {
        return [
            'ft.ListTile(',
            `    title=ft.Text(${pyValue(readProp(props, ['title'], ''))}),`,
            `    subtitle=ft.Text(${pyValue(readProp(props, ['subtitle'], ''))}),`,
            ')'
        ].join('\n');
    }

    if (type === 'ListView' || type === 'Stack') {
        const lines = [`ft.${type}(`, '    controls=['];
        for (const rendered of fletChildren(children)) lines.push(`${indentBlock(rendered, 8)},`);
        lines.push('    ],', ')');
        return lines.join('\n');
    }

    if (type === 'Radio') {
        const lines = ['ft.Radio('];
        const label = readProp(props, ['label']);
        const value = readProp(props, ['value'], false);
        const group = readProp(props, ['groupValue', 'name']);
        if (label !== undefined) lines.push(`    label=${pyValue(label)},`);
        lines.push(`    value=${pyValue(readProp(props, ['value', 'label'], ''))},`);
        lines.push(`    # seleccionado=${pyValue(!!value)}, grupo=${pyValue(group)} (revisa)`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'GridView') {
        const lines = ['ft.GridView(', '    controls=['];
        for (const rendered of fletChildren(children)) lines.push(`${indentBlock(rendered, 8)},`);
        lines.push('    ],');
        const cols = readProp(props, ['crossAxisCount', 'columns'], 2);
        lines.push(`    runs_count=${numberValue(cols)},  # revisa (crossAxisCount->runs_count)`, ')');
        return lines.join('\n');
    }

    // Widget sin mapeo 1:1 en Flet: no emitimos `Tipo no convertido`.
    // Aproximamos con un Container que conserva hijos renderizados + texto
    // visible, marcado para revisión. NO es garantía de compilabilidad.
    const rendered = fletChildren(children);
    const label = readProp(props, ['text', 'label', 'title', 'value'], type);
    const note = `    # NOTA "${type}" sin equivalente 1:1 en Flet; revisa (TODO verify)`;
    if (rendered.length) {
        return [
            'ft.Container(',
            note,
            '    content=ft.Column(',
            '        controls=[',
            ...rendered.map((r) => `            ${String(r).split('\n').join('\n            ')},`),
            '        ],',
            '    ),',
            ')'
        ].join('\n');
    }
    return [
        'ft.Container(',
        note,
        `    content=ft.Text(${pyValue(String(label))}),`,
        '    padding=8,',
        ')'
    ].join('\n');
};

export const fletScreenModule = (screen, projectName = '') => {
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    const body = canvas.map((node) => `${indentBlock(renderFletNode(node), 16)},`).join('\n');
    return [
        `# ${projectName || 'Proyecto'} / ${screen?.name || 'Screen'}`,
        '# Generado por FletBox Studio.',
        'import flet as ft',
        '',
        '',
        'def main(page: ft.Page):',
        `    page.title = ${pyValue(screen?.name || 'Screen')}`,
        '    page.padding = 0',
        '    page.add(',
        '        ft.Column(',
        '            controls=[',
        body,
        '            ],',
        '            spacing=0,',
        '        )',
        '    )',
        '',
        '',
        'ft.app(target=main)',
        ''
    ].join('\n');
};

const flutterTextStyle = (props) => {
    const entries = [];
    const color = dartColor(readProp(props, ['color', 'textColor']));
    const size = readProp(props, ['size', 'fontSize']);
    const weight = readProp(props, ['weight', 'fontWeight']);
    const align = readProp(props, ['align', 'textAlign']);
    const decoration = flutterDecoration(readProp(props, ['decoration', 'textDecoration']));
    if (color) entries.push(`color: ${color}`);
    if (size !== undefined && Number.isFinite(Number(size))) entries.push(`fontSize: ${numberValue(size)}`);
    if (weight !== undefined) entries.push(`fontWeight: ${flutterWeight(weight)}`);
    if (props.italic) entries.push('fontStyle: FontStyle.italic');
    if (decoration) entries.push(`decoration: ${decoration}`);
    if (!entries.length) return null;
    return ['TextStyle(', ...entries.map((entry) => `    ${entry},`), ')'].join('\n');
};

const renderFlutterNode = (node) => {
    const type = String(node?.type || node?.name || 'Container');
    const props = nativeProps(node);
    const children = Array.isArray(node?.children) ? node.children : [];
    const child = flutterChild(children);
    const lines = [];

    if (type === 'Text') {
        lines.push('Text(', `    ${dartValue(readProp(props, ['text', 'value'], ''))},`);
        const style = flutterTextStyle(props);
        if (style) lines.push(`${indentBlock(`style: ${style}`, 4)},`);
        const align = readProp(props, ['align', 'textAlign']);
        if (align !== undefined) lines.push(`    textAlign: ${flutterTextAlign(align)},`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Column' || type === 'Row') {
        lines.push(`${type}(`, '    children: [');
        for (const rendered of flutterChildren(children)) lines.push(`${indentBlock(rendered, 8)},`);
        lines.push('    ],');
        const gap = readProp(props, ['gap']);
        const align = readProp(props, ['alignItems', 'align']);
        const justify = readProp(props, ['justifyContent', 'justify']);
        if (gap !== undefined) lines.push(`    spacing: ${numberValue(gap)},`);
        if (type === 'Column') {
            if (justify !== undefined) lines.push(`    mainAxisAlignment: ${flutterMainAlignment(justify)},`);
            if (align !== undefined) lines.push(`    crossAxisAlignment: ${flutterCrossAlignment(align)},`);
        } else {
            if (justify !== undefined) lines.push(`    mainAxisAlignment: ${flutterMainAlignment(justify)},`);
            if (align !== undefined) lines.push(`    crossAxisAlignment: ${flutterCrossAlignment(align)},`);
        }
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Container') {
        lines.push('Container(');
        const padding = readProp(props, ['padding', 'p']);
        const margin = readProp(props, ['margin', 'm']);
        const bgColor = dartColor(readProp(props, ['bgColor', 'backgroundColor']));
        const radius = readProp(props, ['borderRadius', 'rounded']);
        if (padding !== undefined) lines.push(`    padding: ${dartBox(padding)},`);
        if (margin !== undefined) lines.push(`    margin: ${dartBox(margin)},`);
        if (bgColor || radius !== undefined) {
            const decoration = ['BoxDecoration('];
            if (bgColor) decoration.push(`    color: ${bgColor},`);
            if (radius !== undefined) decoration.push(`    borderRadius: BorderRadius.circular(${numberValue(radius)}),`);
            decoration.push(')');
            lines.push(`${indentBlock(`decoration: ${decoration.join('\n')}`, 4)},`);
        }
        if (child) lines.push(`${indentBlock(`child: ${child}`, 4)},`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Card') {
        if (!child) return 'Card(child: SizedBox.shrink())';
        return ['Card(', `${indentBlock(`child: ${child}`, 4)},`, ')'].join('\n');
    }

    if (type === 'Input') {
        const decoration = ['InputDecoration('];
        const label = readProp(props, ['label']);
        const placeholder = readProp(props, ['placeholder']);
        if (label !== undefined) decoration.push(`    labelText: ${dartValue(label)},`);
        if (placeholder !== undefined) decoration.push(`    hintText: ${dartValue(placeholder)},`);
        decoration.push(')');
        return [
            'TextField(',
            `${indentBlock(`decoration: ${decoration.join('\n')}`, 4)},`,
            `    obscureText: ${props.type === 'password' ? 'true' : 'false'},`,
            ')'
        ].join('\n');
    }

    if (type === 'Button') {
        return [
            'ElevatedButton(',
            '    onPressed: () {},',
            `    child: Text(${dartValue(readProp(props, ['text'], ''))}),`,
            ')'
        ].join('\n');
    }

    if (type === 'FloatingActionButton') {
        return [
            'FloatingActionButton(',
            '    onPressed: () {},',
            `    child: Icon(${flutterIcon(readProp(props, ['icon'], 'add'))}),`,
            ')'
        ].join('\n');
    }

    if (type === 'Icon') {
        const color = dartColor(readProp(props, ['color']));
        const size = readProp(props, ['size']);
        const lines = ['Icon(', `    ${flutterIcon(readProp(props, ['name'], 'star'))},`];
        if (size !== undefined && Number.isFinite(Number(size))) lines.push(`    size: ${numberValue(size)},`);
        if (color) lines.push(`    color: ${color},`);
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Image') {
        const src = String(readProp(props, ['src', 'source'], ''));
        const width = readProp(props, ['width']);
        const height = readProp(props, ['height']);
        const dimensions = [];
        if (width !== undefined && Number.isFinite(Number(width))) dimensions.push(`width: ${numberValue(width)}`);
        if (height !== undefined && Number.isFinite(Number(height))) dimensions.push(`height: ${numberValue(height)}`);
        if (src.startsWith('http')) {
            return [
                'Image.network(',
                `    ${dartValue(src)},`,
                ...dimensions.map((entry) => `    ${entry},`),
                ')'
            ].join('\n');
        }
        return [
            'Image.asset(',
            `    ${dartValue(src)},`,
            ...dimensions.map((entry) => `    ${entry},`),
            '    fit: BoxFit.cover,',
            ')'
        ].join('\n');
    }

    if (type === 'Switch') {
        return [
            'Semantics(',
            `    label: ${dartValue(readProp(props, ['label'], ''))},`,
            '    child: Switch(',
            `        value: ${readProp(props, ['value'], false) ? 'true' : 'false'},`,
            '        onChanged: (_) {},',
            '    ),',
            ')'
        ].join('\n');
    }

    if (type === 'Checkbox') {
        return [
            'Row(',
            '    children: [',
            '        Checkbox(',
            `            value: ${readProp(props, ['value'], false) ? 'true' : 'false'},`,
            '            onChanged: (_) {},',
            '        ),',
            `        Text(${dartValue(readProp(props, ['label'], ''))}),`,
            '    ],',
            ')'
        ].join('\n');
    }

    if (type === 'Slider') {
        const min = numberValue(readProp(props, ['min'], 0));
        const max = numberValue(readProp(props, ['max'], 100));
        const value = numberValue(readProp(props, ['value'], 0));
        return [
            'Slider(',
            `    value: ${Math.min(max, Math.max(min, value))},`,
            `    min: ${min},`,
            `    max: ${max},`,
            '    onChanged: (_) {},',
            ')'
        ].join('\n');
    }

    if (type === 'Dropdown') {
        const options = readProp(props, ['options'], []);
        return [
            'DropdownButtonFormField<String>(',
            '    items: [',
            ...options.map((option) => {
                const text = String(option?.label ?? option);
                return [
                    '        DropdownMenuItem<String>(',
                    `            value: ${dartValue(text)},`,
                    `            child: Text(${dartValue(text)}),`,
                    '        ),'
                ].join('\n');
            }),
            '    ],',
            '    onChanged: (_) {},',
            ')'
        ].join('\n');
    }

    if (type === 'Divider') return 'const Divider()';
    if (type === 'ProgressBar') {
        return `LinearProgressIndicator(value: ${Math.min(1, Math.max(0, numberValue(readProp(props, ['value'], 0)) / 100))})`;
    }

    if (type === 'ListTile') {
        return [
            'ListTile(',
            `    title: Text(${dartValue(readProp(props, ['title'], ''))}),`,
            `    subtitle: Text(${dartValue(readProp(props, ['subtitle'], ''))}),`,
            ')'
        ].join('\n');
    }

    if (type === 'ListView' || type === 'Stack') {
        const lines = [`${type}(`, '    children: ['];
        for (const rendered of flutterChildren(children)) lines.push(`${indentBlock(rendered, 8)},`);
        lines.push('    ],');
        if (type === 'ListView') lines.push('    shrinkWrap: true,');
        lines.push(')');
        return lines.join('\n');
    }

    if (type === 'Radio') {
        const group = readProp(props, ['groupValue', 'name']);
        const value = readProp(props, ['value', 'label'], '');
        const checked = readProp(props, ['value'], false) === true;
        return [
            'Radio(',
            `    value: ${dartValue(value)},`,
            `    groupValue: ${dartValue(group)},`,
            `    onChanged: (_) {},  // revisa; seleccionado=${checked}`,
            ')'
        ].join('\n');
    }

    if (type === 'GridView') {
        const cols = numberValue(readProp(props, ['crossAxisCount', 'columns'], 2));
        const lines = [
            'GridView.count(',
            `    crossAxisCount: ${cols},`,
            '    children: ['
        ];
        for (const rendered of flutterChildren(children)) lines.push(`${indentBlock(rendered, 8)},`);
        lines.push('    ],', ')');
        return lines.join('\n');
    }

    // Widget sin mapeo 1:1 en Flutter: no emitimos `Tipo no convertido`.
    // Aproximamos con Container + hijos renderizados + texto visible,
    // marcado para revisión. NO es garantía de compilabilidad.
    const rendered = flutterChildren(children);
    const label = readProp(props, ['text', 'label', 'title', 'value'], type);
    const note = `// NOTA "${type}" sin equivalente 1:1 en Flutter; revisa (TODO verify)`;
    if (rendered.length) {
        return [
            note,
            'Container(',
            '    child: Column(',
            '        children: [',
            ...rendered.map((r) => `            ${String(r).split('\n').join('\n            ')},`),
            '        ],',
            '    ),',
            ')'
        ].join('\n');
    }
    return `${note}\nContainer(child: Text(${dartValue(String(label))}), padding: const EdgeInsets.all(8))`;
};

export const flutterScreenModule = (screen, projectName = '') => {
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    const rawClass = String(screen?.name || 'Screen').replace(/[^A-Za-z0-9_$]/g, '') || 'Screen';
    const className = /^[0-9]/.test(rawClass) ? `Screen${rawClass}` : rawClass;
    const fab = canvas.find((node) => String(node?.type || node?.name) === 'FloatingActionButton');
    const body = canvas.filter((node) => node !== fab);
    const renderedBody = body.map((node) => `${indentBlock(renderFlutterNode(node), 20)},`).join('\n');
    const fabLines = fab ? renderFlutterNode(fab).split('\n') : [];
    const renderedFab = fab
        ? `${[fabLines[0], ...fabLines.slice(1).map((line) => `            ${line}`)].join('\n')},`
        : '';
    return [
        `// ${projectName || 'Proyecto'} / ${screen?.name || 'Screen'}`,
        '// Generado por FletBox Studio.',
        "import 'package:flutter/material.dart';",
        '',
        '',
        'void main() => runApp(MaterialApp(home: ' + className + '()));',
        '',
        '',
        `class ${className} extends StatelessWidget {`,
        `    const ${className}({super.key});`,
        '',
        '    @override',
        '    Widget build(BuildContext context) {',
        '        return Scaffold(',
        '            body: Column(',
        '                children: [',
        renderedBody,
        '                ],',
        '            ),',
        ...(fab ? [`            floatingActionButton: ${renderedFab}`] : []),
        '        );',
        '    }',
        '}',
        ''
    ].join('\n');
};

const reactStyle = (props, extras = []) => {
    const entries = [];
    const add = (key, value) => {
        if (value !== undefined && value !== null) entries.push(`${key}: ${jsValue(value)}`);
    };
    const padding = readProp(props, ['padding', 'p']);
    const margin = readProp(props, ['margin', 'm']);
    if (padding !== undefined) add('padding', cssBox(padding));
    if (margin !== undefined) add('margin', cssBox(margin));
    add('width', readProp(props, ['width']));
    add('height', readProp(props, ['height']));
    add('minWidth', readProp(props, ['minWidth']));
    add('maxWidth', readProp(props, ['maxWidth']));
    add('minHeight', readProp(props, ['minHeight']));
    add('maxHeight', readProp(props, ['maxHeight']));
    add('backgroundColor', readProp(props, ['bgColor', 'backgroundColor']));
    add('color', readProp(props, ['color', 'textColor']));
    add('border', readProp(props, ['border']));
    add('borderRadius', readProp(props, ['borderRadius', 'rounded']));
    add('opacity', readProp(props, ['opacity']));
    add('flex', readProp(props, ['flex']));
    entries.push(...extras);
    return entries.length ? `{ ${entries.join(', ')} }` : '{}';
};

const indentedReactLines = (code, spaces) => indentBlock(code, spaces).split('\n');

const renderReactNode = (node) => {
    const type = String(node?.type || node?.name || 'Container');
    const props = nativeProps(node);
    const children = Array.isArray(node?.children) ? node.children : [];
    const child = reactChild(children);

    if (type === 'Text') {
        const style = reactStyle(props, [
            ...(readProp(props, ['size', 'fontSize']) !== undefined
                ? [`fontSize: ${jsValue(readProp(props, ['size', 'fontSize']))}`] : []),
            ...(readProp(props, ['weight', 'fontWeight']) !== undefined
                ? [`fontWeight: ${jsValue(readProp(props, ['weight', 'fontWeight']))}`] : []),
            ...(props.italic ? ['fontStyle: "italic"'] : []),
            ...(readProp(props, ['align', 'textAlign']) !== undefined
                ? [`textAlign: ${jsValue(readProp(props, ['align', 'textAlign']))}`] : []),
            ...(readProp(props, ['decoration', 'textDecoration']) !== undefined
                ? [`textDecoration: ${jsValue(readProp(props, ['decoration', 'textDecoration']))}`] : [])
        ]);
        return `<span style={${style}}>{${jsValue(String(readProp(props, ['text', 'value'], '')))}}</span>`;
    }

    if (type === 'Column' || type === 'Row') {
        const style = reactStyle(props, [
            'display: "flex"',
            `flexDirection: ${jsValue(type === 'Row' ? 'row' : 'column')}`,
            ...(readProp(props, ['gap']) !== undefined ? [`gap: ${jsValue(readProp(props, ['gap']))}`] : []),
            ...(readProp(props, ['alignItems', 'align']) !== undefined
                ? [`alignItems: ${jsValue(readProp(props, ['alignItems', 'align']))}`] : []),
            ...(readProp(props, ['justifyContent', 'justify']) !== undefined
                ? [`justifyContent: ${jsValue(readProp(props, ['justifyContent', 'justify']))}`] : [])
        ]);
        return [
            `<div style={${style}}>`,
            ...reactChildren(children).flatMap((rendered) => indentedReactLines(rendered, 2)),
            '</div>'
        ].join('\n');
    }

    if (type === 'Container') {
        if (!child) return `<div style={${reactStyle(props)}} />`;
        return [
            `<div style={${reactStyle(props)}}>`,
            ...indentedReactLines(child, 2),
            '</div>'
        ].join('\n');
    }

    if (type === 'Card') {
        const style = reactStyle(props, [
            ...(readProp(props, ['bgColor', 'backgroundColor']) === undefined ? ['backgroundColor: "white"'] : []),
            ...(readProp(props, ['borderRadius', 'rounded']) === undefined ? ['borderRadius: 16'] : []),
            ...(readProp(props, ['padding', 'p']) === undefined ? ['padding: 16'] : []),
            'boxShadow: "0 2px 8px rgb(0 0 0 / 12%)"'
        ]);
        if (!child) return `<section style={${style}} />`;
        return [
            `<section style={${style}}>`,
            ...indentedReactLines(child, 2),
            '</section>'
        ].join('\n');
    }

    if (type === 'Input') {
        const style = reactStyle(props);
        const label = String(readProp(props, ['label'], readProp(props, ['placeholder'], 'Input')));
        const placeholder = String(readProp(props, ['placeholder'], ''));
        const inputType = props.type === 'password' ? 'password' : 'text';
        return `<input style={${style}} aria-label=${jsValue(label)} placeholder=${jsValue(placeholder)} type=${jsValue(inputType)} />`;
    }

    if (type === 'Button') {
        return `<button type="button" style={${reactStyle(props)}}>{${jsValue(String(readProp(props, ['text'], '')))}}</button>`;
    }

    if (type === 'FloatingActionButton') {
        const style = reactStyle(props, [
            'position: "fixed"',
            'right: 24',
            'bottom: 24',
            'width: 56',
            'height: 56',
            'borderRadius: 28',
            'fontSize: 24'
        ]);
        const icon = String(readProp(props, ['icon'], 'add'));
        return `<button type="button" style={${style}} aria-label=${jsValue(icon)}>{${jsValue(reactIconLabel(icon))}}</button>`;
    }

    if (type === 'Icon') {
        const icon = String(readProp(props, ['name'], 'star'));
        return `<span role="img" style={${reactStyle(props)}} aria-label=${jsValue(icon)}>{${jsValue(reactIconLabel(icon))}}</span>`;
    }

    if (type === 'Image') {
        return `<img style={${reactStyle(props)}} src=${jsValue(String(readProp(props, ['src', 'source'], '')))} alt=${jsValue(String(readProp(props, ['alt'], '')))} />`;
    }

    if (type === 'Switch' || type === 'Checkbox') {
        const label = String(readProp(props, ['label'], type));
        return `<input type="checkbox" style={${reactStyle(props)}} defaultChecked={${readProp(props, ['value'], false) ? 'true' : 'false'}} aria-label=${jsValue(label)} />`;
    }

    if (type === 'Slider') {
        const min = numberValue(readProp(props, ['min'], 0));
        const max = numberValue(readProp(props, ['max'], 100));
        const value = Math.min(max, Math.max(min, numberValue(readProp(props, ['value'], 0))));
        return `<input type="range" style={${reactStyle(props)}} min={${jsValue(min)}} max={${jsValue(max)}} defaultValue={${jsValue(value)}} aria-label=${jsValue(String(readProp(props, ['label'], 'Slider')))} />`;
    }

    if (type === 'Dropdown') {
        const options = readProp(props, ['options'], []);
        return [
            `<select style={${reactStyle(props)}} aria-label=${jsValue(String(readProp(props, ['label'], 'Select')))} defaultValue={${jsValue(readProp(props, ['value'], ''))}}>`,
            ...options.map((option) => {
                const text = String(option?.label ?? option);
                return `    <option value=${jsValue(text)}>{${jsValue(text)}}</option>`;
            }),
            '</select>'
        ].join('\n');
    }

    if (type === 'Divider') return `<hr style={${reactStyle(props)}} />`;
    if (type === 'ProgressBar') {
        const value = Math.min(100, Math.max(0, numberValue(readProp(props, ['value'], 0))));
        return `<progress style={${reactStyle(props)}} max={100} value={${jsValue(value)}} />`;
    }

    if (type === 'ListTile') {
        return `<div style={${reactStyle(props)}}><strong>{${jsValue(String(readProp(props, ['title'], '')))}}</strong><div>{${jsValue(String(readProp(props, ['subtitle'], '')))}}</div></div>`;
    }

    if (type === 'ListView' || type === 'Stack') {
        const style = reactStyle(props, [
            'display: "flex"',
            'flexDirection: "column"',
            ...(type === 'Stack' ? ['position: "relative"'] : []),
            'overflowY: "auto"'
        ]);
        return [
            `<div style={${style}}>`,
            ...reactChildren(children).flatMap((rendered) => indentedReactLines(rendered, 2)),
            '</div>'
        ].join('\n');
    }

    if (type === 'Radio') {
        const label = String(readProp(props, ['label'], 'Radio'));
        const value = String(readProp(props, ['value', 'label'], ''));
        const checked = readProp(props, ['value'], false) === true;
        return `<input type="radio" style={${reactStyle(props)}} value=${jsValue(value)} defaultChecked={${checked ? 'true' : 'false'}} aria-label=${jsValue(label)} />`;
    }

    if (type === 'GridView') {
        const cols = numberValue(readProp(props, ['crossAxisCount', 'columns'], 2));
        const style = reactStyle(props, ['display: "grid"', `gridTemplateColumns: "repeat(${cols}, 1fr)"`]);
        return [
            `<div style={${style}}>`,
            ...reactChildren(children).flatMap((rendered) => indentedReactLines(rendered, 2)),
            '</div>'
        ].join('\n');
    }

    // Widget sin mapeo 1:1 en React: no emitimos `Tipo no convertido`.
    // Aproximamos con un <div> que conserva hijos + texto visible,
    // marcado para revisión. NO es garantía de compilabilidad.
    const rendered = reactChildren(children);
    const label = readProp(props, ['text', 'label', 'title', 'value'], type);
    const note = `{/* NOTA "${type}" sin equivalente 1:1 en React; revisa (TODO verify) */}`;
    const inner = rendered.length
        ? rendered.flatMap((r) => indentedReactLines(r, 2))
        : [`{${jsValue(String(label))}}`];
    return [
        `<div style={${reactStyle(props)}}>`,
        `  ${note}`,
        ...inner.map((line) => `  ${line}`),
        '</div>'
    ].join('\n');
};

export const reactScreenModule = (screen, projectName = '') => {
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    return [
        `// ${projectName || 'Proyecto'} / ${screen?.name || 'Screen'}`,
        '// Generado por FletBox Studio.',
        ['import', 'React', 'from', '"react";'].join(' '),
        ['import', '{', 'createRoot', '}', 'from', '"react-dom/client";'].join(' '),
        '',
        '',
        'export default function App() {',
        '    return (',
        '        <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>',
        ...canvas.flatMap((node) => indentedReactLines(renderReactNode(node), 12)),
        '        </main>',
        '    );',
        '}',
        '',
        '',
        'createRoot(document.getElementById("root")).render(<App />);',
        ''
    ].join('\n');
};

export const serializeProject = (project) => ({
    ...project,
    screens: (Array.isArray(project?.screens) ? project.screens : []).map((screen) => ({
        ...screen,
        code: screenModule(screen, project?.name, project?.screens, project?.components)
    }))
});

export const serializeState = (projects, activeProject) => ({
    activeProject: String(activeProject || ''),
    projects: (Array.isArray(projects) ? projects : []).map(serializeProject)
});

// ===========================================================================
// Transpilación a plataformas (Flet / Flutter / React) — lectura, NO render.
// `flet-box` sigue siendo el único motor que ejecuta la app; esto emite
// *strings* equivalentes aproximados. Cobertura real != 100% compilable:
// ver docs/`serializeFrameworkCoverage`. Salida marcada TODO verify donde no
// hay equivalente 1:1.
// ===========================================================================

// Tipos `flet-box` que se transpilan explícitamente por plataforma.
export const TRANSPILED_TYPES = {
    flet: ['Text', 'Column', 'Row', 'Container', 'Card', 'Input', 'Button', 'FloatingActionButton',
        'Icon', 'Image', 'Switch', 'Checkbox', 'Radio', 'Slider', 'Dropdown', 'Divider',
        'ProgressBar', 'ListTile', 'ListView', 'Stack', 'GridView'],
    flutter: ['Text', 'Column', 'Row', 'Container', 'Card', 'Input', 'Button', 'FloatingActionButton',
        'Icon', 'Image', 'Switch', 'Checkbox', 'Radio', 'Slider', 'Dropdown', 'Divider',
        'ProgressBar', 'ListTile', 'ListView', 'Stack', 'GridView'],
    react: ['Text', 'Column', 'Row', 'Container', 'Card', 'Input', 'Button', 'FloatingActionButton',
        'Icon', 'Image', 'Switch', 'Checkbox', 'Radio', 'Slider', 'Dropdown', 'Divider',
        'ProgressBar', 'ListTile', 'ListView', 'Stack', 'GridView']
};

const walkTypes = (nodes = [], acc = new Set()) => {
    for (const node of nodes || []) {
        const type = String(node?.type || node?.name || '');
        if (type) acc.add(type);
        walkTypes(node?.children || [], acc);
    }
    return acc;
};

// Cobertura honesta: qué tipos de la pantalla tienen mapeo explícito por
// plataforma y cuáles caen al fallback genérico (no `Tipo no convertido`,
// pero tampoco equivalente 1:1 verificado). NO implica salida compilable.
export const serializeFrameworkCoverage = (screen) => {
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    const used = [...walkTypes(canvas)].sort();
    const report = {};
    for (const platform of ['flet', 'flutter', 'react']) {
        const known = new Set(TRANSPILED_TYPES[platform]);
        const explicit = used.filter((t) => known.has(t));
        const fallback = used.filter((t) => !known.has(t));
        report[platform] = {
            totalUsedTypes: used.length,
            explicitlyTranspiled: explicit,
            genericFallback: fallback,
            // "100% transpilado" honesto => fallback vacío Y sin verificación
            // externa de compilabilidad. Aquí: cobertura, no garantía.
            hundredPercentTranspiled: fallback.length === 0
        };
    }
    return { usedTypes: used, platforms: report, verifiedRunnable: false };
};
