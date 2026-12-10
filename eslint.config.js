import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/**
 * ESLint del proyecto (F002).
 *
 * - El código de la aplicación y sus tests unitarios se revisan con información
 *   de tipos; por eso TypeScript queda fijado en la línea 6.x, que es la que
 *   expone la API de compilador que necesita typescript-eslint (TypeScript 7.0
 *   no la incluye todavía).
 * - docs/, scripts/, assets/ y public/ están fuera de alcance: son el harness
 *   y los materiales editoriales, no código de la aplicación.
 * - eslint-config-prettier al final desactiva las reglas de formato que
 *   pertenecen a Prettier.
 */
export default tseslint.config(
  {
    ignores: [
      'dist/',
      'node_modules/',
      'coverage/',
      'playwright-report/',
      'test-results/',
      'artifacts/',
      '.wrangler/',
      '.agents/',
      'public/',
      'assets/',
      'docs/',
      'scripts/',
    ],
  },

  // Aplicación y pruebas unitarias: linting tipado.
  {
    files: ['src/**/*.{ts,tsx}', 'tests/unit/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // Pruebas E2E: mismo rigor, con los globals que aporta Playwright.
  {
    files: ['tests/e2e/**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Configuración de tooling ejecutada por Node.
  {
    files: ['*.config.{ts,js,mjs}', 'eslint.config.js'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },

  prettier,
)
