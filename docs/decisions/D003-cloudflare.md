# D003 — Cloudflare Workers Static Assets

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

Servir `dist/` mediante Cloudflare Workers Static Assets y administrar `galimberti.dev` en Cloudflare.

## Motivo

El dominio ya estaba allí y el usuario eligió desplegar allí. El build es estático y no necesita la infraestructura de la propuesta inicial Next + Vercel.

## Consecuencias

- Se configura Wrangler y se prueban rutas prerenderizadas.
- Vercel y Cloudflare Pages no son destinos del nuevo sitio.
- Deploy, DNS y correo requieren autorización explícita.
