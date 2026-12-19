import { Link, useLoaderData } from 'react-router'
import { paths } from '../app/paths'
import type { ArticleLoaderData } from '../app/routes'
import { Page } from '../components/layout/Page'
import { getArticleBySlug } from '../lib/articles'
import type { ArticleSection } from '../lib/content-schema'
import { useDocumentTitle } from '../lib/use-document-title'
import { NotFound } from './NotFound'

const SECTION_LABELS: Record<ArticleSection, string> = {
  raiz: 'Raíces',
  tronco: 'Tronco',
  fruto: 'Frutos',
}

/**
 * Vista de artículo MDX prerenderizado (F012).
 *
 * Carga el contenido compilado por `@mdx-js/rollup` a partir del `slug` validado
 * por `articleLoader` en `src/app/routes.ts`. El layout definitivo de dos
 * columnas con panel visual sticky llega en F013 y F014; acá se entrega HTML
 * semántico, legible y navegable sin esperar JavaScript.
 */
export function Article() {
  const { slug } = useLoaderData<ArticleLoaderData>()
  if (!slug) {
    return <NotFound />
  }

  return <ArticleView slug={slug} />
}

function ArticleView({ slug }: { slug: string }) {
  const article = getArticleBySlug(slug)
  useDocumentTitle(article?.frontmatter.title ?? 'Artículo')

  if (!article) {
    return <NotFound />
  }

  const { frontmatter, Content } = article

  return (
    <Page>
      <article className="flex flex-col gap-6">
        <header className="flex flex-col gap-3 border-b border-line pb-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tracking-label text-ink-faint">
            <span>{SECTION_LABELS[frontmatter.section]}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={frontmatter.date}>{frontmatter.date}</time>
            {frontmatter.isPlaceholder ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-brand">Prototipo</span>
              </>
            ) : null}
          </div>

          <h1 className="max-w-[28ch] break-words text-3xl font-semibold text-balance text-ink">
            {frontmatter.title}
          </h1>

          <p className="max-w-(--measure-prose) text-lg text-ink-muted">{frontmatter.summary}</p>

          {frontmatter.isPlaceholder && frontmatter.placeholderNote ? (
            <p className="max-w-(--measure-prose) border-l-2 border-brand pl-4 font-mono text-xs tracking-label text-ink-faint">
              {frontmatter.placeholderNote}
            </p>
          ) : null}
        </header>

        <div className="flex max-w-(--measure-prose) flex-col gap-4 text-base text-ink-muted [&_blockquote]:border-l-2 [&_blockquote]:border-line-strong [&_blockquote]:pl-4 [&_blockquote]:text-ink [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-ink [&_strong]:font-semibold [&_strong]:text-ink">
          <Content />
        </div>
      </article>

      <div className="mt-8 border-t border-line pt-6">
        <Link to={paths.home} className="text-base">
          Volver a la home
        </Link>
      </div>
    </Page>
  )
}
