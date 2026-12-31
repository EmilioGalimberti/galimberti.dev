import type { ComponentPropsWithoutRef } from 'react'
import { Link, useInRouterContext } from 'react-router'
import type { FeaturedProjectItem } from '../../lib/home-sections'
import type { HomeSectionFixture } from '../../lib/prototype-content'
import { TreeBandGlyph } from '../tree/TreeBandGlyph'

/**
 * Sección `#proyectos` de la home (F021, D024).
 *
 * Índice directo y escaneable para RR. HH. con los casos de estudio de la
 * banda `fruto`, reutilizando exactamente los mismos datos del árbol y MDX
 * sin duplicar copy ni intercalar párrafos introductorios redundantes.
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
  const headingId = `${section.id}-heading`
  const countLabel =
    projects.length === 1 ? '1 caso de estudio' : `${projects.length} casos de estudio`

  return (
    <section
      id={section.id}
      data-home-section={section.id}
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col border-t border-line pt-12 scroll-mt-8 sm:pt-16 sm:scroll-mt-10"
    >
      <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-4">
          <h2
            id={headingId}
            className="m-0 break-words text-2xl font-medium tracking-tight text-balance text-ink sm:text-3xl"
          >
            {section.title}
          </h2>

          <p className="m-0 inline-flex items-center gap-2 font-mono text-xs tracking-label text-ink-faint tabular-nums">
            <TreeBandGlyph section="fruto" className="h-3.5 w-3.5 shrink-0" />
            <span>{countLabel}</span>
          </p>
        </div>

        <div className="flex min-w-0 flex-col lg:col-span-8">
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
                    className="group flex min-h-11 min-w-0 flex-col gap-3 rounded-(--radius-sm) px-0 py-6 text-ink no-underline touch-manipulation transition-[background-color,color] duration-(--duration-fast) ease-(--ease-out) hover:bg-surface/85 active:bg-surface sm:-mx-3 sm:px-3"
                  >
                    <h3 className="m-0 max-w-(--measure-prose) min-w-0 break-words text-lg font-medium tracking-tight text-balance text-ink transition-[color] duration-(--duration-fast) ease-(--ease-out) group-hover:text-brand sm:text-xl">
                      {project.title}
                    </h3>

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
                          className="shrink-0 transition-transform duration-(--duration-fast) ease-(--ease-out) group-hover:translate-x-0.5 motion-reduce:transform-none"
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
        </div>
      </div>
    </section>
  )
}
