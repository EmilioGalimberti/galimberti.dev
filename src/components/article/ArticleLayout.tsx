import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { getInitialArticleVisual, resolveArticleVisualAsset } from '../../lib/article-layout'
import type { LoadedArticle } from '../../lib/articles'
import { ArticleHero } from './ArticleHero'
import { ArticleMdxContent } from './ArticleMdxContent'
import { ArticleMetaRail } from './ArticleMetaRail'
import { ArticleToc } from './ArticleToc'

/**
 * Layout editorial de artículos en dos bloques naturales (F013, `docs/decisions/D022-article-editorial-layout.md`).
 *
 * - Bloque 1 (`ArticleHero`): portada split de apertura (categoría, `<h1>`,
 *   `summary` e invitación a leer a la izquierda; visual de valores vertical a
 *   la derecha), con altura calibrada para dejar asomar el inicio del bloque
 *   inferior en el primer viewport desktop y evitar un falso final (*false floor*).
 * - Bloque 2 (`#cuerpo-articulo`): cuerpo editorial de tres columnas en desktop
 *   (índice numerado sticky a la izquierda, lectura centrada de ~65–75 caracteres
 *   al centro y ficha de metadatos sticky + espacio contextual F014 a la derecha).
 *   En tablet y mobile (`< lg`), fluye en una sola columna sin sticky lateral.
 */
export type ArticleLayoutProps = {
  article: LoadedArticle
  activeSectionId?: string
}

export function ArticleLayout({ article, activeSectionId }: ArticleLayoutProps) {
  const { frontmatter, headings, Content } = article
  const heroAsset = resolveArticleVisualAsset(getInitialArticleVisual(frontmatter.visuals))

  return (
    <article className="flex min-w-0 flex-1 flex-col">
      <ArticleHero frontmatter={frontmatter} />

      <div
        id="cuerpo-articulo"
        data-article-body
        className="w-full scroll-mt-6 border-t border-line/70"
      >
        <div className="mx-auto w-full max-w-(--page-max) px-(--page-gutter) pt-10 pb-20 sm:pt-12 lg:pt-14 lg:pb-24">
          <ArticleToc headings={headings} variant="mobile" activeSectionId={activeSectionId} />

          <div
            data-article-body-grid
            className="grid min-w-0 grid-cols-1 lg:grid-cols-[minmax(10.5rem,1fr)_minmax(0,var(--measure-prose))_minmax(10.5rem,1fr)] lg:gap-x-8 xl:gap-x-12"
          >
            <ArticleToc headings={headings} variant="desktop" activeSectionId={activeSectionId} />

            <div
              data-article-column="reading"
              className="mx-auto flex w-full max-w-(--measure-prose) min-w-0 flex-col"
            >
              <ArticleMdxContent
                Content={Content}
                visuals={frontmatter.visuals}
                excludeVisualSource={heroAsset.src}
              />

              <ArticleMetaRail
                frontmatter={frontmatter}
                headings={headings}
                variant="mobile"
                activeSectionId={activeSectionId}
              />

              <footer className="mt-4 pt-2 lg:mt-12 lg:border-t lg:border-line/70 lg:pt-6">
                <Link
                  to={paths.home}
                  className="inline-flex min-h-11 items-center text-sm text-ink-faint no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-brand"
                >
                  Volver a la home
                </Link>
              </footer>
            </div>

            <ArticleMetaRail
              frontmatter={frontmatter}
              headings={headings}
              variant="desktop"
              activeSectionId={activeSectionId}
            />
          </div>
        </div>
      </div>
    </article>
  )
}
