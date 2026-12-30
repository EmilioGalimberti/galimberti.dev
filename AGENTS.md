# AGENTS.md — galimberti.dev

## Misión

Construir `galimberti.dev` de forma **agentica y verificable**. Emilio define qué feature se trabaja.

El agente debe investigar, implementar, ejecutar, probar e inspeccionar el resultado con autonomía, dentro de las decisiones documentadas. 

## Inicio obligatorio de cada sesión

1. Leer este archivo, `features_list.json` y `docs/FEATURE_WORKFLOW.md`.
2. Leer `docs/GIT_WORKFLOW.md` completo antes de crear ramas, commits o PRs.
3. Identificar `currentFeatureId` y leer la feature completa: alcance, dependencias, criterios, verificación y documentos enlazados.
4. Leer `docs/PROJECT_OVERVIEW.md` y los documentos de diseño/arquitectura relacionados con la feature.
5. Ejecutar `git status --short --branch` y revisar cambios existentes antes de editar.
6. Si existe `package.json`, revisar sus scripts y dependencias; no asumir comandos ni versiones.
7. Ejecutar `node scripts/validate-features.mjs` antes de modificar el backlog.

## Selección de skills
Después de que Emilio seleccione una feature y antes de implementarla:

1. Lee la feature, sus criterios de aceptación y los documentos enlazados.
2. Elige las skills cuyas descripciones correspondan al trabajo concreto de esa feature.
3. Carga y sigue solo esas skills; no leas ni apliques todas por defecto.
4. Si ninguna aplica, continúa avisa sin skills.
5. `AGENTS.md` y las decisiones de `docs/`, una skill las contradice preguntar al usuario que hacer y explicar porque se contradicen.
6. Al entregar, informa brevemente qué skills usaste y por qué.

### Si no hay feature seleccionada

Preguntar solamente: **“¿Qué feature de `features_list.json` trabajamos?”** No elegir una por prioridad propia ni comenzar el scaffold automáticamente.

### Si la feature tiene dependencias pendientes

Informar las dependencias que no están `done` y pedir al usuario cómo continuar. No implementar dependencias silenciosamente ni ampliar el alcance.

## Regla de una feature por vez

- Trabajar únicamente la feature elegida por el usuario.
- Como máximo una feature puede estar `in_progress`.
- No iniciar la siguiente al terminar.
- No renombrar IDs ni reutilizar los IDs de features eliminadas.
- Cambios menores estrictamente necesarios para la feature están permitidos; una feature adicional no lo está.
- Si el usuario cambia de tema, detenerse y actualizar el estado solo según sus instrucciones.

## Estados y aprobación

| Estado | Significado | Quién lo establece |
|---|---|---|
| `pending` | No iniciada o pausada | Usuario/agente siguiendo instrucciones |
| `in_progress` | Feature activa en implementación | Agente, después de que el usuario la selecciona |
| `blocked` | No puede avanzar por un bloqueo explícito | Agente, informando el bloqueo |
| `review` | Implementada y verificada; espera aceptación | Agente |
| `done` | Aceptada por Emilio | **Solo tras confirmación explícita del usuario** |

Reglas innegociables:

- `review` **no significa terminada**.
- No marcar `done` por CI verde, PR abierto, PR mergeado, deploy realizado, respuestas como “perfecto” o porque los criterios parezcan cumplirse.
- Ejemplos válidos: “marcá F007 como done”, “F007 está hecha”, “pasá F007 a hecha”.
- Al recibir aprobación explícita: completar `approval` con fecha y confirmación, cambiar a `done`, limpiar `currentFeatureId` y validar el JSON.
- Al dejar implementación lista: cambiar a `review`, mantener `currentFeatureId` y esperar.
- No aprobar features en nombre del usuario.

El procedimiento exacto está en `docs/FEATURE_WORKFLOW.md`.

## Contrato de comandos

El proyecto todavía puede no tener aplicación. Los comandos npm siguientes son el **contrato que el scaffold/tooling debe cumplir**, no una afirmación de que ya existen. Usar `npm run` para comprobar disponibilidad.

### Backlog, válido desde el harness inicial

```bash
node scripts/validate-features.mjs
node -e "const f=require('./features_list.json'); console.table(f.features.map(({id,title,status})=>({id,title,status})))"
```

Si Node todavía no está instalado pero Bun sí, solo para este validador:

```bash
bun scripts/validate-features.mjs
```

Node.js 22 y npm son prerrequisitos de la aplicación y CI. Ver `docs/PREREQUISITES.md`; no afirmar que un comando pasó si el runtime no estaba disponible.

### Desarrollo

```bash
npm install                 # instalar/sincronizar en desarrollo; preservar lockfile
npm ci                      # instalación limpia y reproducible cuando existe lockfile
npm run dev -- --host 127.0.0.1
npm run build
npm run preview -- --host 127.0.0.1
```

### Calidad

```bash
npm run lint
npm run format:check
npm run typecheck
npm run validate:content
npm run test
npm run test:e2e
npm run check              # agregado de validaciones apropiadas al alcance
```

Comandos útiles durante desarrollo:

```bash
npm run test:watch
npm run test:e2e:ui
npx playwright install chromium
npx playwright show-report
```

Si un script falta y la feature actual incluye tooling, crearlo. Si falta fuera de esa feature, documentar la limitación; nunca afirmar que una validación pasó si no se ejecutó.

### Cloudflare

Después de existir `wrangler.jsonc` y una configuración válida:

```bash
npx wrangler dev
npx wrangler deploy         # PROHIBIDO sin autorización explícita del usuario
```

Producción, dominio, DNS y correo pueden requerir permisos o acciones del dueño. No hacer cambios externos por inferencia.

## Stack y decisiones vigentes

- React + Vite + TypeScript.
- React Router.
- Tailwind CSS para estilos comunes; variables y CSS propio para efectos.
- MDX + frontmatter validado; prerender estático obligatorio.
- GSAP para secuencias; IntersectionObserver para activar el árbol una vez.
- Árbol SVG interactivo, sin Three.js/WebGL y sin scrub/pinning.
- Cloudflare Workers Static Assets.
- Fondo negro/carbón, acento azul tecnológico, Geist principal y JetBrains Mono solo para detalles técnicos.
- Header **no persistente**: no `fixed`, no `sticky`, no acompaña el scroll.
- **Portafolio final (no prototipo ni MVP, D024):** nunca mostrar carteles, badges ni textos aclarando «prototipo», «MVP», «sitio en construcción» o «ejemplo ficticio» en la interfaz visible.

La fuente canónica está en `docs/`; no revivir decisiones anteriores de Next, Vercel, fondo blanco, header fijo o interfaz de prototipo sin una decisión nueva del usuario. Ver `docs/decisions/README.md`.

## Reglas de implementación

1. Respetar el alcance y las decisiones; investigar documentación oficial cuando una API o versión sea incierta.
2. No introducir Next.js, Astro, backend, CMS, Three.js ni una segunda librería de animación sin aprobación.
3. Mantener contenido, datos del árbol, ilustración y animación separados.
4. La navegación debe funcionar antes de la animación; GSAP nunca determina si un enlace existe.
5. Este proyecto es el **portafolio final** de Emilio (no un prototipo ni un MVP, `D024`): nunca mostrar avisos, etiquetas ni textos de prototipo/demo en la interfaz visible, y a la vez no inventar biografía, empleos ni métricas falsas. Los metadatos `isPlaceholder` son estrictamente internos para auditoría de contenido pendiente.
6. No inventar clientes, resultados, métricas, enlaces, email, LinkedIn, CV ni licencias.
7. Elegir detalles rutinarios de frontend con criterio y documentarlos cuando sean decisiones nuevas relevantes.
8. Preservar trabajo existente. No borrar, resetear ni formatear archivos fuera de alcance.
9. Mantener `features_list.json` válido y actualizar `updatedAt` en cada transición.
10. Actualizar documentación solo cuando cambie una decisión o contrato; no registrar cada detalle de implementación como ADR.

## Validación agentica del frontend

Emilio no va a estudiar frontend para validar el trabajo. Antes de pasar una feature a `review`, el agente debe, según corresponda:

- Ejecutar build, lint, typecheck, tests y validadores relacionados.
- Abrir la aplicación real con servidor local.
- Inspeccionarla mediante Playwright o herramienta de navegador disponible, no solo leer el código.
- Revisar consola, requests fallidos, errores de hidratación/render y enlaces.
- Capturar e inspeccionar evidencia visual en desktop y mobile cuando haya UI.
- Probar como mínimo 1440px, 768px, 390px y 320px en cambios de layout relevantes.
- Verificar teclado, foco, contraste, touch y `prefers-reduced-motion` según la feature.
- Comprobar que el árbol no bloquea el scroll y que su animación termina sola.
- Comparar el resultado contra los criterios de aceptación, no contra una preferencia genérica de “moderno”.
- Corregir los problemas encontrados y repetir la validación.

Guardar reportes y capturas locales en `artifacts/`, `test-results/` o `playwright-report/`; son evidencia, no archivos para commitear indiscriminadamente. No afirmar calidad visual sin haber inspeccionado capturas o una página viva.

Los detalles están en `docs/TESTING.md`, `docs/ACCESSIBILITY.md` y `docs/PERFORMANCE_SEO.md`.

## Git, PR y permisos

Las reglas completas de `docs/GIT_WORKFLOW.md` son obligatorias. Resumen:

- Rama corta desde `main`, Conventional Commits y cambios atómicos.
- Revisar diff y secretos antes de commit.
- Push de la rama y PR con evidencia cuando la entrega esté lista.
- **Nunca push directo a `main`, merge del propio PR, aprobación del propio PR ni cierre por parte del agente.**
- El usuario revisa y mergea. Un merge no equivale a aprobar la feature en el JSON.
- No tags, releases, deploys de producción ni cambios DNS sin autorización explícita.

## Entrega de una feature

Al terminar, informar de forma concisa:

1. Feature e implementación realizada.
2. Validaciones ejecutadas y resultado real.
3. Evidencia visual/funcional relevante y limitaciones restantes.
4. PR o archivos modificados, según corresponda.
5. Estado `review` y la frase: **“Queda a la espera de tu aprobación explícita para marcarla como `done`.”**
6. Detenerse; no proponer que ya comenzó otra feature.
