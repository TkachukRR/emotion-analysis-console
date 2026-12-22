import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['vendor/', '.local/', '.lighthouseci/', '.wrangler/'] },
  js.configs.recommended,
  {
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-shadow': ['error', { hoist: 'never' }],
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'error',
    },
  },
  {
    files: ['js/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['js/capture-worklet.js'],
    languageOptions: { globals: globals.audioWorklet },
  },
  {
    files: ['api/src/**/*.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    files: ['tests/**/*.mjs', 'api/test/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
];
