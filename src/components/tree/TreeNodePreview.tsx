import type { RefObject } from 'react'
import type { TreeNode } from '../../lib/tree-schema'
import { TreeBandGlyph } from './TreeBandGlyph'

/**
 * Preview HTML accesible asociado al nodo activo del árbol (F017, D005).
 *
 * - Comparte exactamente la misma vista para hover y foco de teclado.
 * - Usa `pointer-events: none` y coordenadas aplicadas directamente al DOM en
 *   `useLayoutEffect` (sin re-render en cascada ni salto en scroll/resize) para
 *   no tapar nunca el target ni bloquear clics/taps.
 * - Expone `summaryId` para `aria-describedby` en el `<a>` activo sin repetir
 *   el título ya anunciado por `aria-label`.
 */

export type TreeNodePreviewProps = {
  node: TreeNode
  sectionLabel: string
  previewId: string
  summaryId: string
  instant: boolean
  previewRef: RefObject<HTMLDivElement | null>
}

export function TreeNodePreview({
  node,
  sectionLabel,
  previewId,
  summaryId,
  instant,
  previewRef,
}: TreeNodePreviewProps) {
  return (
    <div
      ref={previewRef}
      id={previewId}
      role="tooltip"
      data-tree-preview
      data-tree-preview-node={node.id}
      data-tree-preview-section={node.section}
      data-tree-preview-placement="top"
      data-positioned="false"
      data-instant={instant ? 'true' : undefined}
      className="tree-preview"
    >
      <div className="tree-preview__meta">
        <span className="tree-preview__section">
          <TreeBandGlyph section={node.section} className="h-3.5 w-3.5 shrink-0" />
          <span>{sectionLabel}</span>
        </span>
        {node.isPlaceholder ? <span className="tree-preview__badge">Prototipo</span> : null}
      </div>

      <p className="tree-preview__title">{node.title}</p>

      <p id={summaryId} className="tree-preview__summary">
        {node.summary}
      </p>

      <p className="tree-preview__cta" aria-hidden="true">
        <span>Abrir artículo</span>
        <span aria-hidden="true">→</span>
      </p>
    </div>
  )
}
