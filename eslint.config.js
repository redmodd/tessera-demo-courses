import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default [
  { ignores: ['**/dist/', '**/.claude/', 'docs/'] },
  js.configs.recommended,
  ...svelte.configs.recommended,
  prettier,
  ...svelte.configs.prettier,
  {
    files: ['e2e/**', 'playwright.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    languageOptions: { globals: globals.browser },
    rules: {
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // {@html} only renders content authored in this repo, never learner input.
      'svelte/no-at-html-tags': 'off',
      // Lists here are static, so keys add nothing.
      'svelte/require-each-key': 'off',
      // Flags every local Map and Set, including ones that never need to be reactive.
      'svelte/prefer-svelte-reactivity': 'off',
    },
  },
];
