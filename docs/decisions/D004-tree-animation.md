# D004 — Animación automática del árbol

**Fecha:** 2026-12-08 · **Estado:** vigente

## Decisión

Al entrar cerca del 25% del árbol, GSAP dibuja todo una vez durante aproximadamente 2–3 segundos. IntersectionObserver solo activa.

## Motivo

El usuario rechazó explícitamente dibujar mientras se sigue scrolleando: resultaba lento y tosco.

## Consecuencias

- Sin ScrollTrigger scrub, pinning ni scroll secuestrado.
- Scroll siempre libre.
- Sin repetición al subir/bajar.
- Reduced motion muestra el árbol completo.
- Los enlaces funcionan antes y sin la animación.
