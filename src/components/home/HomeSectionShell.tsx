import type { ReactNode } from 'react'
import { HOME_SECTION_NAV_LABELS } from '../../lib/home-sections'
import type { HomeSectionFixture } from '../../lib/prototype-content'

/**
 * Retícula editorial compartida para las secciones principales de la home (F021, D024).
 *
 * - Asigna el `id` canónico (`trayectoria`, `proyectos`, `sobre-mi`, `contacto`)
 *   con `scroll-margin-top` para que el salto por anchor aterrice con aire.
 * - Separa cada sección con una línea hairline (`border-line`) y espacio
 *   negativo generoso sobre `--color-canvas`, sin cajas ni sombras decorativas.
 * - Nunca muestra badges ni aclaraciones de prototipo en la interfaz visible.
 */
export type HomeSectionShellProps = {
  section: HomeSectionFixture
  /** Glifo o marca visual opcional junto al rótulo del carril izquierdo. */
  labelGlyph?: ReactNode
  /** Bloque complementario en el carril izquierdo (ej. ficha de datos en Sobre mí). */
  aside?: ReactNode
  /** Contenido interactivo o editorial debajo de los párrafos en la columna derecha. */
  children?: ReactNode
  /** Bloque a ancho completo debajo del encabezado (ej. `NarrativeTree` en Trayectoria). */
  below?: ReactNode
}

export function HomeSectionShell({
  section,
  labelGlyph,
  aside,
  children,
  below,
}: HomeSectionShellProps) {
  const headingId = `${section.id}-heading`
  const navLabel = HOME_SECTION_NAV_LABELS[section.id]

  return (
    <section
      id={section.id}
      data-home-section={section.id}
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-10 border-t border-line pt-12 scroll-mt-8 sm:gap-12 sm:pt-16 sm:scroll-mt-10"
    >
      <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs tracking-label text-ink-faint">
            {labelGlyph}
            <span>{navLabel}</span>
          </span>

          {aside ? <div className="min-w-0">{aside}</div> : null}
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          <div
            data-home-section-prose
            className="flex max-w-(--measure-prose) min-w-0 flex-col gap-4"
          >
            <h2
              id={headingId}
              className="m-0 break-words text-2xl font-medium tracking-tight text-balance text-ink sm:text-3xl"
            >
              {section.title}
            </h2>

            <p className="m-0 break-words text-base leading-relaxed text-ink-muted sm:text-lg">
              {section.summary}
            </p>

            {section.paragraphs.length > 0 ? (
              <div className="flex min-w-0 flex-col gap-3.5 text-base leading-relaxed text-ink-muted">
                {section.paragraphs.map((paragraph, index) => (
                  <p key={`${section.id}-p-${index}`} className="m-0 break-words">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : null}
          </div>

          {children ? <div className="min-w-0">{children}</div> : null}
        </div>
      </div>

      {below ? <div className="min-w-0">{below}</div> : null}
    </section>
  )
}
