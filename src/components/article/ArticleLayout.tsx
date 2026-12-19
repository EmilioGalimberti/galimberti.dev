import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { ARTICLE_SECTION_LABELS, formatArticleDate } from '../../lib/article-layout'
import type { LoadedArticle } from '../../lib/articles'
import { Page } from '../layout/Page'
import { ArticleMdxContent } from './ArticleMdxContent'
import { ArticleVisualPanel } from './ArticleVisualPanel'

/**
 * Layout responsive de artículos (F013, `docs/decisions/D008-article-layout.md`).
 *
 * - Encabezado a ancho editorial con categoría del árbol, fecha, título `h1`,
 *   resumen, etiquetas y aviso explícito cuando el artículo es prototipo.
 * - Desktop (`>= lg`, 1024px): dos columnas — lectura de ~65–75 caracteres
 *   (`--measure-prose`) a la izquierda y columna visual sticky a la derecha.
 * - Tablet y mobile (`< lg`): una sola columna sin sticky lateral, con cada
 *   visual integrado junto a su sección e índice nativo `<details>` sin JS.
 */
export type ArticleLayoutProps = {
  article: LoadedArticle
  activeSectionId?: string
}

export function ArticleLayout({ article, activeSectionId }: ArticleLayoutProps) {
  const { frontmatter, headings, Content } = article
  const sectionLabel = ARTICLE_SECTION_LABELS[frontmatter.section]
  const formattedDate = formatArticleDate(frontmatter.date)

  return (
    <Page padding="compact">
      <article className="flex min-w-0 flex-col">
        <header className="flex min-w-0 flex-col gap-5 border-b border-line pb-8 lg:pb-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs tracking-label text-ink-faint">
            <span className="rounded-xs border border-line-strong bg-tint/60 px-2 py-0.5 text-ink">
              {sectionLabel}
            </span>
            <time dateTime={frontmatter.date} className="tabular-nums">
              {formattedDate}
            </time>
            {frontmatter.isPlaceholder && !frontmatter.placeholderNote ? (
              <span className="text-brand">Prototipo</span>
            ) : null}
          </div>

          <h1 className="m-0 max-w-[40rem] break-words text-[clamp(1.75rem,1.25rem+1.8vw,2.625rem)] leading-[1.12] font-semibold tracking-[-0.025em] text-balance text-ink">
            {frontmatter.title}
          </h1>

          <p className="m-0 max-w-[40rem] text-lg leading-[1.55] break-words text-ink-muted">
            {frontmatter.summary}
          </p>

          {frontmatter.tags.length > 0 ? (
            <ul
              aria-label="Etiquetas del artículo"
              className="m-0 flex list-none flex-wrap gap-2 p-0"
            >
              {frontmatter.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-xs border border-line bg-surface px-2.5 py-0.5 font-mono text-xs tracking-label text-ink-faint"
                >
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          {frontmatter.isPlaceholder && frontmatter.placeholderNote ? (
            <p className="m-0 max-w-(--measure-prose) text-xs leading-[1.55] text-ink-faint">
              <span className="font-mono text-brand">Prototipo: </span>
              {frontmatter.placeholderNote}
            </p>
          ) : null}
        </header>

        {headings.length >= 2 ? (
          <details
            data-article-toc="mobile"
            className="group mt-6 max-w-(--measure-prose) rounded-md border border-line bg-surface lg:hidden"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 font-mono text-xs tracking-label text-ink-faint select-none hover:text-ink [&::-webkit-details-marker]:hidden">
              <span>En este artículo ({headings.length} secciones)</span>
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
                className="shrink-0 text-ink-faint transition-transform duration-(--duration-fast) ease-(--ease-out) group-open:rotate-180"
              >
                <path d="M4 6l4 4 4-4" />
              </svg>
            </summary>
            <nav aria-label="Secciones del artículo" className="border-t border-line px-4 py-3">
              <ol className="m-0 flex list-none flex-col gap-1 p-0">
                {headings.map((heading) => (
                  <li key={heading.id} className={heading.depth === 3 ? 'pl-3' : undefined}>
                    <a
                      href={`#${heading.id}`}
                      className="inline-flex min-h-11 items-center text-sm text-ink-muted no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-brand"
                    >
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </details>
        ) : null}

        <div
          data-article-grid
          className="mt-8 grid min-w-0 grid-cols-1 gap-10 lg:mt-10 lg:grid-cols-[minmax(0,var(--measure-prose))_minmax(17rem,23.5rem)] lg:justify-between lg:gap-x-12 xl:gap-x-16"
        >
          <ArticleMdxContent Content={Content} visuals={frontmatter.visuals} headings={headings} />
          <ArticleVisualPanel
            visuals={frontmatter.visuals}
            headings={headings}
            activeSectionId={activeSectionId}
          />
        </div>

        <footer className="mt-12 border-t border-line pt-6">
          <Link
            to={paths.home}
            className="inline-flex min-h-11 items-center text-base transition-[color] duration-(--duration-fast) ease-(--ease-out)"
          >
            Volver a la home
          </Link>
        </footer>
      </article>
    </Page>
  )
}
