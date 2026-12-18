import { useEffect, useRef, type CSSProperties } from 'react'
import {
  heroCursorFaceMask,
  heroHalftone,
  heroHalftoneAnchor,
  heroHalftoneBuckets,
  heroHalftoneMask,
} from '../lib/halftone'
import { attachHeroCursor } from '../lib/halftone-cursor'
import { heroBuckets, heroImgAttrs, heroSrcset } from '../lib/hero'

/**
 * Hero del primer viewport (F007 + F008 + F009).
 *
 * Composición: fotografía de borde a borde, tratamiento, semitono estático con
 * hueco sobre el rostro y nombre/rol anclados abajo a la izquierda del encuadre
 * pero **alineados a la derecha**, terminando antes de que empiece el sujeto
 * (D020). En F009 se suma un campo halftone dinámico de puntos variables con
 * estela de velocidad y onda al click, fuera del ciclo de render de React
 * (`attachHeroCursor`), desactivado en touch y con `prefers-reduced-motion`.
 *
 * El contenido inicial llega por HTML y CSS — sin depender de JS ni GSAP.
 */

const formats = ['avif', 'webp'] as const

/** Descripción de la fotografía real; no agrega datos que no se vean en ella. */
const alt =
  'Emilio, con lentes y buzo azul oscuro, sentado en un sillón gris frente a una ventana alta con la ciudad al fondo, mirando la notebook que tiene sobre las piernas'

export function Hero() {
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const layers = Array.from(
      hero.querySelectorAll<HTMLElement>('[data-hero-halftone], [data-hero-cursor-field]'),
    )
    return attachHeroCursor(hero, layers)
  }, [])

  return (
    <section
      ref={heroRef}
      data-hero
      className="relative isolate flex min-h-[calc(100dvh_-_var(--shell-header))] flex-col justify-end overflow-hidden"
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

      {/* Pisa la foto para que la tinta llegue a AA. Decorativo y fuera del
          árbol de accesibilidad; su geometría está acotada por el rostro. */}
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0" />

      {/* Semitono estático (F008). Una capa por bucket declarada con la misma
          condición `media` que los `<source>`: solo la que calza pinta, y con
          puntero fino activo abre una ventana radial sobre el cielo. */}
      {heroHalftoneBuckets.map((bucket) => {
        const geometry = heroHalftone[bucket.id]
        const mask = heroHalftoneMask(bucket)
        const anchor = heroHalftoneAnchor(bucket)

        return (
          <div
            key={bucket.id}
            data-hero-halftone=""
            data-hero-bucket={bucket.id}
            aria-hidden="true"
            className="hero-halftone pointer-events-none absolute inset-0"
            style={
              {
                '--hero-dot-pitch': `${geometry.pitch}px`,
                '--hero-dot-radius': `${geometry.radius}px`,
                '--hero-cursor-radius': `${geometry.cursorRadius}px`,
                '--hero-halftone-opacity': String(geometry.opacity),
                '--hero-halftone-opacity-coarse': String(geometry.opacityCoarse),
                '--hero-halftone-mask': mask,
                '--hero-halftone-mask-position': anchor,
              } as CSSProperties
            }
          />
        )
      })}

      {/* Campo halftone reactivo al puntero fino (F009): puntos circulares de
          tamaño variable generados por contraste CSS + retícula cónica, tintados
          con `--color-brand` y mezclados con `screen` sobre toda la escena. La
          máscara SVG protege el rostro y desvanece el borde inferior detrás de
          la tipografía. En reposo, touch o reduced motion queda `display: none`. */}
      {heroHalftoneBuckets.map((bucket) => {
        const geometry = heroHalftone[bucket.id]
        const anchor = heroHalftoneAnchor(bucket)

        return (
          <div
            key={`cursor-${bucket.id}`}
            data-hero-cursor-field=""
            data-hero-bucket={bucket.id}
            aria-hidden="true"
            className="hero-cursor-field pointer-events-none absolute inset-0"
            style={
              {
                '--hero-field-pitch': `${geometry.fieldPitch}px`,
                '--hero-cursor-radius': `${geometry.cursorRadius}px`,
                '--hero-cursor-face-mask': heroCursorFaceMask(bucket),
                '--hero-halftone-mask-position': anchor,
              } as CSSProperties
            }
          >
            <div className="hero-cursor-threshold">
              <div className="hero-cursor-light" />
              <div className="hero-cursor-dots" />
            </div>
            <div className="hero-cursor-tint" />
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
