import { resolveArticleVisualAsset } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'

/**
 * Pieza visual de valores para artículos (F013, D022).
 *
 * - `hero`: visual de valores en gran formato para la portada de apertura, con
 *   proporción vertical (`aspect-[7/10]`) que preserva la ilustración sin
 *   recortes agresivos y declara `width`/`height` exactos para evitar CLS.
 * - `inline`: visual específico de una sección en mobile/tablet (`< lg`).
 * - `context`: nota editorial discreta para el carril derecho sticky, sin
 *   tarjetas ni imagen competidora y lista como hook para F014.
 */
export type ArticleVisualCardProps = {
  visual?: ArticleVisual
  variant: 'hero' | 'inline' | 'context'
  sectionTitle?: string
}

export function ArticleVisualCard({ visual, variant, sectionTitle }: ArticleVisualCardProps) {
  if (variant === 'context') {
    if (!visual) return null

    return (
      <figure
        data-article-visual="context"
        data-visual-section={visual.sectionId}
        className="m-0 flex flex-col gap-1.5"
      >
        {sectionTitle ? (
          <p className="m-0 font-mono text-xs tracking-label text-ink-faint">{sectionTitle}</p>
        ) : null}
        <figcaption className="text-xs leading-[1.65] text-ink-faint">{visual.caption}</figcaption>
      </figure>
    )
  }

  const asset = resolveArticleVisualAsset(visual)
  const isHero = variant === 'hero'

  return (
    <figure
      data-article-visual={variant}
      data-visual-section={visual?.sectionId}
      className={
        isHero
          ? 'm-0 aspect-7/10 w-full max-w-[21rem] overflow-hidden border border-line/60 bg-canvas lg:h-[clamp(22.5rem,60dvh,36rem)] lg:w-[clamp(15.75rem,42dvh,25.2rem)] lg:max-w-none'
          : 'm-0 aspect-7/10 w-full max-w-[21rem] overflow-hidden border border-line/60 bg-canvas'
      }
    >
      <picture className="block h-full w-full">
        {asset.avif ? <source srcSet={asset.avif} type="image/avif" /> : null}
        {asset.webp ? <source srcSet={asset.webp} type="image/webp" /> : null}
        <img
          src={asset.src}
          alt={asset.alt}
          width={asset.width}
          height={asset.height}
          loading={isHero ? 'eager' : 'lazy'}
          fetchPriority={isHero ? 'high' : undefined}
          decoding="async"
          className="block h-full w-full object-cover object-[center_46%]"
        />
      </picture>

      {visual?.caption ? <figcaption className="sr-only">{visual.caption}</figcaption> : null}
    </figure>
  )
}
