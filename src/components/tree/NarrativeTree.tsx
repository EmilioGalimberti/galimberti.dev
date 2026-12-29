import { getTree } from '../../lib/tree'
import type { ResolvedTree, TreeSection } from '../../lib/tree-schema'
import { TreeSvg } from './TreeSvg'

/**
 * Sección contenedora del árbol SVG estático (F016).
 *
 * Presenta el diagrama por capas junto a una leyenda HTML accesible de las tres
 * bandas (`Raíces`, `Tronco`, `Frutos`) con símbolos geométricos propios, de
 * modo que la estructura sea comprensible sin depender del color, del hover ni
 * de GSAP. Los nodos navegables con previews (F017), la lista equivalente
 * mobile (F018) y la animación GSAP (F019) se conectarán sobre esta base.
 */

export type NarrativeTreeProps = {
  tree?: ResolvedTree
}

function BandGlyph({ section }: { section: TreeSection }) {
  if (section === 'raiz') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <circle cx={12} cy={12} r={9} className="tree-anchor-tronco-outer" strokeWidth={1.8} />
        <circle cx={12} cy={12} r={5} className="tree-anchor-tronco-inner" strokeWidth={1.2} />
        <circle cx={12} cy={12} r={2} className="tree-anchor-tronco-core" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx={12} cy={12} r={9.5} className="tree-fruit-ring" strokeWidth={1.4} />
      <circle cx={12} cy={12} r={5} className="tree-anchor-fruto-outer" strokeWidth={1.6} />
      <circle cx={12} cy={12} r={2.2} className="tree-anchor-fruto-core" />
    </svg>
  )
}

export function NarrativeTree({ tree = getTree() }: NarrativeTreeProps) {
  return (
    <section
      data-narrative-tree
      aria-labelledby="tree-section-heading"
      className="flex flex-col gap-8 sm:gap-10"
    >
      <div className="flex max-w-(--measure-prose) flex-col gap-3">
        <h2
          id="tree-section-heading"
          className="text-2xl font-medium tracking-tight text-ink sm:text-3xl"
        >
          Raíces, tronco y frutos
        </h2>
        <p className="text-sm text-ink-muted sm:text-base">
          Estructura visual del recorrido: base personal en las raíces, formación en sistemas en el
          tronco y proyectos construidos en la copa.
        </p>
      </div>

      <div className="tree-stage">
        <TreeSvg tree={tree} />
      </div>

      <dl
        data-tree-legend
        className="grid grid-cols-1 gap-4 border-t border-line pt-6 sm:grid-cols-3 sm:gap-6"
      >
        {tree.sections.map((group) => (
          <div
            key={group.section}
            data-tree-legend-section={group.section}
            className="flex flex-col gap-1.5"
          >
            <dt className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-medium text-ink">
                <BandGlyph section={group.section} />
                {group.label}
              </span>
              <span className="font-mono text-xs tracking-label text-ink-faint">
                {group.nodes.length} {group.nodes.length === 1 ? 'nodo' : 'nodos'}
              </span>
            </dt>
            <dd className="m-0 text-sm text-ink-muted">{group.headline}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
