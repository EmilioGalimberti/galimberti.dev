import type { TreeSection } from '../../lib/tree-schema'

/**
 * Símbolo geométrico por nivel del árbol (`raiz`, `tronco`, `fruto`).
 *
 * Compartido entre la leyenda desktop, el esquema simplificado mobile y los
 * encabezados de la lista equivalente para no depender solo del color
 * (`docs/ACCESSIBILITY.md`).
 */
export type TreeBandGlyphProps = {
  section: TreeSection
  className?: string
}

export function TreeBandGlyph({ section, className = 'h-4 w-4 shrink-0' }: TreeBandGlyphProps) {
  if (section === 'raiz') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <path
          d="M 12 3 L 21 12 L 12 21 L 3 12 Z"
          className="tree-anchor-raiz-frame"
          strokeWidth={1.8}
        />
        <circle cx={12} cy={12} r={2.5} className="tree-anchor-raiz-core" />
      </svg>
    )
  }

  if (section === 'tronco') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <circle cx={12} cy={12} r={9} className="tree-anchor-tronco-outer" strokeWidth={1.8} />
        <circle cx={12} cy={12} r={5} className="tree-anchor-tronco-inner" strokeWidth={1.2} />
        <circle cx={12} cy={12} r={2} className="tree-anchor-tronco-core" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx={12} cy={12} r={9.5} className="tree-fruit-ring" strokeWidth={1.4} />
      <circle cx={12} cy={12} r={5} className="tree-anchor-fruto-outer" strokeWidth={1.6} />
      <circle cx={12} cy={12} r={2.2} className="tree-anchor-fruto-core" />
    </svg>
  )
}
