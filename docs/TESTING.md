# Testing y validación agentica

Emilio no revisará frontend como un desarrollador. El agente debe comprobar el resultado de manera autónoma y mostrar evidencia concreta.

## Niveles

### Unit/integration — Vitest + Testing Library

Priorizar lógica observable:

- Frontmatter válido/inválido.
- IDs y slugs duplicados.
- Nodos que apuntan a artículos inexistentes.
- Resolución de rutas.
- Fixtures detectados antes del release.
- Render de previews y enlaces.
- Datos de contacto ausentes que no generan links falsos.

### E2E — Playwright

- Home carga sin errores.
- Hero visible sin esperar animación.
- Árbol se dibuja automáticamente al entrar.
- Scroll libre durante/después de la secuencia.
- Timeline no se repite al subir y bajar.
- Preview con hover y teclado.
- Apertura de artículos.
- Refresh directo en `/articulos/:slug`.
- 404.
- Mobile y reduced motion.
- Cambio de visual sin saltos de lectura.

## Comandos del contrato (F002)

| Comando | Qué hace |
|---|---|
| `npm run lint` | ESLint con información de tipos sobre `src/` y `tests/`. |
| `npm run format`, `npm run format:check` | Prettier sobre el código de la aplicación. |
| `npm run typecheck` | `tsc -b --force` sobre los proyectos `app`, `node` y `test`. |
| `npm run validate:features` | `node scripts/validate-features.mjs`, con casos de error cubiertos en `tests/unit`. |
| `npm run test`, `npm run test:watch` | Vitest + Testing Library en jsdom (`tests/unit`). |
| `npm run test:e2e`, `npm run test:e2e:ui` | Playwright (`tests/e2e`) contra `npm run preview`, en 1440px, 390px y 320px. |
| `npm run check` | `format:check` + `lint` + `typecheck` + `validate:features` + `test`. |

`docs/`, `scripts/`, `assets/`, `public/`, `*.md`, `features_list.json` y lockfiles quedan fuera del
lint y del formateo automático: son harness y material editorial, no código de la aplicación. El
contrato todavía incluye `validate:content`, que pertenece al pipeline de MDX (F011) y por lo tanto
no existe aún.

## Inspección visual

Para cambios de UI:

1. Levantar la aplicación real.
2. Abrir con navegador automatizado.
3. Revisar consola y red.
4. Capturar estados relevantes.
5. Inspeccionar las capturas, no solo generar archivos.
6. Corregir y repetir.

Viewports de referencia para layout:

- 1440px desktop.
- 768px tablet.
- 390px mobile.
- 320px mobile angosto.

Agregar estados hover, focus, reduced motion y árbol completo cuando correspondan. Las capturas/reportes van a carpetas ignoradas, no al commit salvo que se decida como documentación estática intencional.

## Evidencia en la entrega

Reportar:

- Comandos ejecutados y exitosos.
- Pruebas no ejecutadas y por qué.
- Navegadores/viewports revisados.
- Errores encontrados y corregidos.
- Limitaciones restantes.
- PR y estado `review`.

Nunca escribir “se ve bien”, “responsive” o “accesible” sin evidencia de inspección.

## CI

La CI ejecuta `lint` y `build` en cada PR contra `main` y en los pushes a `main`. Corrección hecha al
implementar F004: el workflow original condicionaba el job con
`if: hashFiles('package-lock.json') != ''` y GitHub rechaza esa sintaxis — en
`jobs.<job_id>.if` solo están disponibles los contextos `github`, `needs`, `vars`, `inputs` y las
funciones `always`, `cancelled`, `success`, `failure`; `hashFiles` pertenece a `jobs.<job_id>.steps.*`.
El archivo era inválido y ningún run de CI llegaba a ejecutarse. Como hay lockfile desde F001, el
guard ya no tenía caso y se eliminó.

Las features de testing/CI deben ampliar gradualmente:

- Typecheck.
- Validación de contenido y backlog.
- Unit tests.
- Build/prerender.
- E2E prioritarios con browser instalado de forma reproducible.

No hacer que CI finja éxito omitiendo permanentemente tests que existen y deberían ejecutarse.
