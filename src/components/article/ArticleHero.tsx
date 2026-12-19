import { getInitialArticleVisual } from '../../lib/article-layout'
import type { ArticleFrontmatter } from '../../lib/content-schema'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Bloque 1 — Portada editorial integrada de apertura del artículo (F013, D022).
 *
 * - Lienzo unificado sobre `--color-canvas` sin muro vertical divisorio: el
 *   video animado de valores se integra a sangre desde la derecha y se difumina
 *   suavemente hacia el fondo oscuro antes de llegar al bloque de texto,
 *   manteniendo nítidos tanto el título y resumen a la izquierda como el texto
 *   «BE KIND» y la escena planetaria a la derecha.
 * - Altura calibrada en desktop (`lg:h-[clamp(26rem,68dvh,40rem)]`) para dejar
 *   asomar el inicio del bloque de lectura inferior en el primer viewport y
 *   evitar un falso final (*false floor*).
 * - En tablet y mobile (`< lg`), apila en una sola columna sin sticky lateral,
 *   con el video panorámico 16:9 fundido arriba y abajo a ancho completo.
 */
export type ArticleHeroProps = {
  frontmatter: ArticleFrontmatter
}

export function ArticleHero({ frontmatter }: ArticleHeroProps) {
  const heroVisual = getInitialArticleVisual(frontmatter.visuals)

  return (
    <header
      data-article-hero
      className="relative isolate w-full overflow-hidden border-t border-line/60 bg-canvas lg:h-[clamp(26rem,68dvh,40rem)]"
    >
      <div className="relative flex h-full min-w-0 flex-col lg:flex-row">
        <div className="relative z-20 flex min-w-0 flex-col justify-start px-(--page-gutter) pt-8 pb-6 sm:pt-10 sm:pb-8 lg:w-[44%] lg:px-8 lg:pt-16 lg:pb-12 xl:w-[42%] xl:px-14 xl:pt-20">
          <div className="mx-auto flex w-full max-w-(--measure-prose) min-w-0 flex-col items-start gap-5 lg:mx-0 lg:max-w-[29rem] xl:max-w-[30rem]">
            <h1 className="m-0 max-w-[29rem] break-words text-[clamp(1.875rem,1.35rem+1.8vw,2.75rem)] leading-[1.08] font-medium tracking-[-0.03em] text-balance text-ink">
              {frontmatter.title}
            </h1>

            <p className="m-0 max-w-[29rem] text-base leading-[1.65] break-words text-ink-muted sm:text-lg sm:leading-[1.6]">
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

        <div className="relative z-0 min-h-0 min-w-0 w-full lg:pointer-events-none lg:absolute lg:inset-y-0 lg:right-0 lg:w-[64%] xl:w-[63%]">
          <ArticleVisualCard visual={heroVisual} variant="hero" />
        </div>

        <div
          aria-hidden="true"
          data-article-hero-scrim
          className="article-hero-scrim pointer-events-none absolute inset-0 z-10 hidden lg:block"
        />
      </div>
    </header>
  )
}
