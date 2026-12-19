import { getInitialArticleVisual } from '../../lib/article-layout'
import type { ArticleFrontmatter } from '../../lib/content-schema'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Bloque 1 — Portada split de apertura del artículo (F013, D022).
 *
 * - Izquierda: título `<h1>`, resumen (`summary`) e invitación sutil con ancla
 *   real `#cuerpo-articulo` (sin badge de categoría).
 * - Derecha: visual de valores a sangre en todo el alto de la portada (desde el
 *   borde superior hasta tocar la línea divisoria del artículo abajo), con ancho
 *   proporcionado para respetar su composición vertical sin recortes agresivos.
 * - Altura calibrada en desktop (`lg:h-[clamp(26rem,68dvh,40rem)]`) para dejar
 *   asomar el inicio del bloque de lectura inferior en el primer viewport y
 *   evitar un falso final (*false floor*).
 * - En tablet y mobile (`< lg`), apila limpiamente en una columna sin sticky.
 */
export type ArticleHeroProps = {
  frontmatter: ArticleFrontmatter
}

export function ArticleHero({ frontmatter }: ArticleHeroProps) {
  const heroVisual = getInitialArticleVisual(frontmatter.visuals)

  return (
    <header
      data-article-hero
      className="w-full border-t border-line/60 lg:h-[clamp(26rem,68dvh,40rem)]"
    >
      <div className="grid h-full min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_clamp(21rem,36vw,34rem)]">
        <div className="flex min-w-0 flex-col justify-start px-(--page-gutter) pt-8 pb-8 sm:pt-10 sm:pb-10 lg:px-10 lg:pt-20 lg:pb-12 xl:px-14">
          <div className="mx-auto flex w-full max-w-(--measure-prose) min-w-0 flex-col items-start gap-5 lg:max-w-[38rem]">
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
        </div>

        <div className="flex min-h-0 min-w-0 justify-center px-(--page-gutter) pb-8 sm:pb-10 lg:h-full lg:border-l lg:border-line/60 lg:p-0">
          <ArticleVisualCard visual={heroVisual} variant="hero" />
        </div>
      </div>
    </header>
  )
}
