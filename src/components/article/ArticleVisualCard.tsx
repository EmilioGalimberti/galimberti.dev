import { resolveArticleVisualAsset } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'

/**
 * Pieza visual de valores para artículos (F013, D022).
 *
 * - `hero`: en desktop ocupa todo el alto del bloque superior a sangre (de borde
 *   superior a borde inferior, tocando la división con el artículo) con proporción
 *   vertical equilibrada para preservar la ilustración sin recortes agresivos; en
 *   mobile/tablet usa una caja vertical contenida sin sticky lateral.
 * - `inline`: visual específico de una sección en mobile/tablet (`< lg`).
 */
export type ArticleVisualCardProps = {
  visual?: ArticleVisual
  variant: 'hero' | 'inline'
}

export function ArticleVisualCard({ visual, variant }: ArticleVisualCardProps) {
  const asset = resolveArticleVisualAsset(visual)
  const isHero = variant === 'hero'

  return (
    <figure
      data-article-visual={variant}
      data-visual-section={visual?.sectionId}
      className={
        isHero
          ? 'm-0 aspect-7/10 w-full max-w-[21rem] overflow-hidden bg-canvas lg:aspect-auto lg:h-full lg:w-full lg:max-w-none'
          : 'm-0 aspect-7/10 w-full max-w-[21rem] overflow-hidden bg-canvas'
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
