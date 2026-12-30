import type {
  ComponentPropsWithoutRef,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode,
} from 'react'
import { useCallback } from 'react'
import { useInRouterContext, useNavigate } from 'react-router'
import {
  getCaptionLineOffsets,
  getNodeCaptionLayout,
  wrapTreeNodeLabel,
} from '../../lib/tree-preview-position'
import type { TreeNode, TreeViewBox } from '../../lib/tree-schema'

/**
 * Enlace SVG real para cada nodo del árbol narrativo (F017, docs/ACCESSIBILITY.md).
 *
 * - Usa un `<a>` nativo con `href` canónico (`/articulos/:slug`) para funcionar
 *   en HTML prerenderizado, sin JS, con click medio, Ctrl/Cmd+click, Tab/Enter
 *   y lectores de pantalla.
 * - Cuando existe contexto de React Router, intercepta únicamente el click
 *   primario sin modificadores para navegar vía SPA y preservar el manejo de
 *   foco del shell (`RootLayout`).
 * - Incluye etiqueta visible breve derivada de `node.title` en desktop/tablet
 *   (`sm+`) para que el preview no sea la única vía de información esencial.
 */

type TreeAnchorProps = ComponentPropsWithoutRef<'a'> & {
  href: string
}

function RouterSvgAnchor({ href, onClick, ...rest }: TreeAnchorProps) {
  const navigate = useNavigate()

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event)
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey
      ) {
        return
      }
      event.preventDefault()
      void navigate(href)
    },
    [href, navigate, onClick],
  )

  return <a href={href} onClick={handleClick} {...rest} />
}

function RouterAwareSvgAnchor(props: TreeAnchorProps) {
  const inRouter = useInRouterContext()
  return inRouter ? <RouterSvgAnchor {...props} /> : <a {...props} />
}

export type TreeNodeLinkProps = {
  node: TreeNode
  sectionLabel: string
  viewBox: TreeViewBox
  defaultMarker: ReactNode
  isActive: boolean
  describedById?: string
  onRegisterVisual: (nodeId: string, element: SVGGElement | null) => void
  onPointerEnterNode: (nodeId: string, pointerType: string) => void
  onPointerLeaveNode: (nodeId: string, pointerType: string, target: Element) => void
  onPointerDownNode: (pointerType: string) => void
  onFocusNode: (nodeId: string) => void
  onBlurNode: (nodeId: string) => void
  onDismissPreview: () => void
}

export function TreeNodeLink({
  node,
  sectionLabel,
  viewBox,
  defaultMarker,
  isActive,
  describedById,
  onRegisterVisual,
  onPointerEnterNode,
  onPointerLeaveNode,
  onPointerDownNode,
  onFocusNode,
  onBlurNode,
  onDismissPreview,
}: TreeNodeLinkProps) {
  const layout = getNodeCaptionLayout(node, viewBox)
  const captionLines = wrapTreeNodeLabel(node.title)
  const captionOffsets = getCaptionLineOffsets(captionLines.length, layout)
  const focusRingRadius = node.section === 'fruto' ? 34 : 18

  const setVisualRef = useCallback(
    (element: SVGGElement | null) => {
      onRegisterVisual(node.id, element)
    },
    [node.id, onRegisterVisual],
  )

  const handlePointerEnter = useCallback(
    (event: PointerEvent<HTMLAnchorElement>) => {
      onPointerEnterNode(node.id, event.pointerType)
    },
    [node.id, onPointerEnterNode],
  )

  const handlePointerLeave = useCallback(
    (event: PointerEvent<HTMLAnchorElement>) => {
      onPointerLeaveNode(node.id, event.pointerType, event.currentTarget)
    },
    [node.id, onPointerLeaveNode],
  )

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLAnchorElement>) => {
      onPointerDownNode(event.pointerType)
    },
    [onPointerDownNode],
  )

  const handleFocus = useCallback(() => {
    onFocusNode(node.id)
  }, [node.id, onFocusNode])

  const handleBlur = useCallback(() => {
    onBlurNode(node.id)
  }, [node.id, onBlurNode])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLAnchorElement>) => {
      if (event.key === 'Escape' && isActive) {
        event.preventDefault()
        onDismissPreview()
      }
    },
    [isActive, onDismissPreview],
  )

  return (
    <RouterAwareSvgAnchor
      href={node.href}
      className="tree-node-link"
      data-tree-node-link={node.id}
      data-tree-node-section={node.section}
      data-active={isActive ? 'true' : undefined}
      aria-label={`${node.title} — ${sectionLabel}`}
      aria-describedby={isActive ? describedById : undefined}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <circle className="tree-anchor-hit" cx={0} cy={0} r={34} />

      <g ref={setVisualRef} data-tree-node-visual={node.id} className="tree-node-visual">
        <circle className="tree-anchor-focus-ring" cx={0} cy={0} r={focusRingRadius} />
        <g className="tree-node-marker">{defaultMarker}</g>

        <text
          className="tree-node-caption hidden sm:block"
          x={layout.dx}
          textAnchor={layout.textAnchor}
          aria-hidden="true"
        >
          {captionLines.map((line, index) => (
            <tspan key={index} x={layout.dx} y={captionOffsets[index]}>
              {line}
            </tspan>
          ))}
        </text>
      </g>
    </RouterAwareSvgAnchor>
  )
}
