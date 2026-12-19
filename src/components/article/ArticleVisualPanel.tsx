import { getInitialArticleVisual } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Mitad visual derecha sticky para desktop (F013) y base estática de F014.
 *
 * Desde `lg` (1024px) ocupa exactamente la mitad derecha del viewport a pantalla
 * completa (`50%` de ancho, `sticky top-0 h-dvh`) sin tarjetas, índices ni
 * etiquetas encima. Por debajo de `lg` se oculta para dar lugar a una única
 * columna editorial con visuales integrados (`docs/decisions/D008-article-layout.md`).
 */
export type ArticleVisualPanelProps = {
  visuals: readonly ArticleVisual[]
  activeSectionId?: string
}

export function ArticleVisualPanel({ visuals, activeSectionId }: ArticleVisualPanelProps) {
  const activeVisual = getInitialArticleVisual(visuals, activeSectionId)

  if (!activeVisual) {
    return null
  }

  return (
    <aside
      aria-label="Imagen de valores del artículo"
      data-article-visual-panel="desktop"
      className="hidden min-w-0 lg:block lg:border-l lg:border-line/60"
    >
      <div className="lg:sticky lg:top-0 lg:h-dvh lg:w-full">
        <ArticleVisualCard visual={activeVisual} variant="sidebar" />
      </div>
    </aside>
  )
}
