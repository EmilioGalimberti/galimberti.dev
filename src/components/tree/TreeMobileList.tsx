import { useId, type ComponentPropsWithoutRef } from 'react'
import { Link, useInRouterContext } from 'react-router'
import { formatArticleCountLabel, getMobileSectionAnchorId } from '../../lib/tree-mobile'
import type { ResolvedTree } from '../../lib/tree-schema'
import { TreeBandGlyph } from './TreeBandGlyph'

/**
 * Lista equivalente mobile agrupada por raíces, tronco y frutos (F018).
 *
 * - Consume directamente `tree.sections` (`src/lib/tree.ts`) sin duplicar ni
 *   redefinir texto editorial: garantiza paridad exacta de destinos, títulos y
 *   resúmenes con el árbol SVG desktop.
 * - Muestra todos los títulos y resúmenes completos sin exigir hover ni
 *   previews flotantes que puedan recortarse en 320px.
 * - Usa enlaces reales (`<Link>` en SPA y `<a href>` en HTML prerenderizado
 *   sin JS) con targets táctiles amplios que abren el artículo en un solo tap.
 */

type MobileArticleLinkProps = ComponentPropsWithoutRef<'a'> & {
  href: string
}

function RouterAwareArticleLink({ href, children, ...rest }: MobileArticleLinkProps) {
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

export type TreeMobileListProps = {
  tree: ResolvedTree
  /** Nivel semántico de cada grupo (`3` por defecto, `4` dentro de `#trayectoria`). */
  headingLevel?: 3 | 4
}

export function TreeMobileList({ tree, headingLevel = 3 }: TreeMobileListProps) {
  const instanceId = useId()
  const GroupHeadingTag = headingLevel === 4 ? 'h4' : 'h3'

  return (
    <div data-tree-mobile-list className="flex flex-col gap-7">
      {tree.sections.map((group) => {
        const anchorId = getMobileSectionAnchorId(group.section)
        const headingId = `${instanceId}-${anchorId}-heading`

        return (
          <section
            key={group.section}
            id={anchorId}
            data-tree-mobile-group={group.section}
            aria-labelledby={headingId}
            className="tree-mobile-group flex flex-col gap-3 scroll-mt-6"
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <GroupHeadingTag
                  id={headingId}
                  className="m-0 flex items-center gap-2 text-lg font-medium tracking-tight text-ink"
                >
                  <TreeBandGlyph section={group.section} />
                  <span>{group.label}</span>
                </GroupHeadingTag>
                <span className="font-mono text-xs tracking-label text-ink-faint tabular-nums">
                  {formatArticleCountLabel(group.nodes.length)}
                </span>
              </div>

              {group.headline ? (
                <p className="m-0 text-sm leading-relaxed text-ink-muted">{group.headline}</p>
              ) : null}
            </div>

            <ol
              data-tree-mobile-section-list={group.section}
              className="tree-mobile-items m-0 flex list-none flex-col p-0"
            >
              {group.nodes.map((node) => {
                const titleId = `${instanceId}-title-${node.id}`
                const summaryId = `${instanceId}-summary-${node.id}`

                return (
                  <li key={node.id} className="min-w-0">
                    <RouterAwareArticleLink
                      href={node.href}
                      data-tree-mobile-link={node.id}
                      data-tree-mobile-section={node.section}
                      aria-labelledby={titleId}
                      aria-describedby={summaryId}
                      className="tree-mobile-item"
                    >
                      <span className="tree-mobile-item__header">
                        <span id={titleId} className="tree-mobile-item__title">
                          {node.title}
                        </span>
                        <svg
                          viewBox="0 0 16 16"
                          width={15}
                          height={15}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          focusable="false"
                          className="tree-mobile-item__chevron"
                        >
                          <path d="M6 3.5 10.5 8 6 12.5" />
                        </svg>
                      </span>

                      <span id={summaryId} className="tree-mobile-item__summary">
                        {node.summary}
                      </span>

                      {node.isPlaceholder ? (
                        <span className="tree-mobile-item__meta">
                          <span className="tree-mobile-item__badge">Prototipo</span>
                        </span>
                      ) : null}
                    </RouterAwareArticleLink>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
