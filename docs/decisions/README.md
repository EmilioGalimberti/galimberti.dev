# Registro de decisiones

Decisiones vigentes para agentes. Cada nota explica contexto, decisión, motivo y consecuencias. Las propuestas anteriores se conservan como historia, no como instrucciones activas.

| ID | Decisión | Estado |
|---|---|---|
| [D001](./D001-react-vite.md) | React + Vite sobre Next.js | Vigente |
| [D002](./D002-styling.md) | Tailwind + tokens + CSS específico | Vigente |
| [D003](./D003-cloudflare.md) | Cloudflare Workers Static Assets | Vigente |
| [D004](./D004-tree-animation.md) | Árbol automático, sin scrub/pinning | Vigente |
| [D005](./D005-svg-tree.md) | Árbol SVG basado en datos | Vigente |
| [D006](./D006-mdx-prerender.md) | MDX + prerender estático | Vigente; resuelta en D021 |
| [D007](./D007-effects-scope.md) | CSS/SVG primero; no 3D/Canvas inicial | Vigente |
| [D009](./D009-no-backend.md) | Sin backend ni CMS en el portafolio | Vigente |
| [D010](./D010-visual-identity.md) | Oscuro, azul, Vercel + claridad Cloudflare | Vigente; actualiza estética inicial |
| [D011](./D011-typography.md) | Geist principal; JetBrains Mono secundaria | Vigente; actualiza tipografía inicial |
| [D012](./D012-static-header.md) | Header que no sigue el scroll | Vigente |
| [D013](./D013-demo-content.md) | Fixtures ficticios solo para prototipo | Reemplazada por [D024](./D024-final-portfolio-no-prototype-ui.md) |
| [D014](./D014-hero-asset.md) | Fotografía definitiva del hero | Reemplazada por [D023](./D023-hero-led-dot-matrix.md) |
| [D015](./D015-agentic-development.md) | Desarrollo y validación agenticos | Vigente |
| [D016](./D016-feature-approval.md) | Una feature y aprobación explícita para `done` | Vigente |
| [D017](./D017-quality-tooling.md) | ESLint + Prettier + Vitest + Playwright; TypeScript 6 fijado | Vigente |
| [D018](./D018-router-data-mode.md) | React Router v8 en data mode y shell de páginas | Vigente |
| [D019](./D019-hero-image-pipeline.md) | sharp en build-time con variantes commiteadas | Vigente |
| [D020](./D020-hero-composition.md) | Hero: texto en la zona libre, alineado hacia el sujeto | Vigente; resuelve «hacia la derecha» de HERO.md |
| [D021](./D021-static-prerender.md) | Prerender estático nativo con Vite SSR + React Router v8 | Vigente; resuelve D006 |
| [D022](./D022-article-editorial-layout.md) | Artículos en dos bloques: portada integrada 50/50 + cuerpo en 3 columnas | Vigente |
| [D023](./D023-hero-led-dot-matrix.md) | Hero LED dot-matrix B&N (2688×1512) a borde completo y cursor azul | Vigente; reemplaza a D014 |
| [D024](./D024-final-portfolio-no-prototype-ui.md) | Portafolio final (no prototipo ni MVP) sin carteles ni textos de prototipo en la UI | Vigente; reemplaza a D013 |

## Cambiar una decisión

1. Requerir una instrucción o necesidad nueva clara.
2. No borrar la decisión anterior: marcarla como reemplazada y enlazar la nueva.
3. Actualizar documentos temáticos, features afectadas y este índice en el mismo cambio.
4. No modificar el alcance de una feature activa silenciosamente.
