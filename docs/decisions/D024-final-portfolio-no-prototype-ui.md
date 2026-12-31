# D024 — Portafolio final (no prototipo ni MVP): sin carteles ni textos de prototipo en la interfaz

**Fecha:** 2026-12-30 · **Estado:** vigente · **Reemplaza:** [D013](./D013-demo-content.md)

## Decisión

`galimberti.dev` es el **portafolio final de Emilio Andrés Galimberti**, no un prototipo ni un MVP.

- La interfaz visible **nunca** muestra carteles, avisos, badges ni textos aclarando «prototipo», «MVP», «sitio en construcción», «texto de muestra», «ejemplo ficticio», «proyecto demo» ni «antes del lanzamiento».
- Todas las secciones de la home, el árbol interactivo, las listas mobile y los artículos se redactan con tono final, directo y claro para RR. HH. y equipos.
- La trazabilidad interna de artículos o bloques pendientes de recibir material biográfico/proyectos definitivos de Emilio (campo `isPlaceholder` / `placeholderNote` en datos o frontmatter MDX) se mantiene **exclusivamente en la capa interna de datos y validación** (`npm run validate:content`), nunca renderizada al visitante.
- Sigue vigente la regla de honestidad editorial: no inventar empleos, clientes, empresas, métricas numéricas, estudios ni canales de contacto no confirmados.

## Motivo

Aclaración explícita de Emilio al revisar F021: «esto no es ni un prototipo ni un mvp es mi portafolio final», pidiendo retirar todos los carteles, etiquetas y textos que hablaban de prototipo en la interfaz y actualizar la documentación del proyecto completo.

## Consecuencias

- Se eliminan avisos de prototipo, badges `Prototipo` / `Ejemplo de prototipo` y notas aclaratorias en home, previews del árbol, lista mobile y artículos.
- Se reemplazan las referencias de «prototipo» y «MVP» en `AGENTS.md` y `docs/` por el alcance del portafolio final.
- Ningún componente visual vuelve a renderizar avisos visibles a partir de `isPlaceholder`.
- Cuando Emilio aporte su material definitivo de raíces, tronco y proyectos reales, los archivos de datos y MDX se sustituyen sin tocar componentes visuales.
