import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import a11yStructure from './scripts/eslint-a11y-structure.mjs'

export default defineConfig([
  globalIgnores(['dist', 'node_modules', 'backend', '.venv', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    plugins: {
      'a11y-structure': a11yStructure,
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      'a11y-structure/sequential-headings': 'error',
      'a11y-structure/no-roleless-div-aria-label': 'error',
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/components/admin/**'],
    plugins: {
      'a11y-structure': a11yStructure,
    },
    rules: {
      'a11y-structure/require-aside-label': 'error',
    },
  },
  {
    files: ['**/*.test.{js,jsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        vi: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
      },
    },
  },
])
