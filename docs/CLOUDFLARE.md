# Cloudflare, dominio y email

## Deploy

- Hosting: **Cloudflare Workers Static Assets**.
- Build esperado: `npm run build`.
- Salida: `dist/`.
- Producción: `main`.
- Dominio: `galimberti.dev`.
- `www`: redirect al dominio raíz si se configura.
- No Vercel ni Cloudflare Pages para esta nueva aplicación.

Consultar documentación oficial y la configuración instalada al implementar. No copiar comandos o claves de Wrangler sin verificar su versión.

## Validación local previa

- Build/prerender completo.
- `wrangler.jsonc` válido.
- Home, artículo y 404 mediante entorno local de Wrangler.
- Refresh directo en rutas de artículos.
- Assets y metadatos disponibles.
- Fallback coherente con HTML prerenderizado.

## Permisos

El agente no debe ejecutar deploy de producción, modificar DNS, configurar correo o publicar un Worker sin autorización explícita del usuario. Las acciones externas pueden requerir que Emilio las haga en el dashboard.

Un PR mergeado no es autorización para realizar otras acciones externas.

## Dominio

Checklist cuando se autorice:

- Conectar `galimberti.dev`.
- HTTPS activo.
- Redirect de `www` o no publicación de `www`.
- Canonical con dominio raíz.
- Probar home, artículo, refresh, 404 e imágenes OG.
- No tocar registros existentes sin revisar si se usan para correo u otros servicios.

## Email

Recibir y enviar son problemas distintos:

- Cloudflare Email Routing puede reenviar correo entrante a una casilla existente.
- Enviar como `@galimberti.dev` requiere proveedor/configuración compatible.
- MX, SPF, DKIM y DMARC deben revisarse sin borrar otros registros.

La dirección local (`hola@`, `emilio@`, etc.) y el proveedor saliente están pendientes. Hasta tener datos reales, el footer no inventa un enlace de contacto.

## Contacto directo

`mailto:` es suficiente cuando exista la casilla. Un formulario queda fuera del alcance actual: requeriría servicio de envío y protección antispam en una feature posterior explícita.
