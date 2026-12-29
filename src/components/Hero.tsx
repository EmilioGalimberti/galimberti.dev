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
 * Composición: ilustración LED dot-matrix blanco y negro de alta resolución
 * (2688×1512, D023) a borde completo del primer viewport, integrada
 * orgánicamente al fondo carbón (`--color-canvas`), con nombre y rol anclados
 * abajo a la izquierda pero **alineados hacia el sujeto** (D020).
 *
 * Como la pieza definitiva ya incorpora su propia trama LED dot-matrix
 * ortogonal (período de 7 px en el master), en reposo no se superpone una
 * segunda retícula oscura (evita moiré). Con puntero fino y sin
 * `prefers-reduced-motion`, el campo interactivo (`attachHeroCursor`, fuera del
 * ciclo de render de React) ilumina en azul tecnológico (`--color-brand`) los
 * puntos claros de la matriz y despierta micro-puntos azules en las sombras con
 * estela de velocidad y onda al click, protegiendo el rostro y el contraste AA
 * del texto.
 *
 * El contenido inicial llega por HTML y CSS — sin depender de JS ni GSAP.
 */

const formats = ['avif', 'webp'] as const

/** Descripción de la fotografía/ilustración real; no agrega datos que no se vean en ella. */
const alt =
  'Emilio, con lentes y buzo oscuro, sentado en un sillón frente a una ventana alta con la ciudad al fondo, mirando la notebook sobre sus piernas, en estilo LED dot-matrix blanco y negro'

export function Hero() {
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const layers = Array.from(
      hero.querySelectorAll<HTMLElement>('[data-hero-cursor-chroma], [data-hero-cursor-field]'),
    )
    return attachHeroCursor(hero, layers)
  }, [])

  return (
    <section
      ref={heroRef}
      data-hero
      className="relative isolate flex min-h-[calc(100dvh_-_var(--shell-header))] flex-col justify-end overflow-hidden bg-canvas"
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
          // La caja la define la sección: `absolute inset-0` + `object-cover`.
          // El anclaje (`object-position`) lo declara hero.css por bucket, no acá,
          // para que la geometría probada y la pintada sean la misma.
          className="hero-media absolute inset-0 h-full w-full object-cover"
        />
      </picture>

      {/* Fundido atmosférico hacia `--color-canvas` en techo, base y columna
          izquierda para fundir la trama LED dot-matrix con el lienzo del sitio
          y garantizar contraste WCAG AA/AAA detrás del texto sin oscurecer el
          rostro. */}
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0" />

      {/* Interacción reactiva al puntero fino (F009 + F044): sobre la matriz
          LED blanco y negro, `.hero-cursor-chroma` (`multiply`) tiñe en azul
          tecnológico (`--color-brand`) los puntos claros de la propia trama y
          `.hero-cursor-field` (`screen`) enciende una matriz ortogonal sutil en
          las sombras profundas, sin Canvas ni WebGL. La máscara SVG protege el
          rostro y desvanece la franja inferior detrás de la tipografía. En
          reposo, touch o reduced motion queda `display: none`. */}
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

      <div className="relative mx-auto w-full max-w-(--page-max) px-(--page-gutter)">
        <div className="grid grid-cols-12 items-end pb-[clamp(3rem,9vh,5.5rem)]">
          <div
            data-hero-copy
            className="col-span-11 text-right sm:col-span-8 md:col-span-7 lg:col-span-5"
          >
            <h1 className="text-display text-balance font-semibold text-ink">
              Galimberti, Emilio Andrés
            </h1>
            <p className="mt-4 text-base text-balance text-ink-muted sm:text-xl">
              Estudiante de Ingeniería en Sistemas
            </p>
          </div>
        </div>
      </div>

      {/* Indicador de scroll discreto y puramente visual: no es enlace ni anchor,
          porque todavía no hay sección a la que apuntar (F021/F022). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-7 left-1/2 hidden h-10 w-px -translate-x-1/2 bg-(--color-line-strong) md:block"
      />
    </section>
  )
}
