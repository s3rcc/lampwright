import js from '@eslint/js';
import globals from 'globals';

/** which folders a folder may not import from: the game must not know how it is shown or who is connected */
const layer = (files, forbidden, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: forbidden, message }] }] },
});

export default [
  { ignores: ['dist/', 'artifacts/', 'public/', 'node_modules/', 'tools/', 'tests/*.js', 'tests/*.mjs'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  { files: ['*.config.js', 'tests/unit/**'], languageOptions: { globals: { ...globals.node } } },
  { files: ['supabase/functions/**'], languageOptions: { globals: { Deno: 'readonly' } } },
  layer(
    ['src/core/**'],
    '/(game|ui|net|render|world|models)/',
    'core is the bottom layer: it imports nothing above it.',
  ),
  layer(['src/render/**', 'src/models/**'], '/(game|ui|net)/', 'Drawing code does not know the rules of the game.'),
  layer(['src/world/**'], '/(game|ui|net)/', 'A place does not know what happens in it.'),
  layer(['src/game/**'], '/net/|/ui/(?!icons)', 'The game asks G.net and G.ui; it does not import them.'),
];
