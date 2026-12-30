import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { getTree } from '../../lib/tree'
import { attachTreeAnimation } from '../../lib/tree-animation'
import { computeTreePreviewPosition, getNodeCaptionLayout } from '../../lib/tree-preview-position'
import type { ResolvedTree, TreeNode } from '../../lib/tree-schema'
import { TreeBandGlyph } from './TreeBandGlyph'
import { TreeMobileDiagram } from './TreeMobileDiagram'
import { TreeMobileList } from './TreeMobileList'
import { TreeNodeLink } from './TreeNodeLink'
import { TreeNodePreview } from './TreeNodePreview'
import { TreeSvg } from './TreeSvg'

/**
 * Sección contenedora del árbol narrativo en sus vistas desktop y mobile
 * (F016 + F017 + F018 + F019 + F020).
 *
 * - En desktop y tablet (`sm+`): envuelve cada anclaje del SVG en un enlace
 *   real `<a>` mediante `renderAnchor`, con preview HTML equivalente al hacer
 *   hover (puntero fino) o enfocar con teclado, sin depender de GSAP.
 * - Al entrar ~25% de la sección en pantalla en desktop (y sin
 *   `prefers-reduced-motion`), `attachTreeAnimation` ejecuta una única timeline
 *   GSAP (~2,58 s) en orden raíces → tronco → ramas → frutos → nodos, sin scrub
 *   ni pinning, con degradación segura ante fallos y limpieza estricta al
 *   desmontar.
 * - En mobile (`< sm`): ofrece una representación SVG simplificada y estática
 *   junto con la lista equivalente agrupada por raíces, tronco y frutos,
 *   consumiendo exactamente el mismo objeto `ResolvedTree` sin duplicar texto
 *   editorial ni exigir hover.
 */

export type NarrativeTreeProps = {
  tree?: ResolvedTree
  /**
   * Nivel semántico del encabezado del árbol (`2` cuando se usa de forma
   * independiente; `3` cuando vive dentro de `#trayectoria` en la home para
   * mantener una jerarquía de headings sin saltos).
   */
  headingLevel?: 2 | 3
}

type ActivePreviewState = {
  readonly nodeId: string
  readonly source: 'hover' | 'focus'
  readonly instant: boolean
}

const HOVER_WARM_WINDOW_MS = 300
const TOUCH_FOCUS_SUPPRESS_MS = 500

export function NarrativeTree({ tree = getTree(), headingLevel = 2 }: NarrativeTreeProps) {
  const instanceId = useId()
  const previewId = `${instanceId}-tree-preview`
  const previewSummaryId = `${instanceId}-tree-preview-summary`

  const [activeState, setActiveState] = useState<ActivePreviewState | null>(null)

  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const previewRef = useRef<HTMLDivElement | null>(null)
  const visualRefs = useRef<Map<string, SVGGElement>>(new Map())
  const lastCloseTimeRef = useRef<number>(0)
  const lastTouchTimeRef = useRef<number>(-Infinity)

  const nodeById = useMemo(
    () => new Map(tree.nodes.map((node) => [node.id, node] as const)),
    [tree.nodes],
  )
  const sectionLabelBySection = useMemo(
    () => new Map(tree.sections.map((group) => [group.section, group.label] as const)),
    [tree.sections],
  )

  const activeNode = activeState ? (nodeById.get(activeState.nodeId) ?? null) : null
  const activeSectionLabel = activeNode
    ? (sectionLabelBySection.get(activeNode.section) ?? activeNode.section)
    : ''

  const handleRegisterVisual = useCallback((nodeId: string, element: SVGGElement | null) => {
    if (element) {
      visualRefs.current.set(nodeId, element)
    } else {
      visualRefs.current.delete(nodeId)
    }
  }, [])

  const dismissPreview = useCallback(() => {
    lastCloseTimeRef.current = performance.now()
    setActiveState(null)
  }, [])

  const handlePointerDownNode = useCallback((pointerType: string) => {
    if (pointerType === 'touch') {
      lastTouchTimeRef.current = performance.now()
      setActiveState(null)
    }
  }, [])

  const handlePointerEnterNode = useCallback((nodeId: string, pointerType: string) => {
    if (pointerType === 'touch') return
    const now = performance.now()
    setActiveState((previous) => ({
      nodeId,
      source: 'hover',
      instant: previous !== null || now - lastCloseTimeRef.current < HOVER_WARM_WINDOW_MS,
    }))
  }, [])

  const handlePointerLeaveNode = useCallback(
    (nodeId: string, pointerType: string, target: Element) => {
      if (pointerType === 'touch') return
      if (typeof document !== 'undefined' && document.activeElement === target) {
        return
      }
      setActiveState((previous) => {
        if (!previous || previous.nodeId !== nodeId) return previous
        lastCloseTimeRef.current = performance.now()
        return null
      })
    },
    [],
  )

  const handleFocusNode = useCallback((nodeId: string) => {
    if (performance.now() - lastTouchTimeRef.current < TOUCH_FOCUS_SUPPRESS_MS) {
      return
    }
    setActiveState({
      nodeId,
      source: 'focus',
      instant: true,
    })
  }, [])

  const handleBlurNode = useCallback((nodeId: string) => {
    setActiveState((previous) => {
      if (!previous || previous.nodeId !== nodeId) return previous
      lastCloseTimeRef.current = performance.now()
      return null
    })
  }, [])

  /**
   * Posiciona el preview directamente sobre el nodo DOM para evitar re-renders
   * en cascada en `useLayoutEffect`, `scroll` y `resize`.
   * Devuelve `false` si un nodo en hover salió por completo del viewport.
   */
  const syncPreviewDomPosition = useCallback((): boolean => {
    if (!activeNode) return true

    const stageEl = stageRef.current
    const previewEl = previewRef.current
    const visualEl = visualRefs.current.get(activeNode.id)
    if (!stageEl || !previewEl || !visualEl) return true

    const stageRect = stageEl.getBoundingClientRect()
    if (stageRect.width === 0 || stageRect.height === 0) {
      return false
    }

    const targetRect = visualEl.getBoundingClientRect()
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth
    const viewportHeight = window.innerHeight

    if (
      activeState?.source === 'hover' &&
      (targetRect.bottom < 0 || targetRect.top > viewportHeight)
    ) {
      return false
    }

    const previewWidth = previewEl.offsetWidth || Math.min(320, Math.max(200, viewportWidth - 24))
    const previewHeight = previewEl.offsetHeight || 152
    const layout = getNodeCaptionLayout(activeNode, tree.viewBox)

    const position = computeTreePreviewPosition({
      targetRect: {
        left: targetRect.left,
        top: targetRect.top,
        right: targetRect.right,
        bottom: targetRect.bottom,
        width: targetRect.width,
        height: targetRect.height,
      },
      stageRect: {
        left: stageRect.left,
        top: stageRect.top,
      },
      previewSize: {
        width: previewWidth,
        height: previewHeight,
      },
      viewport: {
        width: viewportWidth,
        height: viewportHeight,
      },
      preferredOrder: layout.preferredPreviewOrder,
    })

    previewEl.style.left = `${position.left}px`
    previewEl.style.top = `${position.top}px`
    previewEl.style.transformOrigin = position.transformOrigin
    previewEl.setAttribute('data-tree-preview-placement', position.placement)
    previewEl.setAttribute('data-positioned', 'true')
    return true
  }, [activeNode, activeState?.source, tree.viewBox])

  useLayoutEffect(() => {
    syncPreviewDomPosition()
  }, [syncPreviewDomPosition])

  useEffect(() => {
    if (!activeNode) return

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismissPreview()
      }
    }

    const handleViewportChange = () => {
      const stillVisible = syncPreviewDomPosition()
      if (!stillVisible) {
        dismissPreview()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleViewportChange, { passive: true })
    window.addEventListener('resize', handleViewportChange, { passive: true })

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleViewportChange)
      window.removeEventListener('resize', handleViewportChange)
    }
  }, [activeNode, dismissPreview, syncPreviewDomPosition])

  useEffect(() => {
    const sectionEl = sectionRef.current
    const stageEl = stageRef.current
    const svgEl = stageEl?.querySelector<SVGSVGElement>('svg[data-tree-svg]') ?? null
    if (!sectionEl || !stageEl || !svgEl) return

    try {
      return attachTreeAnimation({
        section: sectionEl,
        stage: stageEl,
        svg: svgEl,
      })
    } catch {
      stageEl.dataset.treeAnimation = 'static'
      return () => {
        delete stageEl.dataset.treeAnimation
        delete stageEl.dataset.treeAnimationPlays
      }
    }
  }, [tree])

  const renderAnchor = useCallback(
    (node: TreeNode, defaultMarker: ReactNode) => (
      <TreeNodeLink
        node={node}
        sectionLabel={sectionLabelBySection.get(node.section) ?? node.section}
        viewBox={tree.viewBox}
        defaultMarker={defaultMarker}
        isActive={activeState?.nodeId === node.id}
        describedById={previewSummaryId}
        onRegisterVisual={handleRegisterVisual}
        onPointerEnterNode={handlePointerEnterNode}
        onPointerLeaveNode={handlePointerLeaveNode}
        onPointerDownNode={handlePointerDownNode}
        onFocusNode={handleFocusNode}
        onBlurNode={handleBlurNode}
        onDismissPreview={dismissPreview}
      />
    ),
    [
      activeState?.nodeId,
      dismissPreview,
      handleBlurNode,
      handleFocusNode,
      handlePointerDownNode,
      handlePointerEnterNode,
      handlePointerLeaveNode,
      handleRegisterVisual,
      previewSummaryId,
      sectionLabelBySection,
      tree.viewBox,
    ],
  )

  const TreeHeadingTag = headingLevel === 3 ? 'h3' : 'h2'
  const treeHeadingClass =
    headingLevel === 3
      ? 'text-xl font-medium tracking-tight text-balance text-ink sm:text-2xl'
      : 'text-2xl font-medium tracking-tight text-balance text-ink sm:text-3xl'
  const mobileGroupHeadingLevel = headingLevel === 3 ? 4 : 3

  return (
    <section
      ref={sectionRef}
      data-narrative-tree
      aria-labelledby="tree-section-heading"
      className="flex flex-col gap-8 sm:gap-10"
    >
      <div className="flex max-w-(--measure-prose) flex-col gap-3">
        <TreeHeadingTag id="tree-section-heading" className={treeHeadingClass}>
          Raíces, tronco y frutos
        </TreeHeadingTag>
        <p className="hidden text-base text-ink-muted sm:block">
          Recorrido por raíces, formación en sistemas y proyectos: cada nodo muestra un resumen al
          pasar el cursor o enfocarlo con teclado y abre el artículo completo.
        </p>
        <p className="text-sm text-ink-muted sm:hidden">
          Recorrido por raíces, formación en sistemas y proyectos: elegí un nivel del árbol o tocá
          cualquier artículo para abrirlo.
        </p>
      </div>

      <div data-tree-desktop className="hidden sm:flex sm:flex-col sm:gap-10">
        <div ref={stageRef} className="tree-stage">
          <TreeSvg tree={tree} renderAnchor={renderAnchor} />

          {activeNode ? (
            <TreeNodePreview
              key={activeNode.id}
              node={activeNode}
              sectionLabel={activeSectionLabel}
              previewId={previewId}
              summaryId={previewSummaryId}
              instant={activeState?.instant ?? true}
              previewRef={previewRef}
            />
          ) : null}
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
                  <TreeBandGlyph section={group.section} />
                  {group.label}
                </span>
                <span className="font-mono text-xs tracking-label text-ink-faint tabular-nums">
                  {group.nodes.length} {group.nodes.length === 1 ? 'nodo' : 'nodos'}
                </span>
              </dt>
              <dd className="m-0 text-sm text-ink-muted">{group.headline}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div data-tree-mobile className="flex flex-col gap-6 sm:hidden">
        <TreeMobileDiagram tree={tree} />
        <TreeMobileList tree={tree} headingLevel={mobileGroupHeadingLevel} />
      </div>
    </section>
  )
}
