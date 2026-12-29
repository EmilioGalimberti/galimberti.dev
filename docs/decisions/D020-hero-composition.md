# D020 — Composición del hero: texto a la izquierda, alineado a la derecha

**Fecha:** 2026-12-12 · **Estado:** vigente (implementado en F007)

## Contexto

`docs/HERO.md` pedía dos cosas que en esta fotografía no pueden cumplirse a la vez:

- «Texto hacia la derecha».
- «No tapar el rostro con tipografía u overlays», con el criterio de aceptación
  asociado en F007.

La imagen coloca a Emilio en el sector derecho. Sobre el recorte desktop de
1600×900, medido con las cajas de F005: rostro en x 63–74% (y 24–54%), persona en
x 50–87%, notebook en x 57–82%. Ningún recorte mueve al sujeto hacia el borde
izquierdo sin cortarlo: la persona termina en x 1400 del original y el recorte ya
la incluye completa.

## Decisión

El nombre y el rol van en la **zona libre del encuadre (columna izquierda) y
alineados a la derecha**, terminando antes de que empiece el sujeto. Se lee
«hacia la derecha» como alineación tipográfica hacia el personaje, no como
columna de destino.

Secundaria, del mismo razonamiento:

- El ancla de la foto es `center bottom` en teléfonos y `center` en el resto.
  Anclado abajo se sacrifica cielo, que es lo que sobra; centrado se recorta la
  franja inferior y el rostro cae encima del nombre.
- El alto del hero es `100dvh - --shell-header`. El header sigue en flujo (D012),
  no se superpone a la foto con `z-index`: la banda superior de carbón es parte
  de la composición y la medida la comparte un solo token.

## Motivo

La restricción fuerte es la legibilidad y el rostro: RR. HH. mira la cara y lee el
nombre. Mover el texto al lado derecho significaría tapar al sujeto o aplicar un
velo opaco sobre su cara, que es exactamente lo que `HERO.md` prohíbe.

## Consecuencias

- `docs/HERO.md` se reescribe con esta regla; la frase «texto hacia la derecha»
  queda documentada como resuelta acá, no como tarea pendiente.
- La superposición se verifica midiendo, no opinando:
  `tests/e2e/hero.spec.ts` proyecta la caja del rostro desde el manifiesto de
  F005 sobre el tamaño que dibujó el navegador y exige 0 px² de intersección con
  el bloque de texto, más un diff de píxeles de la región (< 6/255 con el scrim
  oculto, < 14/255 con el filtro oculto).
- Cualquier cambio de recorte obliga a regenerar el manifiesto
  (`npm run images:hero`); la geometría del texto se revalida sola porque deriva
  de esos números.
- Una foto futura con el sujeto a la izquierda permitiría invertir la columna sin
  tocar el resto del sistema: la decisión es sobre esta composición de retrato, no sobre
  un layout universal.
- **Actualización en F044 ([D023](./D023-hero-led-dot-matrix.md)):** esta composición full-bleed
  (columna izquierda alineada hacia el sujeto, ancla `bottom` en teléfonos y alto
  `100dvh - --shell-header`) se conserva íntegra sobre el nuevo master B&N `2688×1512` con sus
  cajas medidas (`rostro [1625, 570, 1865, 915]`).
