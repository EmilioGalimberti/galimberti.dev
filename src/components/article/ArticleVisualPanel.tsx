import {
  buildArticleVisualMap,
  getInitialArticleVisual,
  resolveVisualSectionTitle,
} from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'
import type { ArticleHeading } from '../../lib/rehype-heading-ids'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Columna visual sticky para desktop (F013) y base estática de F014.
 *
 * Solo se muestra desde `lg` (1024px) para que el texto de lectura mantenga
 * 65–75 caracteres cómodos y mobile/tablet conserven una única columna sin
 * sticky lateral (`docs/decisions/D008-article-layout.md`).
 *
 * Sin JavaScript muestra el visual inicial del artículo junto al índice de
 * encabezados navegable por teclado y anclas `#id`. En F014 recibirá
 * `activeSectionId` reactivo sin cambiar la estructura del layout.
 */
export type ArticleVisualPanelProps = {
  visuals: readonly ArticleVisual[]
  headings: readonly ArticleHeading[]
  activeSectionId?: string
}

export function ArticleVisualPanel({
  visuals,
  headings,
  activeSectionId,
}: ArticleVisualPanelProps) {
  const activeVisual = getInitialArticleVisual(visuals, activeSectionId)
  const visualBySectionId = buildArticleVisualMap(visuals)
  const activeIndex = activeVisual
    ? visuals.findIndex((visual) => visual.sectionId === activeVisual.sectionId)
    : -1

  if (!activeVisual && headings.length === 0) {
    return null
  }

  return (
    <aside
      aria-label="Panel visual y secciones del artículo"
      data-article-visual-panel="desktop"
      className="hidden min-w-0 lg:block"
    >
      <div className="flex flex-col gap-6 lg:sticky lg:top-8">
        {activeVisual ? (
          <ArticleVisualCard
            visual={activeVisual}
            sectionTitle={resolveVisualSectionTitle(activeVisual, headings)}
            variant="sidebar"
            index={activeIndex >= 0 ? activeIndex : undefined}
            total={visuals.length}
          />
        ) : null}

        {headings.length > 0 ? (
          <nav
            aria-labelledby="article-toc-desktop"
            className="flex flex-col gap-3 border-t border-line pt-5"
          >
            <p
              id="article-toc-desktop"
              className="m-0 font-mono text-xs tracking-label text-ink-faint"
            >
              En este artículo
            </p>
            <ol className="m-0 flex list-none flex-col gap-1 p-0">
              {headings.map((heading) => {
                const hasVisual = visualBySectionId.has(heading.id)
                const isActive = activeVisual?.sectionId === heading.id

                return (
                  <li key={heading.id} className={heading.depth === 3 ? 'pl-3' : undefined}>
                    <a
                      href={`#${heading.id}`}
                      aria-current={isActive ? 'location' : undefined}
                      className={[
                        'group flex items-baseline gap-2.5 rounded-xs py-1.5 text-sm leading-[1.45] no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-ink',
                        isActive ? 'font-medium text-ink' : 'text-ink-faint',
                      ].join(' ')}
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                          isActive
                            ? 'bg-brand'
                            : hasVisual
                              ? 'bg-line-strong group-hover:bg-brand'
                              : 'bg-line group-hover:bg-line-strong',
                        ].join(' ')}
                      />
                      <span className="min-w-0 break-words">{heading.text}</span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </nav>
        ) : null}
      </div>
    </aside>
  )
}
