import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';

const ban = (group, message) => ({ group, message });
const layer = (files, patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

const REACT = ban(
  ['react', 'react-dom', 'next', 'next/*', 'next-intl', '@tanstack/*'],
  'domain is pure TypeScript.',
);
const OUTER = (...names) =>
  ban(
    names.map((n) => `@/${n}/**`),
    'Imports point inward only: app > features > shared > domain.',
  );

const PHYSICAL =
  /(^|[\s:!-])(m[lr]|p[lr]|left|right|border-[lr]|rounded-[lr]|text-left|text-right|scroll-m[lr]|scroll-p[lr])(-|\s|$)/
    .source;
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(rgb|hsl|oklch)a?\(/.source;

const classRule = (re, message) => [
  { selector: `JSXAttribute[name.name='className'] Literal[value=/${re}/]`, message },
  { selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=/${re}/]`, message },
  { selector: `CallExpression[callee.name='cn'] Literal[value=/${re}/]`, message },
];

const config = [
  { ignores: ['public/**', '.next/**', '.next-prod/**', 'src/shared/api/schema.d.ts', 'next-env.d.ts'] },
  ...next,
  ...ts,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'react/jsx-no-literals': [
        'error',
        { noStrings: false, allowedStrings: ['·', '—', '/', ':', '%', '×', '+'] },
      ],
      'no-restricted-syntax': [
        'error',
        ...classRule(
          PHYSICAL.replaceAll('/', '\\/'),
          'Use logical classes (ms- pe- start- text-start) so RTL works.',
        ),
        ...classRule(RAW_COLOR, 'Use a colour token class. Raw colours live only in src/styles/tokens.css.'),
        {
          selector: "MemberExpression[property.name='toLocaleString']",
          message: 'Use shared/lib/money or shared/lib/time.',
        },
      ],
    },
  },
  { files: ['src/**/*.test.{ts,tsx}', 'src/mocks/**'], rules: { 'react/jsx-no-literals': 'off' } },
  layer(['src/domain/**'], [REACT, OUTER('app', 'features', 'shared', 'mocks')]),
  layer(['src/shared/**'], [OUTER('app', 'features')]),
  layer(
    ['src/features/**'],
    [
      OUTER('app'),
      ban(
        ['@/features/**'],
        'Features never import features. Compose them in src/app, or move shared vocabulary to src/domain.',
      ),
      ban(['@/shared/api/schema'], 'Import record types from @/shared/api/types.'),
    ],
  ),
];

export default config;
