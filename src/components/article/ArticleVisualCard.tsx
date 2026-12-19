import { resolveArticleVisualAsset } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'

/**
 * Pieza visual minimalista asociada a una sección del artículo (F013).
 *
 * Muestra la ilustración de valores a sangre, sin marcos de tarjeta, contadores
 * ni etiquetas decorativas encima. Conserva la reflexión editorial en HTML real
 * accesible (`<figcaption className="sr-only">`) y declara `width`/`height`
 * exactos para evitar CLS.
 */
export type ArticleVisualCardProps = {
  visual: ArticleVisual
  variant: 'sidebar' | 'inline'
}

export function ArticleVisualCard({ visual, variant }: ArticleVisualCardProps) {
  const asset = resolveArticleVisualAsset(visual)
  const isSidebar = variant === 'sidebar'

  return (
    <figure
      data-article-visual={variant}
      data-visual-section={visual.sectionId}
      className={
        isSidebar
          ? 'm-0 h-full w-full overflow-hidden bg-canvas'
          : 'm-0 aspect-4/5 w-full overflow-hidden bg-canvas'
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
          loading={isSidebar ? 'eager' : 'lazy'}
          decoding="async"
          className="block h-full w-full object-cover object-[center_46%]"
        />
      </picture>

      <figcaption className="sr-only">{visual.caption}</figcaption>
    </figure>
  )
}
