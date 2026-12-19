import {
  ARTICLE_SECTION_LABELS,
  formatArticleDate,
  getInitialArticleVisual,
  resolveVisualSectionTitle,
} from '../../lib/article-layout'
import type { ArticleFrontmatter } from '../../lib/content-schema'
import type { ArticleHeading } from '../../lib/rehype-heading-ids'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Ficha técnica de metadatos del artículo y espacio contextual para F014 (F013, D022).
 *
 * - Desktop (`variant="desktop"`): carril derecho discreto y `sticky` con
 *   separadores finos (`Publicado`, `Sección`, `Temas`) y debajo un espacio
 *   editorial sobrio (`data-article-visual-slot="f014"`) que muestra la
 *   reflexión textual asociada a la sección sin volver a introducir una imagen
 *   que compita con la lectura central.
 * - Mobile/tablet (`variant="mobile"`): versión compacta al cierre del artículo.
 */
export type ArticleMetaRailProps = {
  frontmatter: ArticleFrontmatter
  headings: readonly ArticleHeading[]
  variant: 'desktop' | 'mobile'
  activeSectionId?: string
}

export function ArticleMetaRail({
  frontmatter,
  headings,
  variant,
  activeSectionId,
}: ArticleMetaRailProps) {
  const sectionLabel = ARTICLE_SECTION_LABELS[frontmatter.section]
  const formattedDate = formatArticleDate(frontmatter.date)
  const activeVisual = getInitialArticleVisual(frontmatter.visuals, activeSectionId)

  const metadataList = (
    <dl className="m-0 flex flex-col divide-y divide-line/70 border-b border-line/70">
      <div className="pb-3.5">
        <dt className="font-mono text-xs tracking-label text-ink-faint">Publicado</dt>
        <dd className="m-0 mt-1 text-sm text-ink-muted tabular-nums">
          <time dateTime={frontmatter.date}>{formattedDate}</time>
        </dd>
      </div>

      <div className="py-3.5">
        <dt className="font-mono text-xs tracking-label text-ink-faint">Sección</dt>
        <dd className="m-0 mt-1 text-sm text-ink-muted">{sectionLabel}</dd>
      </div>

      {frontmatter.tags.length > 0 ? (
        <div className="py-3.5">
          <dt className="font-mono text-xs tracking-label text-ink-faint">Temas</dt>
          <dd className="m-0 mt-1.5">
            <ul
              aria-label="Temas del artículo"
              className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-xs text-ink-muted"
            >
              {frontmatter.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
    </dl>
  )

  if (variant === 'mobile') {
    return (
      <section
        aria-label="Ficha del artículo"
        data-article-meta="mobile"
        className="mt-12 border-t border-line/70 pt-6 lg:hidden"
      >
        {metadataList}
      </section>
    )
  }

  return (
    <aside
      aria-label="Ficha del artículo"
      data-article-meta="desktop"
      className="hidden min-w-0 lg:block"
    >
      <div className="lg:sticky lg:top-8">
        {metadataList}

        {activeVisual ? (
          <div data-article-visual-slot="f014" className="mt-5">
            <ArticleVisualCard
              visual={activeVisual}
              sectionTitle={resolveVisualSectionTitle(activeVisual, headings)}
              variant="context"
            />
          </div>
        ) : null}
      </div>
    </aside>
  )
}
