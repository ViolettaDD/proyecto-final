import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'src/types/database.ts'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // DESIGN.md: solo variables de tokens.css. Nada de colores hex en el código.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b/]',
          message: 'Usa variables de tokens.css (DESIGN.md), no colores hex.',
        },
        {
          selector: 'Literal[value=/\\b(AM|PM)\\b/]',
          message: 'Horas en 24 h, nunca AM/PM (RN-14). Usa lib/fechas.ts.',
        },
      ],
    },
  },
  {
    // Rutas y menú por carril: exportan datos, no solo componentes.
    files: ['src/features/*/routes.tsx', 'src/app/**/*.tsx', 'src/i18n/**/*.tsx', 'tests/**/*.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
)
