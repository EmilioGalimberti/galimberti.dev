# D001 — React + Vite sobre Next.js

**Fecha:** 2026-12-08 · **Estado:** vigente

## Contexto

Next.js fue la primera propuesta por SSG y SEO. El alcance final es frontend, contenido versionado y deploy estático en Cloudflare.

## Decisión

React + Vite + TypeScript + React Router, con prerender en build.

## Motivo

No hay autenticación, APIs, base de datos ni render personalizado. El árbol y GSAP funcionan igual en el navegador con Vite. Se evita adoptar conceptos de Next que no aportan al MVP.

## Consecuencias

- React Router y prerender se configuran explícitamente.
- Home/artículos deben entregar HTML real; una SPA vacía no cumple.
- Next no era incompatible con Cloudflare ni inferior para animaciones: la elección es por alcance.
- Reconsiderar solo ante requisitos nuevos documentados.
