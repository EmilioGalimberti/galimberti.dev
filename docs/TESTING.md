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

La CI inicial ejecuta lint y build cuando existe lockfile. Las features de testing/CI deben ampliar gradualmente:

- Typecheck.
- Validación de contenido y backlog.
- Unit tests.
- Build/prerender.
- E2E prioritarios con browser instalado de forma reproducible.

No hacer que CI finja éxito omitiendo permanentemente tests que existen y deberían ejecutarse.
