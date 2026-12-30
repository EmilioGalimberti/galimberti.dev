import { useMemo } from 'react'
import {
  getMobileDiagramPaths,
  getMobileDiagramStrata,
  MOBILE_TREE_VIEWBOX_ATTR,
  type MobileStratumMarker,
} from '../../lib/tree-mobile'
import type { ResolvedTree } from '../../lib/tree-schema'
import { TreeBandGlyph } from './TreeBandGlyph'

/**
 * Representación mobile simplificada y estática del árbol (F018, D005).
 *
 * - Ilustración SVG liviana derivada directamente de `tree.sections` (sin
 *   pinning, sin animación bloqueante, sin hotspots diminutos ni hover).
 * - Emparejada con un índice semántico por nivel (`Frutos`, `Tronco`, `Raíces`)
 *   con targets táctiles cómodos (`>= 44px`) que saltan al grupo equivalente
 *   correspondiente incluso sin JavaScript.
 */
export type TreeMobileDiagramProps = {
  tree: ResolvedTree
}

function renderMobileMarker(marker: MobileStratumMarker) {
  if (marker.section === 'fruto') {
    return (
      <g
        key={marker.nodeId}
        data-tree-mobile-marker={marker.nodeId}
        transform={`translate(${marker.x} ${marker.y})`}
      >
        <circle cx={0} cy={0} r={10.5} className="tree-fruit-disc" />
        <circle cx={0} cy={0} r={7.5} className="tree-fruit-ring" />
        <circle cx={0} cy={0} r={2.8} className="tree-anchor-fruto-core" />
      </g>
    )
  }

  if (marker.section === 'tronco') {
    return (
      <g
        key={marker.nodeId}
        data-tree-mobile-marker={marker.nodeId}
        transform={`translate(${marker.x} ${marker.y})`}
      >
        <circle cx={0} cy={0} r={5.2} className="tree-anchor-tronco-outer" />
        <circle cx={0} cy={0} r={2} className="tree-anchor-tronco-core" />
      </g>
    )
  }

  return (
    <g
      key={marker.nodeId}
      data-tree-mobile-marker={marker.nodeId}
      transform={`translate(${marker.x} ${marker.y})`}
    >
      <path d="M 0 -5.5 L 5.5 0 L 0 5.5 L -5.5 0 Z" className="tree-anchor-raiz-frame" />
      <circle cx={0} cy={0} r={1.8} className="tree-anchor-raiz-core" />
    </g>
  )
}

export function TreeMobileDiagram({ tree }: TreeMobileDiagramProps) {
  const strata = useMemo(() => getMobileDiagramStrata(tree), [tree])
  const paths = useMemo(() => getMobileDiagramPaths(strata), [strata])

  return (
    <div className="tree-mobile-schematic">
      <svg
        data-tree-mobile-diagram
        viewBox={MOBILE_TREE_VIEWBOX_ATTR}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
        className="tree-mobile-svg"
      >
        {paths.map((segment) => (
          <path
            key={segment.id}
            data-tree-mobile-path={segment.kind}
            className={`tree-mobile-path tree-mobile-path--${segment.kind}`}
            d={segment.d}
          />
        ))}

        {strata.map((stratum) => (
          <g key={stratum.section} data-tree-mobile-stratum={stratum.section}>
            {stratum.markers.map((marker) => renderMobileMarker(marker))}
          </g>
        ))}
      </svg>

      <nav aria-label="Niveles del árbol" data-tree-mobile-nav className="tree-mobile-nav">
        {strata.map((stratum) => (
          <a
            key={stratum.section}
            href={`#${stratum.anchorId}`}
            data-tree-mobile-jump={stratum.section}
            className="tree-mobile-jump"
          >
            <span className="flex min-w-0 items-center gap-2">
              <TreeBandGlyph section={stratum.section} />
              <span className="truncate font-medium text-ink">{stratum.label}</span>
            </span>

            <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs tracking-label text-ink-faint tabular-nums">
              <span>{stratum.count}</span>
              <svg
                viewBox="0 0 16 16"
                width={13}
                height={13}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
                className="shrink-0"
              >
                <path d="M4.5 6.25 8 9.75l3.5-3.5" />
              </svg>
            </span>
          </a>
        ))}
      </nav>
    </div>
  )
}
