// scripts/generate-widget-props.mjs
// Builds src/database/widgetProps.js from the generated API surface.
// Run with `node scripts/generate-widget-props.mjs` after `npm run api`.
import { readFileSync, writeFileSync } from 'node:fs';

const api = JSON.parse(readFileSync('.fletbox/api/api.json', 'utf8'));

// Props that never get an editor: listeners, markup children and framework
// internals. The four-side aliases of padding/margin are folded into one box
// descriptor instead of becoming four separate controls.
const SKIP = new Set([
  'children', 'child', 'ref', 'id', 'className', 'key', 'disableTransform',
  'onClick', 'onclick', 'styles', 'gradient',
  'p', 'pt', 'pr', 'pb', 'pl', 'm', 'mt', 'mr', 'mb', 'ml',
  'px', 'py', 'mx', 'my',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'paddingVertical', 'paddingHorizontal',
  'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'marginVertical', 'marginHorizontal'
]);

// Engine-routed props that are useful to expose even when the widget does not
// read them itself (the factory applies them to the DOM).
const COMMON = new Set([
  'padding', 'margin', 'gap', 'width', 'height', 'flex', 'minWidth', 'maxWidth',
  'minHeight', 'maxHeight', 'bgColor', 'backgroundColor', 'color', 'border',
  'borderRadius', 'borderColor', 'borderWidth', 'opacity', 'visible', 'disabled',
  'elevation', 'shadow', 'alignItems', 'justifyContent', 'align', 'text', 'label',
  'value', 'placeholder', 'size', 'variant', 'icon'
]);

// One editor per box, not four: the four inputs write the individual side or
// corner props that translateProps routes through the rem contract.
// Bounded ratios get a drag control instead of a text field. The Slider docs
// name opacity as the canonical example; min/max/step live with the descriptor
// so the editor never invents a range.
const SLIDER = {
  opacity: { min: 0, max: 1, step: 0.05 }
};

const BOX = {
  padding: {
    sides: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'],
    labels: ['Top', 'Right', 'Bottom', 'Left']
  },
  margin: {
    sides: ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'],
    labels: ['Top', 'Right', 'Bottom', 'Left']
  },
  borderRadius: {
    sides: [
      'borderTopLeftRadius',
      'borderTopRightRadius',
      'borderBottomRightRadius',
      'borderBottomLeftRadius'
    ],
    labels: ['TL', 'TR', 'BR', 'BL']
  }
};

const TYPE_ALIAS = {
  Padding: 'Padding',
  Margin: 'Margin',
  Size: 'number',
  Color: 'Color',
  EdgeInsets: 'Padding'
};

const SECTION_ORDER = ['Layout', 'Appearance', 'Content', 'Visibility'];
const SECTIONS = [
  ['Visibility', /^(visible|disabled|readonly|required|hidden)$/],
  ['Layout', /^(width|height|minWidth|maxWidth|minHeight|maxHeight|flex|flexGrow|flexShrink|padding|margin|gap|align|alignItems|alignSelf|justify|justifyContent|position|pos$|top$|bottom$|left$|right$|start$|end$|inset$|full$|fullWidth|fullHeight|expand|center|centerX|centerY|overflow|wrap|direction|flexDirection)$/],
  ['Appearance', /^(color|bgColor|backgroundColor|bg$|background|border|borderRadius|rounded|borderColor|borderWidth|elevation|shadow|boxShadow|opacity|filter|backdropFilter|bgImage|bgSize|bgPosition|bgRepeat|maskImage|boxSizing)$/]
];

const sectionOf = (name) => {
  for (const [section, re] of SECTIONS) if (re.test(name)) return section;
  return 'Content';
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
  return text;
};

const describe = (type) => {
  if (!type) return null;
  if (/=>|\bFunction\b|\bvoid\b/.test(type)) return null;
  const resolved = TYPE_ALIAS[type] || type;
  if (resolved === 'Padding' || resolved === 'Margin') return { kind: 'box' };
  if (resolved === 'boolean') return { kind: 'boolean' };

  const parts = resolved.split('|').map(s => s.trim());
  // `expand: boolean | number` reads as on/off in the engine, so give it a
  // Switch instead of a numeric field. Broad unions such as boolean | string
  // are toggles too; unions with literal options keep their enum control.
  if (parts.includes('boolean') && parts.every(s => ['boolean', 'number', 'string'].includes(s))) {
    return { kind: 'boolean' };
  }
  const literals = parts.filter(s => /^'[^']+'$/.test(s) || /^"[^"]+"$/.test(s));
  if (literals.length === parts.length && literals.length > 1) {
    return { kind: 'enum', options: literals.map(s => s.slice(1, -1)) };
  }
  if (/^number(\s*\|.*)?$/.test(resolved) || /\bnumber\b/.test(resolved)) {
    return { kind: 'number' };
  }
  if (/\bColor\b/.test(resolved)) return { kind: 'color' };
  return { kind: 'string' };
};

const widgets = {};
for (const [name, entry] of Object.entries(api.widgets)) {
  if (!entry.exported) continue;
  const seen = new Set();
  const props = [];
  for (const p of entry.props || []) {
    if (SKIP.has(p.prop)) continue;
    if (p.structural) continue;
    if (!p.own && !COMMON.has(p.prop)) continue;
    let info = p.prop === 'borderRadius' ? { kind : 'box' } : describe(p.type);
    if (!info) continue;
    if (SLIDER[p.prop]) info = { ...SLIDER[p.prop], kind: 'slider' };
    // Only the three props with a four-corner/side editor become box controls.
    // Other Padding/Margin-typed props stay plain text fields.
    if (info.kind === 'box' && !BOX[p.prop]) info = { kind: 'string' };
    // One control per alias group: prefer the prop the widget itself owns.
    const group = [...(p.aliasOf || []), p.prop].sort().join('|');
    if (seen.has(group)) continue;
    seen.add(group);

    if (info.kind === 'box') {
      const box = BOX[p.prop];
      const sample = parseValue(p.sample);
      const side = typeof sample === 'number' ? sample : 0;
      props.push({
        name: p.prop,
        type: p.type,
        section: sectionOf(p.prop),
        kind: 'box',
        sides: box.sides,
        labels: box.labels,
        values: [side, side, side, side],
        own: !!p.own
      });
      continue;
    }

    const parsed = parseValue(p.default);
    const usable = parsed !== null && !(typeof parsed === 'string' && parsed.startsWith('colors.'));
    const value = usable ? parsed
      : info.kind === 'boolean' ? false
      : info.kind === 'enum' ? (info.options[0] ?? '')
      : info.kind === 'slider' ? info.max
      : info.kind === 'number' ? 0
      : '';
    props.push({
      name: p.prop,
      type: p.type,
      section: sectionOf(p.prop),
      ...info,
      value,
      own: !!p.own
    });
  }
  props.sort((a, b) =>
    SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) ||
    a.name.localeCompare(b.name));
  if (props.length) widgets[name] = props;
}

const body = `// GENERATED by scripts/generate-widget-props.mjs — do not hand-edit.\n` +
  `// Editable prop descriptors read from .fletbox/api/api.json (flet-box ${api.version}).\n` +
  `export const WIDGET_PROPS = ${JSON.stringify(widgets, null, 2)};\n`;

writeFileSync('src/database/widgetProps.js', body);
const total = Object.values(widgets).reduce((n, ps) => n + ps.length, 0);
console.log(`Wrote ${Object.keys(widgets).length} widgets / ${total} props -> src/database/widgetProps.js`);
