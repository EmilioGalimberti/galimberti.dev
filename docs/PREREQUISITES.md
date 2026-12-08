# Prerrequisitos del entorno

## Obligatorios para desarrollo

- Git.
- **Node.js 22**, alineado con `.github/workflows/ci.yml`.
- npm incluido con Node.
- Navegador Chromium para Playwright cuando se configure E2E.

Comprobación:

```bash
git --version
node --version
npm --version
```

Si Node/npm no están disponibles, el agente debe resolver la instalación/configuración del entorno antes de F001 o informar un bloqueo de permisos. No afirmar que build, scripts npm o validadores Node pasaron.

## Alternativa local para el validador

El validador usa módulos estándar y también puede ejecutarse con Bun si está instalado:

```bash
bun scripts/validate-features.mjs
```

Bun es solo un fallback para este script de harness; **no reemplaza la decisión de Node/npm para la aplicación ni CI** sin una nueva decisión.

## Navegadores de prueba

Cuando exista Playwright:

```bash
npx playwright install chromium
```

No instalar dependencias globales innecesarias. Versiones y lockfile deben quedar dentro del proyecto.
