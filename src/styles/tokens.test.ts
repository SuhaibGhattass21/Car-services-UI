import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const raw = (name: string): string => {
  const value = css.match(new RegExp(`--${name}: ([^;]+);`))?.[1];
  if (!value) throw new Error(`unknown token ${name}`);
  return value;
};
const token = (name: string, mode: 0 | 1): string => {
  const value = raw(name);
  const pick = value.startsWith('light-dark(') ? value.slice(11, -1).split(', ')[mode]! : value;
  return pick.startsWith('var(') ? token(pick.slice(6, -1), mode) : pick;
};
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const surfaces = ['canvas', 'surface', 'raised', 'sunken', 'accent-soft'];
const tones = ['neutral', 'scheduled', 'progress', 'waiting', 'success', 'danger'];
const pairs: [string, string, number][] = [
  ...surfaces.flatMap((s) =>
    [
      ['ink', 4.5],
      ['muted', 4.5],
      ['subtle', 4.5],
      ['link', 4.5],
      ['line-strong', 3],
      ['focus', 3],
      ['brand', 3],
      ['live', 3],
    ].map(([t, min]) => [t, s, min] as [string, string, number]),
  ),
  ...tones.flatMap((t) => [
    [`${t}-fg`, `${t}-bg`, 4.5] as [string, string, number],
    [`${t}-fg`, 'surface', 4.5] as [string, string, number],
  ]),
  ['on-action', 'action', 4.5],
  ['on-action', 'action-hover', 4.5],
  ['action', 'canvas', 3],
  ['action', 'surface', 3],
  ['on-hazard', 'hazard', 4.5],
  ...['nav', 'nav-active'].flatMap((s) => [
    ['nav-ink', s, 4.5] as [string, string, number],
    ['nav-muted', s, 4.5] as [string, string, number],
    ['brand-on-nav', s, 3] as [string, string, number],
  ]),
];

test('brand values are the ones in the design system document, section 11', () => {
  const document = {
    primary: '#072b49',
    secondary: '#079b91',
    'teal-light': '#e8f5f3',
    background: '#f5f8fa',
    surface: '#ffffff',
    border: '#e5ecf2',
    'text-primary': '#072b49',
    'text-secondary': '#526477',
    'text-muted': '#94a3b8',
    success: '#16865d',
    warning: '#b7791f',
    danger: '#d64545',
    info: '#347fc4',
  };
  for (const [name, value] of Object.entries(document)) expect(raw(`color-${name}`)).toBe(value);
});

describe.each([
  ['light', 0],
  ['dark', 1],
] as const)('%s theme', (_, mode) => {
  test.each(pairs)('%s on %s is at least %s:1', (fg, bg, min) => {
    expect(contrast(token(fg, mode), token(bg, mode))).toBeGreaterThanOrEqual(min);
  });
});

test('every variable the stylesheets read exists', () => {
  const sheets =
    css + readFileSync('src/styles/brand.css', 'utf8') + readFileSync('src/styles/globals.css', 'utf8');
  const plain = sheets.replace(/@theme[^{]*\{[^}]*\}/, (theme) => theme.replace(/--[\w-]+:/g, ''));
  const defined = new Set([...plain.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
  const used = [...sheets.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]);
  expect(used.filter((name) => !defined.has(name))).toEqual([]);
});
