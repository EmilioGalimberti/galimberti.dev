import { Link } from 'react-router'
import { paths } from '../../app/paths'
import type { LoadedArticle } from '../../lib/articles'
import { ArticleMdxContent } from './ArticleMdxContent'
import { ArticleVisualPanel } from './ArticleVisualPanel'

/**
 * Layout responsive minimalista de artículos (F013, `docs/decisions/D008-article-layout.md`).
 *
 * - Desktop (`>= lg`, 1024px): pantalla dividida 50 / 50 a ancho completo.
 *   Izquierda: únicamente título `<h1>` y texto de lectura (~65–75 caracteres
 *   con `--measure-prose`) en composición limpia y aireada.
 *   Derecha: imagen de valores sticky ocupando exactamente la mitad derecha
 *   del viewport (`50%` × `100dvh`), sin tarjetas ni etiquetas encima.
 * - Tablet y mobile (`< lg`): una sola columna sin sticky lateral, con el
 *   visual integrado de forma limpia junto a su sección.
 */
export type ArticleLayoutProps = {
  article: LoadedArticle
  activeSectionId?: string
}

export function ArticleLayout({ article, activeSectionId }: ArticleLayoutProps) {
  const { frontmatter, Content } = article

  return (
    <article className="flex min-w-0 flex-1 flex-col border-t border-line/60">
      <div data-article-grid className="grid w-full min-w-0 flex-1 grid-cols-1 lg:grid-cols-2">
        <div
          data-article-column="reading"
          className="min-w-0 px-(--page-gutter) pt-12 pb-16 sm:pt-16 sm:pb-20 lg:px-10 lg:pt-20 lg:pb-28 xl:px-14"
        >
          <div className="mx-auto flex w-full max-w-(--measure-prose) min-w-0 flex-col">
            <header className="min-w-0 pb-10 sm:pb-12">
              <h1 className="m-0 break-words text-[clamp(2rem,1.45rem+1.8vw,2.75rem)] leading-[1.08] font-medium tracking-[-0.03em] text-balance text-ink">
                {frontmatter.title}
              </h1>
            </header>

            <ArticleMdxContent Content={Content} visuals={frontmatter.visuals} />

            <footer className="mt-16 border-t border-line/60 pt-8">
              <Link
                to={paths.home}
                className="inline-flex min-h-11 items-center text-sm text-ink-faint no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-brand"
              >
                Volver a la home
              </Link>
            </footer>
          </div>
        </div>

        <ArticleVisualPanel visuals={frontmatter.visuals} activeSectionId={activeSectionId} />
      </div>
    </article>
  )
}
