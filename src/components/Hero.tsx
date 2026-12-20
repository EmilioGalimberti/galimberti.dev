import { useEffect, useRef, type CSSProperties } from 'react'
import {
  heroCursorFaceMask,
  heroHalftone,
  heroHalftoneAnchor,
  heroHalftoneBuckets,
} from '../lib/halftone'
import { attachHeroCursor } from '../lib/halftone-cursor'
import { heroBuckets, heroImgAttrs, heroSrcset } from '../lib/hero'

/**
 * Hero del primer viewport (F007 + F008 + F009 + F044).
 *
 * Composición: la sección ocupa el primer viewport completo sobre `--color-canvas`
 * y presenta la pieza LED dot-matrix a color en un escenario contenido a su
 * proporción nativa (`aspect-video` 16:9 completo en desktop, sin recorte) para
 * mantener finos los puntos LED y que se lean como una pantalla dot-matrix real
 * en lugar de círculos sobredimensionados.
 *
 * Los cuatro bordes del escenario se difuminan suavemente hacia `--color-canvas`
 * (sin sensación de bloque cortado), y nombre/rol viven abajo a la izquierda
 * alineados hacia el sujeto (D020). Con puntero fino y sin `prefers-reduced-motion`,
 * el campo LED reactivo (`attachHeroCursor`, fuera del ciclo de render de React)
 * energiza los micro-diodos en azul tecnológico alrededor del cursor, protegiendo
 * el rostro y el contraste AA del texto.
 *
 * El contenido inicial llega por HTML y CSS — sin depender de JS ni GSAP.
 */

const formats = ['avif', 'webp'] as const

/** Descripción de la fotografía real; no agrega datos que no se vean en ella. */
const alt =
  'Emilio, con lentes y buzo azul oscuro, sentado en un sillón gris frente a una ventana alta con textura LED dot-matrix y la ciudad al fondo, mirando la notebook sobre sus piernas'

export function Hero() {
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const layers = Array.from(
      stage.querySelectorAll<HTMLElement>('[data-hero-cursor-chroma], [data-hero-cursor-field]'),
    )
    return attachHeroCursor(stage, layers)
  }, [])

  return (
    <section
      data-hero
      className="relative isolate flex min-h-[calc(100dvh_-_var(--shell-header))] flex-col items-center justify-center overflow-hidden bg-canvas px-0 py-0 sm:px-(--page-gutter) sm:py-6"
    >
      <div
        ref={stageRef}
        data-hero-stage
        className="hero-stage relative isolate flex w-full flex-col justify-end overflow-hidden bg-canvas"
      >
        <picture>
          {/* AVIF primero en todos los buckets, después WebP: el navegador toma el
              primer `type` que soporta cuyo `media` calce. */}
          {formats.flatMap((format) =>
            heroBuckets.map((bucket) => (
              <source
                key={`${format}-${bucket.id}`}
                data-hero-bucket={bucket.id}
                media={bucket.media}
                type={`image/${format}`}
                srcSet={heroSrcset(bucket, format)}
                sizes={bucket.sizes}
              />
            )),
          )}
          <img
            {...heroImgAttrs}
            alt={alt}
            // La caja la define `.hero-stage` en su proporción nativa (16:9 completo
            // en desktop, 3:4 en tablet, portrait en móvil): `absolute inset-0` +
            // `object-cover` preserva el encuadre sin recortes inesperados.
            className="hero-media absolute inset-0 h-full w-full object-cover"
          />
        </picture>

        {/* Fundido atmosférico hacia `--color-canvas` en los cuatro bordes y base
            detrás del texto para que la escena se disuelva en el lienzo (no un
            bloque rectangular) y la tipografía alcance WCAG AA/AAA sin oscurecer
            el rostro. */}
        <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0" />

        {/* Campo LED reactivo al puntero fino (F009 + F044): matriz ortogonal de
            micro-diodos azules + halo suave (`screen`) y realce cromático en las
            altas luces del cielo (`multiply`), sin Canvas ni WebGL. Protege el
            rostro y la franja tipográfica; oculto en reposo, touch o reduced motion. */}
        {heroHalftoneBuckets.map((bucket) => {
          const geometry = heroHalftone[bucket.id]
          const anchor = heroHalftoneAnchor(bucket)
          const faceMask = heroCursorFaceMask(bucket)

          return (
            <div key={`cursor-group-${bucket.id}`} className="contents">
              <div
                data-hero-cursor-chroma=""
                data-hero-bucket={bucket.id}
                aria-hidden="true"
                className="hero-cursor-chroma pointer-events-none absolute inset-0"
                style={
                  {
                    '--hero-cursor-radius': `${geometry.cursorRadius}px`,
                    '--hero-cursor-face-mask': faceMask,
                    '--hero-halftone-mask-position': anchor,
                  } as CSSProperties
                }
              />
              <div
                data-hero-cursor-field=""
                data-hero-bucket={bucket.id}
                aria-hidden="true"
                className="hero-cursor-field pointer-events-none absolute inset-0"
                style={
                  {
                    '--hero-field-pitch': `${geometry.fieldPitch}px`,
                    '--hero-cursor-radius': `${geometry.cursorRadius}px`,
                    '--hero-cursor-face-mask': faceMask,
                    '--hero-halftone-mask-position': anchor,
                  } as CSSProperties
                }
              >
                <div className="hero-cursor-matrix">
                  <div className="hero-cursor-threshold">
                    <div className="hero-cursor-light" />
                    <div className="hero-cursor-dots" />
                  </div>
                  <div className="hero-cursor-tint" />
                </div>
                <div className="hero-cursor-glow" />
              </div>
            </div>
          )
        })}

        <div className="relative z-10 w-full px-(--page-gutter) sm:px-8 lg:px-10">
          <div className="grid grid-cols-12 items-end pb-[clamp(2.25rem,6vh,4rem)]">
            <div
              data-hero-copy
              className="col-span-11 text-right sm:col-span-8 md:col-span-7 lg:col-span-5"
            >
              <h1 className="text-[clamp(2rem,3.6vw,3.125rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-ink">
                Galimberti, Emilio Andrés
              </h1>
              <p className="mt-3 text-base text-balance text-ink-muted sm:text-lg">
                Estudiante de Ingeniería en Sistemas
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Indicador de scroll discreto y puramente visual: no es enlace ni anchor,
          porque todavía no hay sección a la que apuntar (F021/F022). */}
      <div
        aria-hidden="true"
        data-hero-scroll-cue
        className="pointer-events-none absolute bottom-5 left-1/2 hidden h-9 w-px -translate-x-1/2 bg-(--color-line-strong) md:block"
      />
    </section>
  )
}
