# D017 — Herramientas de calidad y versión de TypeScript

**Fecha:** 2026-12-10 · **Estado:** vigente · **Aprobada:** el 2026-12-10 por Emilio al aceptar F002 ("approval for use ts 6")

## Contexto

El contrato de comandos de `AGENTS.md` exige `lint`, `format:check`, `typecheck`, `test`,
`test:e2e` y `check`. F001 dejó `lint` con oxlint solo porque la CI ya ejecutaba ese script al
existir lockfile; no era una decisión de herramienta.

Al implementar F002 se verificó contra la documentación oficial que TypeScript 7.0 no incluye la
API de compilador que necesitan las herramientas del ecosistema: `node_modules/typescript` 7.0.2
solo entrega el binario nativo (`tsc`), sin `lib/typescript.js`. El rango declarado por
typescript-eslint es `>=4.8.4 <6.1.0`, y la propia nota de anuncio de TypeScript 7 recomienda
trabajar con la línea 6.0 para utilidades que requieren API programática, con una API nueva prevista
para 7.1.

## Decisión

- ESLint 10 con configuración flat y `typescript-eslint` 8.75 para el linting tipado de `src/` y `tests/`.
- Prettier 3 con `endOfLine: auto`; `format` y `format:check` sobre la raíz, con `.prettierignore` que
  excluye artefactos, `assets/`, `public/`, `docs/`, `scripts/`, `*.md`, `features_list.json` y lockfiles.
- Vitest 5 + Testing Library para unit/integration en `tests/unit`, con jsdom.
- Playwright 1.65 para E2E en `tests/e2e`, sobre `npm run preview` (el `dist/` real), con projects en
  1440px, 390px y 320px.
- TypeScript se fija en **6.0.3** mientras 7.x no exponga la API que consumen ESLint y compañía.
- Se retira oxlint y `.oxlintrc.json`.

## Motivo

El linting tipado (`no-floating-promises`, reglas de React con tipos) es el que realmente protege
este proyecto, y exige la API de TypeScript. Mantener 6.0.3 evita el doble esquema `tsc` 7 + API 6
que propone Microsoft para casos que ya dependen de la velocidad del compilador nativo: en un
portafolio de este tamaño el costo de compilar es irrelevante y una sola versión es más fácil de
entender, reproducir y auditar.

## Consecuencias

- `npm run typecheck` y `npm run lint` usan el mismo compilador: no hay dos interpretaciones de `tsconfig`.
- Cuando TypeScript 7.1 publique la API y typescript-eslint la soporte, mover la versión es una
  decisión nueva documentada, no un ajuste silencioso.
- `validate:content` sigue sin existir: pertenece al pipeline de MDX de F011. `check` no lo incluye.
- La CI (`.github/workflows/ci.yml`) solo ejecuta `lint` y `build`. Ampliarla a `check`, tests y E2E
  es F032; mientras tanto los comandos corren en local y en la entrega.
- Playwright requiere `npx playwright install chromium` (documentado en `docs/PREREQUISITES.md`); los
  navegadores no viven en el repositorio.
