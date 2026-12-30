import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { getTree } from '../../lib/tree'
import { computeTreePreviewPosition, getNodeCaptionLayout } from '../../lib/tree-preview-position'
import type { ResolvedTree, TreeNode, TreeSection } from '../../lib/tree-schema'
import { TreeNodeLink } from './TreeNodeLink'
import { TreeNodePreview } from './TreeNodePreview'
import { TreeSvg } from './TreeSvg'

/**
 * Sección contenedora del árbol SVG interactivo (F016 + F017).
 *
 * - Envuelve cada anclaje del SVG en un enlace real `<a>` mediante `renderAnchor`,
 *   sin duplicar el arte vectorial ni depender de GSAP.
 * - Hover (puntero fino) y foco de teclado muestran exactamente el mismo
 *   preview HTML sin recortes y sin cubrir el target activo; `Escape` lo cierra
 *   sin perder ni atrapar foco.
 * - Touch navega directamente en el primer tap sin exigir hover ni doble tap.
 * - La lista equivalente mobile (F018) y la animación GSAP (F019) se conectarán
 *   sobre esta misma estructura y datos.
 */

export type NarrativeTreeProps = {
  tree?: ResolvedTree
}

type ActivePreviewState = {
  readonly nodeId: string
  readonly source: 'hover' | 'focus'
  readonly instant: boolean
}

const HOVER_WARM_WINDOW_MS = 300
const TOUCH_FOCUS_SUPPRESS_MS = 500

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
  const instanceId = useId()
  const previewId = `${instanceId}-tree-preview`
  const previewSummaryId = `${instanceId}-tree-preview-summary`

  const [activeState, setActiveState] = useState<ActivePreviewState | null>(null)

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
          Recorrido interactivo por raíces, formación en sistemas y proyectos: cada nodo muestra un
          resumen al pasar el cursor o enfocarlo con teclado y abre el artículo completo.
        </p>
      </div>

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
