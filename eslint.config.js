// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';

const NODE_BUILTINS = [
  'assert',
  'buffer',
  'child_process',
  'crypto',
  'events',
  'fs',
  'http',
  'https',
  'net',
  'os',
  'path',
  'process',
  'stream',
  'timers',
  'url',
  'util',
  'worker_threads',
  'zlib',
];

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**', 'packages/app/ios/**', 'packages/app/android/**'] },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },

  // Config files are not part of any package tsconfig.
  {
    files: ['**/*.config.{js,ts}'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: globals.node,
    },
  },

  // ARCHITECTURE.md section 5: core is pure. No I/O, DOM, Node, clock, or Math.random.
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: NODE_BUILTINS,
          patterns: [
            { group: ['node:*'], message: 'core must not use Node built-ins.' },
            {
              group: ['@slow-matter/app', '@slow-matter/tools'],
              message: 'core must not import app or tools.',
            },
            {
              group: ['@capacitor/*', 'react', 'react-dom'],
              message: 'core must not depend on UI or device APIs.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['Date', 'performance', 'setTimeout', 'setInterval', 'queueMicrotask'].map((name) => ({
          name,
          message: 'core never reads the clock or schedules work. Pass time in.',
        })),
        ...[
          'window',
          'document',
          'navigator',
          'localStorage',
          'sessionStorage',
          'fetch',
          'crypto',
          'process',
        ].map((name) => ({ name, message: 'core has no I/O, DOM, or environment access.' })),
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use the counter-based RNG (ARCHITECTURE.md section 8).',
        },
      ],
    },
  },

  // content holds data and a typed loader only.
  {
    files: ['packages/content/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@slow-matter/core', '@slow-matter/app', '@slow-matter/tools'],
              message: 'content depends on nothing else in the repo.',
            },
            { group: ['node:*'], message: 'content must load in the browser and on device.' },
          ],
        },
      ],
    },
  },

  {
    files: ['packages/app/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    languageOptions: { globals: globals.browser },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  {
    files: [
      'packages/tools/src/**/*.ts',
      'packages/site/src/**/*.ts',
      'packages/feedback/src/**/*.ts',
    ],
    languageOptions: { globals: globals.node },
  },
);
