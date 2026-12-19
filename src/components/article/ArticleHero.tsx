import { ARTICLE_SECTION_LABELS, getInitialArticleVisual } from '../../lib/article-layout'
import type { ArticleFrontmatter } from '../../lib/content-schema'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Bloque 1 — Portada split de apertura del artículo (F013, D022).
 *
 * - Izquierda: categoría/sección, título `<h1>`, resumen (`summary`) y una
 *   invitación sutil con ancla real `#cuerpo-articulo` hacia la lectura.
 * - Derecha: visual de valores en gran formato con proporción vertical cuidada.
 * - Altura calibrada en desktop (`clamp(22.5rem, 60dvh, 36rem)` en el visual)
 *   para mantener protagonismo visual y, a la vez, dejar asomar el inicio de
 *   la estructura de lectura inferior en el primer viewport (evita *false floor*).
 * - En tablet y mobile (`< lg`), apila limpiamente en una columna sin sticky.
 */
export type ArticleHeroProps = {
  frontmatter: ArticleFrontmatter
}

export function ArticleHero({ frontmatter }: ArticleHeroProps) {
  const sectionLabel = ARTICLE_SECTION_LABELS[frontmatter.section]
  const heroVisual = getInitialArticleVisual(frontmatter.visuals)

  return (
    <header
      data-article-hero
      className="mx-auto w-full max-w-(--page-max) px-(--page-gutter) pt-6 pb-8 sm:pt-8 sm:pb-10 lg:py-9"
    >
      <div className="mx-auto grid min-w-0 max-w-(--measure-prose) grid-cols-1 items-start gap-8 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12 xl:gap-16">
        <div className="flex min-w-0 flex-col items-start gap-5 lg:pt-14">
          <p className="m-0 font-mono text-xs tracking-label text-brand">{sectionLabel}</p>

          <h1 className="m-0 max-w-[34rem] break-words text-[clamp(1.875rem,1.35rem+1.8vw,2.75rem)] leading-[1.08] font-medium tracking-[-0.03em] text-balance text-ink">
            {frontmatter.title}
          </h1>

          <p className="m-0 max-w-[38rem] text-base leading-[1.65] break-words text-ink-muted sm:text-lg sm:leading-[1.6]">
            {frontmatter.summary}
          </p>

          <a
            href="#cuerpo-articulo"
            className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm text-ink-faint no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-ink"
          >
            <span>Leer el artículo</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              width={14}
              height={14}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="M8 3.5v9m0 0-3.5-3.5M8 12.5l3.5-3.5" />
            </svg>
          </a>
        </div>

        <div className="flex min-w-0 justify-center lg:justify-end">
          <ArticleVisualCard visual={heroVisual} variant="hero" />
        </div>
      </div>
    </header>
  )
}
