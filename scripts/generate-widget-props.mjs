// scripts/generate-widget-props.mjs
// Builds src/database/widgetProps.js from the generated API surface.
// Run with `node scripts/generate-widget-props.mjs` after `npm run api`.
import { readFileSync, writeFileSync } from 'node:fs';

const api = JSON.parse(readFileSync('.fletbox/api/api.json', 'utf8'));

// Los hijos, refs y manejadores se descartan después por structural/tipo.
// El resto de props, heredadas incluidas, debe tener un control.
const SKIP = new Set(['key']);

// Four-place values use one compact editor: real side props where they exist,
// otherwise a four-value shorthand for the original Padding/Margin prop.
// Bounded ratios get a drag control instead of a text field. The Slider docs
// name opacity as the canonical example; min/max/step live with the descriptor
// so the editor never invents a range.
const SLIDER = {
  opacity: { min: 0, max: 1, step: 0.05 }
};

const BOX = {
  padding: {
    sides: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'],
    labels: ['Top', 'Right', 'Bottom', 'Left'],
    mode: 'sides',
    displayOrder: [3, 0, 1, 2]
  },
  margin: {
    sides: ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'],
    labels: ['Top', 'Right', 'Bottom', 'Left'],
    mode: 'sides',
    displayOrder: [3, 0, 1, 2]
  },
  border: {
    sides: ['borderTop', 'borderRight', 'borderBottom', 'borderLeft'],
    labels: ['Top', 'Right', 'Bottom', 'Left'],
    mode: 'sides',
    displayOrder: [2, 3, 1, 0]
  },
  borderRadius: {
    sides: [
      'borderTopLeftRadius',
      'borderTopRightRadius',
      'borderBottomRightRadius',
      'borderBottomLeftRadius'
    ],
    labels: ['TL', 'TR', 'BR', 'BL'],
    mode: 'sides',
    displayOrder: [0, 1, 2, 3]
  }
};

const SHORTHAND_BOX = {
  sides: ['top', 'right', 'bottom', 'left'],
  labels: ['Top', 'Right', 'Bottom', 'Left'],
  mode: 'shorthand',
  displayOrder: [3, 0, 1, 2]
};

const DIMENSION_PAIRS = [
  ['height', 'width'],
  ['minHeight', 'minWidth'],
  ['maxHeight', 'maxWidth'],
  ['dragHandleHeight', 'dragHandleWidth']
];
const PAIR_KINDS = new Set(['scalar', 'number', 'string']);

const TYPE_ALIAS = {
  Padding: 'Padding',
  Margin: 'Margin',
  Size: 'scalar',
  Color: 'Color',
  EdgeInsets: 'Padding'
};

const SECTION_ORDER = ['Content', 'Layout', 'Appearance', 'Visibility', 'Behavior', 'Advanced'];
const CATEGORY_ORDER = ['Layout', 'Style', 'Behavior', 'Data', 'Visual', 'Advanced'];
const GROUP_ORDER = [
  'Position', 'Size', 'Constraints', 'Spacing', 'Flex', 'Alignment', 'Overflow',
  'Background', 'Borders', 'Border Radius', 'Shadows', 'Effects',
  'Visibility', 'Interactions', 'Navigation',
  'Content', 'Data', 'Binding',
  'Typography', 'Icons', 'Images', 'Transform', 'Animation',
  'Identity', 'Accessibility', 'Custom', 'Advanced'
];
const SECTIONS = [
  ['Visibility', /^(visible|disabled|readonly|readOnly|required|hidden)$/],
  ['Layout', /^(width|height|minWidth|maxWidth|minHeight|maxHeight|flex|flexGrow|flexShrink|padding|margin|gap|align|alignItems|alignSelf|justify|justifyContent|position|pos|top|bottom|left|right|start|end|inset|z|zIndex|full|fullWidth|fullHeight|expand|center|centerX|centerY|overflow|overflowX|overflowY|wrap|direction|flexDirection|display|boxSizing)$/],
  ['Appearance', /^(color|textColor|bgColor|backgroundColor|bg|background|border|borderRadius|rounded|borderColor|borderWidth|elevation|shadow|boxShadow|opacity|filter|backdropFilter|bgImage|bgSize|bgPosition|bgRepeat|maskImage|fontSize|size|fontWeight|weight|fontFamily|fontStyle|italic|fontVariant|letterSpacing|letterSpace|lineHeight|lineH|textAlign|textDecoration|decoration|textTransform|textStroke|paintOrder|cursor)$/],
  ['Behavior', /^(clearable|passwordToggle|show|hide|useRouter|portal|hoverable|striped|bordered|readonly|required|multiple|autocomplete|autoFocus|showValidation)/],
  ['Advanced', /^(id|className|disableTransform|styles|data|aria)/]
];

const sectionOf = (name) => {
  for (const [section, re] of SECTIONS) if (re.test(name)) return section;
  return 'Content';
};

const categoryOf = (name) => {
  if (/^(visible|hidden|disabled|readonly|readOnly|required|clearable|passwordToggle|show|hide|useRouter|portal|hoverable|striped|bordered|multiple|autocomplete|autoFocus|showValidation|cursor|pointerEvents|userSelect|tabIndex|draggable|selectable|closeOn|openOn)/.test(name)) return 'Behavior';
  if (/^(id|className|disableTransform|styles|data|aria|key|ref|slot|part)/.test(name)) return 'Advanced';
  if (/^(width|height|minWidth|maxWidth|minHeight|maxHeight|flex|flexGrow|flexShrink|padding|margin|gap|rowGap|columnGap|align|alignItems|alignSelf|justify|justifyContent|position|pos|top|bottom|left|right|start|end|inset|z|zIndex|full|fullWidth|fullHeight|expand|center|centerX|centerY|overflow|overflowX|overflowY|wrap|direction|flexDirection|flexWrap|display|boxSizing|aspectRatio|order)/.test(name) || /^(padding|margin)(Top|Right|Bottom|Left)$/.test(name)) return 'Layout';
  if (/^(color|textColor|fontSize|size|fontWeight|weight|fontFamily|fontStyle|italic|fontVariant|letterSpacing|letterSpace|lineHeight|lineH|textAlign|textDecoration|decoration|textTransform|textOverflow|whiteSpace|wordBreak|overflowWrap|textShadow|textStroke|paintOrder|icon|image|img|src|source|avatar|logo|thumbnail|photo|fit|objectFit|transform|scale|rotate|translate|animation|transition)/.test(name)) return 'Visual';
  if (/^(bg|background|border|outline|radius|rounded|shadow|boxShadow|elevation|opacity|filter|backdropFilter|maskImage|mixBlendMode|appearance)/.test(name) || /Radius$/.test(name)) return 'Style';
  return 'Data';
};

const groupOf = (name, category) => {
  if (category === 'Layout') {
    if (/^(position|pos|top|bottom|left|right|start|end|inset|z|zIndex)$/.test(name)) return 'Position';
    if (/^(minWidth|maxWidth|minHeight|maxHeight|aspectRatio)$/.test(name)) return 'Constraints';
    if (/^(width|height|full|fullWidth|fullHeight|expand|center|centerX|centerY)$/.test(name)) return 'Size';
    if (/^(padding|margin|gap|rowGap|columnGap|p|m|pt|pr|pb|pl|mt|mr|mb|ml|px|py|mx|my)/.test(name)) return 'Spacing';
    if (/^(flex|flexGrow|flexShrink|order)$/.test(name)) return 'Flex';
    if (/^(align|alignItems|alignSelf|justify|justifyContent)$/.test(name)) return 'Alignment';
    if (/^(overflow|overflowX|overflowY|wrap|direction|flexDirection|flexWrap|display|boxSizing)$/.test(name)) return 'Overflow';
  }
  if (category === 'Style') {
    if (/^(bg|background)/.test(name)) return 'Background';
    if (/Radius$/.test(name) || /^(radius|rounded)/.test(name)) return 'Border Radius';
    if (/^(shadow|boxShadow|elevation)$/.test(name)) return 'Shadows';
    if (/^(border|outline)/.test(name)) return 'Borders';
    return 'Effects';
  }
  if (category === 'Behavior') {
    if (/^(visible|hidden|disabled|readonly|readOnly|required)$/.test(name)) return 'Visibility';
    if (/^(useRouter|href|target|router|route|url|openOn|closeOn)/.test(name)) return 'Navigation';
    return 'Interactions';
  }
  if (category === 'Visual') {
    if (/^(icon|image|img|src|source|avatar|logo|thumbnail|photo|fit|objectFit)/.test(name)) return /^icon/.test(name) ? 'Icons' : 'Images';
    if (/^(transform|scale|rotate|translate|animation|transition)/.test(name)) return /^(animation|transition)/.test(name) ? 'Animation' : 'Transform';
    return 'Typography';
  }
  if (category === 'Data') {
    if (/^(styles|data|items|options|value|values|defaultValue|initialValue|source|endpoint|url|query|model|schema|fields|columns|rows|binding|bind|key|name)/.test(name)) return /^(styles|data|binding|bind)/.test(name) ? 'Binding' : 'Data';
    return 'Content';
  }
  if (category === 'Advanced') {
    if (/^aria/.test(name)) return 'Accessibility';
    if (/^(id|className|key|ref|slot|part)/.test(name)) return 'Identity';
    if (/^(styles|data)/.test(name)) return 'Custom';
  }
  return 'Advanced';
};

const parseValue = (raw) => {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (text.startsWith('"') && text.endsWith('"')) {
    try { return JSON.parse(text); } catch { return text.slice(1, -1); }
  }
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text.startsWith('[') || text.startsWith('{')) {
    try { return JSON.parse(text); } catch { return text; }
  }
  return text;
};

const describe = (type) => {
  if (!type) return null;
  if (/=>|\bFunction\b|\bvoid\b/.test(type)) return null;
  if (/\b(?:FletWidget|HTMLElement|Element|Node|Widget|Ref)\b/.test(type)) return null;
  const resolved = TYPE_ALIAS[type] || type;
  if (resolved === 'Padding' || resolved === 'Margin') return { kind: 'box' };
  if (resolved === 'boolean') return { kind: 'boolean' };

  const parts = resolved.split('|').map(s => s.trim()).filter(Boolean);
  const literals = parts.filter(s => /^'[^']+'$/.test(s) || /^"[^"]+"$/.test(s));
  if (literals.length > 1 && literals.length === parts.length) {
    return { kind: 'enum', options: literals.map(s => s.slice(1, -1)) };
  }
  if (parts.includes('boolean') && parts.every(s => s === 'boolean' || s === 'number')) {
    return { kind: 'boolean' };
  }
  if (/\[\s*\]/.test(resolved) || /\b(?:Record|Array)\s*</.test(resolved) || /\{[\s\S]*\}/.test(resolved)) {
    return { kind: 'json' };
  }
  if (/\bColor\b/.test(resolved)) return { kind: 'color' };
  if (parts.includes('number') && parts.every(s => s === 'number' || /^undefined$/.test(s) || /^null$/.test(s))) {
    return { kind: 'number' };
  }
  if (resolved === 'scalar' || parts.includes('string') || parts.length > 1) {
    return { kind: 'scalar' };
  }
  return { kind: 'string' };
};

const widgets = {};
for (const [name, entry] of Object.entries(api.widgets)) {
  if (!entry.exported) continue;
  const props = [];
  for (const p of entry.props || []) {
    if (SKIP.has(p.prop)) continue;
    if (p.structural) continue;
    const described = describe(p.type);
    const boxLike = p.prop === 'border' || p.prop === 'borderRadius' || described?.kind === 'box' || /(?:Padding|Margin)$/.test(p.prop);
    let info = boxLike ? { kind : 'box' } : described;
    if (!info) continue;
    if (SLIDER[p.prop]) info = { ...SLIDER[p.prop], kind: 'slider' };
    // One control per alias group: replace inherited aliases with the prop the
    // widget itself owns, regardless of which spelling appears first in api.json.
    const group = [...(p.aliasOf || []), p.prop].sort().join('|');
    const existing = props.findIndex((prop) => [...prop.aliases].sort().join('|') === group);
    if (existing >= 0) {
      if (props[existing].own || !p.own) continue;
      props.splice(existing, 1);
    }
    const aliases = [...new Set([p.prop, ...(p.aliasOf || [])])];

    if (info.kind === 'box') {
      const box = BOX[p.prop] || {
        ...SHORTHAND_BOX,
        mode: described?.kind === 'box' ? 'shorthand' : 'css'
      };
      const rawDefault = String(p.default ?? '');
      const sample = rawDefault === 'null' || rawDefault.includes('${') ? null : parseValue(p.default);
      const empty = p.prop === 'border' ? '' : 0;
      const parts = typeof sample === 'string' && sample.trim() && p.prop !== 'border'
        ? sample.trim().split(/\s+/)
        : null;
      const expanded = parts && [parts[0], parts[1] ?? parts[0], parts[2] ?? parts[0], parts[3] ?? parts[1] ?? parts[0]];
      const values = Array.isArray(sample)
        ? [0, 1, 2, 3].map(index => sample[index] ?? sample[0] ?? empty)
        : [0, 1, 2, 3].map(index => expanded ? expanded[index] : sample ?? empty);
      props.push({
        name: p.prop,
        aliases,
        type: p.type,
        section: sectionOf(p.prop),
        category: categoryOf(p.prop),
        group: groupOf(p.prop, categoryOf(p.prop)),
        kind: 'box',
        sides: box.sides,
        labels: box.labels,
        values,
        mode: box.mode,
        displayOrder: box.displayOrder,
        own: !!p.own
      });
      continue;
    }

    const parsed = parseValue(p.default);
    const usable = parsed !== null && !(typeof parsed === 'string' && parsed.startsWith('colors.'));
    const value = usable ? parsed
      : info.kind === 'boolean' ? (p.prop === 'visible')
      : info.kind === 'enum' ? (info.options[0] ?? '')
      : info.kind === 'slider' ? info.max
      : info.kind === 'number' ? 0
      : info.kind === 'json' ? (/\[\s*\]/.test(p.type) ? [] : {})
      : '';
    props.push({
      name: p.prop,
      aliases,
      type: p.type,
      section: sectionOf(p.prop),
      category: categoryOf(p.prop),
      group: groupOf(p.prop, categoryOf(p.prop)),
      ...info,
      value,
      own: !!p.own
    });
  }
  for (const [controlName, box] of Object.entries(BOX)) {
    if (box.mode !== 'sides') continue;
    const control = props.find(prop => prop.name === controlName || prop.aliases.includes(controlName));
    if (!control) continue;
    for (const side of box.sides) {
      const sideProp = props.find(prop => prop.name === side || prop.aliases.includes(side));
      if (sideProp) sideProp.redundant = true;
    }
  }
  for (const [firstName, secondName] of DIMENSION_PAIRS) {
    const first = props.find(prop => prop.name === firstName || prop.aliases.includes(firstName));
    const second = props.find(prop => prop.name === secondName || prop.aliases.includes(secondName));
    if (!first || !second || first.redundant || second.redundant) continue;
    if (!PAIR_KINDS.has(first.kind) || first.kind !== second.kind) continue;
    first.pair = second.name;
    second.redundant = true;
  }
  props.sort((a, b) =>
    SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) ||
    CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
    GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
    a.name.localeCompare(b.name));
  if (props.length) widgets[name] = props;
}

const body = `// GENERATED by scripts/generate-widget-props.mjs — do not hand-edit.\n` +
  `// Editable prop descriptors read from .fletbox/api/api.json (flet-box ${api.version}).\n` +
  `export const WIDGET_PROPS = ${JSON.stringify(widgets, null, 2)};\n`;

writeFileSync('src/database/widgetProps.js', body);
const total = Object.values(widgets).reduce((n, ps) => n + ps.length, 0);
console.log(`Wrote ${Object.keys(widgets).length} widgets / ${total} props -> src/database/widgetProps.js`);
