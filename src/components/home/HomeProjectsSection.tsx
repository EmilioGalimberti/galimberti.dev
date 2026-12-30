import type { ComponentPropsWithoutRef } from 'react'
import { Link, useInRouterContext } from 'react-router'
import type { FeaturedProjectItem } from '../../lib/home-sections'
import type { HomeSectionFixture } from '../../lib/prototype-content'
import { TreeBandGlyph } from '../tree/TreeBandGlyph'
import { HomeSectionShell } from './HomeSectionShell'

/**
 * Sección `#proyectos` de la home (F021).
 *
 * Ofrece un acceso directo y escaneable para RR. HH. a los casos de estudio de
 * la banda `fruto`, reutilizando exactamente los mismos datos del árbol y MDX
 * sin duplicar copy ni hardcodear slugs. Usa una lista editorial separada por
 * líneas finas en lugar de tarjetas SaaS genéricas.
 */
type RouterAwareLinkProps = ComponentPropsWithoutRef<'a'> & {
  href: string
}

function RouterAwareLink({ href, children, ...rest }: RouterAwareLinkProps) {
  const inRouter = useInRouterContext()
  if (inRouter) {
    return (
      <Link to={href} {...rest}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}

export type HomeProjectsSectionProps = {
  section: HomeSectionFixture
  projects: readonly FeaturedProjectItem[]
}

export function HomeProjectsSection({ section, projects }: HomeProjectsSectionProps) {
  const countLabel =
    projects.length === 1 ? '1 caso de estudio' : `${projects.length} casos de estudio`

  const aside = (
    <div className="flex flex-col gap-2 border-t border-line/70 pt-4 text-sm text-ink-muted">
      <p className="m-0 font-mono text-xs tracking-label text-ink-faint tabular-nums">
        {countLabel}
      </p>
      <p className="m-0 max-w-[30ch] leading-relaxed">
        Los mismos casos de estudio que coronan el árbol, reunidos acá para lectura directa.
      </p>
    </div>
  )

  return (
    <HomeSectionShell
      section={section}
      labelGlyph={<TreeBandGlyph section="fruto" className="h-3.5 w-3.5 shrink-0" />}
      aside={aside}
    >
      {projects.length > 0 ? (
        <ul
          data-home-projects-list
          className="m-0 list-none divide-y divide-line border-y border-line p-0"
        >
          {projects.map((project) => (
            <li key={project.id} className="m-0">
              <RouterAwareLink
                href={project.href}
                data-home-project-link={project.id}
                className="group flex min-h-11 min-w-0 flex-col gap-3 rounded-(--radius-sm) px-0 py-6 text-ink no-underline touch-manipulation transition-[background-color,color] duration-(--duration-fast) ease-(--ease-out) hover:bg-surface/85 sm:-mx-3 sm:px-3"
              >
                <div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <h3 className="m-0 min-w-0 flex-1 break-words text-lg font-medium tracking-tight text-balance text-ink transition-[color] duration-(--duration-fast) ease-(--ease-out) group-hover:text-brand sm:text-xl">
                    {project.title}
                  </h3>

                  {project.isPlaceholder ? (
                    <span className="max-w-full min-w-0 break-words font-mono text-xs tracking-label text-ink-faint sm:shrink-0">
                      Ejemplo de prototipo
                    </span>
                  ) : null}
                </div>

                <p className="m-0 max-w-(--measure-prose) break-words text-sm leading-relaxed text-ink-muted sm:text-base">
                  {project.summary}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-1">
                  {project.tags.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {project.tags.map((tag) => (
                        <span
                          key={`${project.id}-${tag}`}
                          className="rounded-(--radius-xs) border border-line bg-surface px-2 py-0.5 font-mono text-xs tracking-label text-ink-faint"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span />
                  )}

                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand transition-[color] duration-(--duration-fast) ease-(--ease-out) group-hover:text-brand-hover">
                    <span>Leer caso de estudio</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      width={14}
                      height={14}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0"
                    >
                      <path d="M3.5 8h9m0 0-3.5-3.5M12.5 8l-3.5 3.5" />
                    </svg>
                  </span>
                </div>
              </RouterAwareLink>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 border-t border-line pt-4 text-sm text-ink-muted">
          Los casos de estudio publicados aparecerán en esta lista en cuanto estén disponibles.
        </p>
      )}
    </HomeSectionShell>
  )
}
