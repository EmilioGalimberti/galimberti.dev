import { getInitialArticleVisual } from '../../lib/article-layout'
import type { ArticleFrontmatter } from '../../lib/content-schema'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Bloque 1 — Portada editorial integrada de apertura del artículo (F013, D022).
 *
 * - Lienzo unificado sobre `--color-canvas` sin muro vertical divisorio, con
 *   protagonismo visual equilibrado (~50/50) entre el bloque editorial y la
 *   escena animada de valores:
 *   - El título `<h1>`, resumen (`summary`) y enlace `#cuerpo-articulo` se
 *     alinean al eje centrado del sitio (`max-w-(--page-max)`, alineado con
 *     `SiteHeader`) con escala tipográfica protagonista.
 *   - El video animado en bucle infinito se integra desde la derecha con
 *     `mix-blend-mode: lighten` y difuminación en sus bordes, dejando nítidos
 *     tanto la tipografía a la izquierda como «BE KIND» y la Tierra a la derecha.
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
      <div className="relative flex h-full min-w-0 flex-col lg:block">
        <div className="relative z-20 mx-auto flex h-full w-full max-w-(--page-max) min-w-0 flex-col justify-start px-(--page-gutter) pt-8 pb-6 sm:pt-10 sm:pb-8 lg:pt-20 lg:pb-12">
          <div className="mx-auto flex w-full max-w-(--measure-prose) min-w-0 flex-col items-start gap-5 lg:mx-0 lg:w-[43%] lg:max-w-[27.5rem] xl:w-[44%] xl:max-w-[27.5rem]">
            <h1 className="m-0 w-full break-words text-[clamp(2rem,1.45rem+1.95vw,3rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-ink">
              {frontmatter.title}
            </h1>

            <p className="m-0 w-full text-base leading-[1.65] break-words text-ink-muted sm:text-lg lg:text-[1.125rem] lg:leading-[1.6]">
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

        <div className="relative z-0 min-h-0 min-w-0 w-full lg:pointer-events-none lg:absolute lg:inset-y-0 lg:right-0 lg:w-[58%] xl:w-[56%] 2xl:w-[55%]">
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
