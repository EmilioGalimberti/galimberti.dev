import {
  heroHalftone,
  heroHalftoneAnchor,
  heroHalftoneBuckets,
  heroHalftoneMask,
} from '../lib/halftone'
import { heroBuckets, heroImgAttrs, heroSrcset } from '../lib/hero'
import type { CSSProperties } from 'react'

/**
 * Hero estático del primer viewport (F007).
 *
 * Composición: fotografía de borde a borde, tratamiento y nombre/rol anclados
 * abajo a la izquierda del encuadre pero **alineados a la derecha**, terminando
 * antes de que empiece el sujeto. Es la resolución del choque entre «Texto hacia
 * la derecha» y «No tapar el rostro» de `docs/HERO.md`: en esta foto el rostro
 * vive en x 63–74%, así que ningún recorte lo mueve a la izquierda sin cortar al
 * personaje; el texto se alinea hacia él (D020). Sin efecto de cursor: eso es
 * F008/F009.
 *
 * Todo llega por HTML y CSS — no hay JavaScript ni GSAP acá: el criterio «el
 * contenido aparece sin esperar GSAP» se cumple por construcción.
 */

const formats = ['avif', 'webp'] as const

/** Descripción de la fotografía real; no agrega datos que no se vean en ella. */
const alt =
  'Emilio, con lentes y buzo azul oscuro, sentado en un sillón gris frente a una ventana alta con la ciudad al fondo, mirando la notebook que tiene sobre las piernas'

export function Hero() {
  return (
    <section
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

      {/* Semitono estático (F008). Una capa por bucket, declarada con la misma
          condición `media` que los `<source>`: solo la que calza pinta, así el
          hueco del rostro se expresa en coordenadas del recorte correcto sin
          medir el layout ni depender de JavaScript. Geometría desde la librería,
          apariencia desde hero.css. */}
      {heroHalftoneBuckets.map((bucket) => {
        const geometry = heroHalftone[bucket.id]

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
                '--hero-halftone-opacity': String(geometry.opacity),
                '--hero-halftone-opacity-coarse': String(geometry.opacityCoarse),
                '--hero-halftone-mask': heroHalftoneMask(bucket),
                '--hero-halftone-mask-position': heroHalftoneAnchor(bucket),
              } as CSSProperties
            }
          />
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
