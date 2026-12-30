import type { TreeNode, TreeViewBox } from './tree-schema.ts'

/**
 * Cálculos geométricos puros para las etiquetas de nodos y el posicionamiento
 * sin recortes ni solapamientos del preview HTML del árbol (F017, docs/TREE.md).
 *
 * No accede al DOM ni depende de React: recibe rectángulos en coordenadas del
 * viewport y devuelve coordenadas relativas al contenedor `.tree-stage` junto
 * al `transform-origin` anclado hacia el nodo activo.
 */

export type TreePreviewPlacement = 'top' | 'bottom' | 'left' | 'right'

export type TreeRect = {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly width: number
  readonly height: number
}

export type TreePreviewSize = {
  readonly width: number
  readonly height: number
}

export type TreeViewportSize = {
  readonly width: number
  readonly height: number
}

export type TreeNodeCaptionLayout = {
  readonly dx: number
  readonly dy: number
  readonly lineHeight: number
  readonly textAnchor: 'start' | 'middle' | 'end'
  readonly verticalAnchor: 'top' | 'middle' | 'bottom'
  readonly preferredPreviewOrder: readonly TreePreviewPlacement[]
}

export type ComputeTreePreviewPositionInput = {
  readonly targetRect: TreeRect
  readonly stageRect: Pick<TreeRect, 'left' | 'top'>
  readonly previewSize: TreePreviewSize
  readonly viewport: TreeViewportSize
  readonly preferredOrder?: readonly TreePreviewPlacement[]
  readonly gap?: number
  readonly padding?: number
}

export type TreePreviewPosition = {
  /** Posición horizontal relativa al contenedor `.tree-stage` (px). */
  readonly left: number
  /** Posición vertical relativa al contenedor `.tree-stage` (px). */
  readonly top: number
  /** Posición horizontal final respecto al viewport (px), útil para aserciones. */
  readonly viewportLeft: number
  /** Posición vertical final respecto al viewport (px), útil para aserciones. */
  readonly viewportTop: number
  readonly placement: TreePreviewPlacement
  readonly transformOrigin: string
}

const DEFAULT_PLACEMENT_ORDER: readonly TreePreviewPlacement[] = ['top', 'bottom', 'right', 'left']
const DEFAULT_GAP = 14
const DEFAULT_PADDING = 12
const TARGET_AVOID_BUFFER = 4
const CAPTION_LINE_HEIGHT = 17

/**
 * Envuelve un título editorial real en un máximo de `maxLines` líneas para la
 * etiqueta breve del diagrama SVG, sin alterar el texto completo usado en
 * `aria-label`, en el preview ni en el artículo.
 */
export function wrapTreeNodeLabel(
  title: string,
  maxCharsPerLine = 29,
  maxLines = 2,
): readonly string[] {
  const normalized = title.trim().replace(/\s+/g, ' ')
  if (normalized.length === 0 || maxLines <= 0) return []

  const words = normalized.split(' ')
  const lines: string[] = []
  let current = ''
  let truncated = false

  for (let i = 0; i < words.length; i++) {
    const word = words[i] ?? ''
    if (word.length === 0) continue

    const candidate = current.length === 0 ? word : `${current} ${word}`
    if (candidate.length <= maxCharsPerLine) {
      current = candidate
      continue
    }

    if (current.length === 0) {
      // Palabra individual más larga que el límite de línea.
      const slice = word.slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd()
      if (lines.length + 1 >= maxLines) {
        lines.push(`${slice}…`)
        return lines
      }
      lines.push(slice)
      continue
    }

    if (lines.length + 1 >= maxLines) {
      truncated = true
      break
    }

    lines.push(current)
    current = word
  }

  if (current.length > 0) {
    if (truncated || current.length > maxCharsPerLine) {
      let clipped = current
      // Quitar paréntesis abiertos sin cerrar al final (ej. "(proyecto demo)")
      clipped = clipped.replace(/\s*\([^)]*$/, '')
      while (clipped.length >= maxCharsPerLine && clipped.includes(' ')) {
        clipped = clipped.slice(0, clipped.lastIndexOf(' '))
      }
      if (clipped.length >= maxCharsPerLine) {
        clipped = clipped.slice(0, Math.max(1, maxCharsPerLine - 1))
      }
      clipped = clipped.replace(/[\s,;:\-(]+$/, '')
      lines.push(`${clipped}…`)
    } else {
      lines.push(current)
    }
  }

  return lines
}

/**
 * Calcula la ubicación de la etiqueta breve y el orden preferido del preview
 * únicamente desde `section`, `position` y `viewBox`, sin hardcodear slugs.
 */
export function getNodeCaptionLayout(
  node: Pick<TreeNode, 'section' | 'position'>,
  viewBox: Pick<TreeViewBox, 'minX' | 'width'>,
): TreeNodeCaptionLayout {
  const centerX = viewBox.minX + viewBox.width / 2
  const deltaX = node.position.x - centerX
  const isCentered = Math.abs(deltaX) < viewBox.width * 0.12

  if (node.section === 'fruto') {
    if (isCentered) {
      return {
        dx: 0,
        dy: -42,
        lineHeight: CAPTION_LINE_HEIGHT,
        textAnchor: 'middle',
        verticalAnchor: 'bottom',
        preferredPreviewOrder: ['bottom', 'right', 'left', 'top'],
      }
    }

    return {
      dx: 0,
      dy: 50,
      lineHeight: CAPTION_LINE_HEIGHT,
      textAnchor: 'middle',
      verticalAnchor: 'top',
      preferredPreviewOrder:
        deltaX < 0 ? ['top', 'right', 'bottom', 'left'] : ['top', 'left', 'bottom', 'right'],
    }
  }

  if (node.section === 'tronco') {
    if (deltaX < 0) {
      return {
        dx: -22,
        dy: 0,
        lineHeight: CAPTION_LINE_HEIGHT,
        textAnchor: 'end',
        verticalAnchor: 'middle',
        preferredPreviewOrder: ['top', 'bottom', 'right', 'left'],
      }
    }

    return {
      dx: 22,
      dy: 0,
      lineHeight: CAPTION_LINE_HEIGHT,
      textAnchor: 'start',
      verticalAnchor: 'middle',
      preferredPreviewOrder: ['top', 'bottom', 'left', 'right'],
    }
  }

  // Raíces: los extremos rotulan arriba (bajo el horizonte) y el centro abajo.
  if (isCentered) {
    return {
      dx: 0,
      dy: 68,
      lineHeight: CAPTION_LINE_HEIGHT,
      textAnchor: 'middle',
      verticalAnchor: 'top',
      preferredPreviewOrder: ['top', 'right', 'left', 'bottom'],
    }
  }

  return {
    dx: 0,
    dy: -24,
    lineHeight: CAPTION_LINE_HEIGHT,
    textAnchor: 'middle',
    verticalAnchor: 'bottom',
    preferredPreviewOrder:
      deltaX < 0 ? ['bottom', 'right', 'top', 'left'] : ['bottom', 'left', 'top', 'right'],
  }
}

/**
 * Calcula las coordenadas verticales (`y` relativas al nodo) de cada línea
 * respetando `verticalAnchor` para que títulos de 1 o 2 líneas queden equilibrados.
 */
export function getCaptionLineOffsets(
  lineCount: number,
  layout: Pick<TreeNodeCaptionLayout, 'dy' | 'lineHeight' | 'verticalAnchor'>,
): readonly number[] {
  if (lineCount <= 0) return []

  if (layout.verticalAnchor === 'bottom') {
    const firstY = layout.dy - (lineCount - 1) * layout.lineHeight
    return Array.from({ length: lineCount }, (_, index) => firstY + index * layout.lineHeight)
  }

  if (layout.verticalAnchor === 'middle') {
    const opticalCenterOffset = 4.5
    const blockSpan = (lineCount - 1) * layout.lineHeight
    const firstY = layout.dy + opticalCenterOffset - blockSpan / 2
    return Array.from({ length: lineCount }, (_, index) => firstY + index * layout.lineHeight)
  }

  return Array.from({ length: lineCount }, (_, index) => layout.dy + index * layout.lineHeight)
}

function clamp(value: number, min: number, max: number): number {
  if (max <= min) return min
  return Math.min(Math.max(value, min), max)
}

function rectsOverlap(
  left: number,
  top: number,
  width: number,
  height: number,
  target: TreeRect,
  buffer: number,
): boolean {
  const right = left + width
  const bottom = top + height
  return (
    left < target.right + buffer &&
    right > target.left - buffer &&
    top < target.bottom + buffer &&
    bottom > target.top - buffer
  )
}

function fitsWithinViewport(
  left: number,
  top: number,
  width: number,
  height: number,
  viewport: TreeViewportSize,
  padding: number,
): boolean {
  return (
    left >= padding &&
    top >= padding &&
    left + width <= viewport.width - padding &&
    top + height <= viewport.height - padding
  )
}

function computeCandidateCoords(
  placement: TreePreviewPlacement,
  targetRect: TreeRect,
  previewSize: TreePreviewSize,
  viewport: TreeViewportSize,
  gap: number,
  padding: number,
): { viewportLeft: number; viewportTop: number } {
  const targetCenterX = targetRect.left + targetRect.width / 2
  const targetCenterY = targetRect.top + targetRect.height / 2
  const maxLeft = Math.max(padding, viewport.width - padding - previewSize.width)
  const maxTop = Math.max(padding, viewport.height - padding - previewSize.height)

  if (placement === 'top') {
    return {
      viewportLeft: clamp(targetCenterX - previewSize.width / 2, padding, maxLeft),
      viewportTop: targetRect.top - gap - previewSize.height,
    }
  }

  if (placement === 'bottom') {
    return {
      viewportLeft: clamp(targetCenterX - previewSize.width / 2, padding, maxLeft),
      viewportTop: targetRect.bottom + gap,
    }
  }

  if (placement === 'left') {
    return {
      viewportLeft: targetRect.left - gap - previewSize.width,
      viewportTop: clamp(targetCenterY - previewSize.height / 2, padding, maxTop),
    }
  }

  return {
    viewportLeft: targetRect.right + gap,
    viewportTop: clamp(targetCenterY - previewSize.height / 2, padding, maxTop),
  }
}

function computeTransformOrigin(
  placement: TreePreviewPlacement,
  viewportLeft: number,
  viewportTop: number,
  previewSize: TreePreviewSize,
  targetRect: TreeRect,
): string {
  const targetCenterX = targetRect.left + targetRect.width / 2
  const targetCenterY = targetRect.top + targetRect.height / 2

  if (placement === 'top') {
    const originX = Math.round(clamp(targetCenterX - viewportLeft, 16, previewSize.width - 16))
    return `${originX}px 100%`
  }

  if (placement === 'bottom') {
    const originX = Math.round(clamp(targetCenterX - viewportLeft, 16, previewSize.width - 16))
    return `${originX}px 0%`
  }

  if (placement === 'left') {
    const originY = Math.round(clamp(targetCenterY - viewportTop, 16, previewSize.height - 16))
    return `100% ${originY}px`
  }

  const originY = Math.round(clamp(targetCenterY - viewportTop, 16, previewSize.height - 16))
  return `0% ${originY}px`
}

function measureViewportOverflow(
  left: number,
  top: number,
  width: number,
  height: number,
  viewport: TreeViewportSize,
  padding: number,
): number {
  const overflowLeft = Math.max(0, padding - left)
  const overflowTop = Math.max(0, padding - top)
  const overflowRight = Math.max(0, left + width - (viewport.width - padding))
  const overflowBottom = Math.max(0, top + height - (viewport.height - padding))
  return overflowLeft + overflowTop + overflowRight + overflowBottom
}

/**
 * Ubica el preview HTML junto al nodo activo priorizando el orden preferido:
 * 1. Primera dirección que entra íntegra en el viewport y no tapa al target.
 * 2. Si el viewport es demasiado corto, la dirección sin solapar con menor desborde.
 * 3. Como último recurso en pantallas muy estrechas/bajas, elige arriba o abajo
 *    según mayor espacio libre y recorta estrictamente al viewport.
 */
export function computeTreePreviewPosition({
  targetRect,
  stageRect,
  previewSize,
  viewport,
  preferredOrder = DEFAULT_PLACEMENT_ORDER,
  gap = DEFAULT_GAP,
  padding = DEFAULT_PADDING,
}: ComputeTreePreviewPositionInput): TreePreviewPosition {
  const candidates = preferredOrder.map((placement) => {
    const coords = computeCandidateCoords(
      placement,
      targetRect,
      previewSize,
      viewport,
      gap,
      padding,
    )
    const overlaps = rectsOverlap(
      coords.viewportLeft,
      coords.viewportTop,
      previewSize.width,
      previewSize.height,
      targetRect,
      TARGET_AVOID_BUFFER,
    )
    const fits = fitsWithinViewport(
      coords.viewportLeft,
      coords.viewportTop,
      previewSize.width,
      previewSize.height,
      viewport,
      padding,
    )
    const overflow = measureViewportOverflow(
      coords.viewportLeft,
      coords.viewportTop,
      previewSize.width,
      previewSize.height,
      viewport,
      padding,
    )

    return { placement, ...coords, overlaps, fits, overflow }
  })

  const ideal = candidates.find((candidate) => candidate.fits && !candidate.overlaps)
  if (ideal) {
    return {
      left: Math.round(ideal.viewportLeft - stageRect.left),
      top: Math.round(ideal.viewportTop - stageRect.top),
      viewportLeft: ideal.viewportLeft,
      viewportTop: ideal.viewportTop,
      placement: ideal.placement,
      transformOrigin: computeTransformOrigin(
        ideal.placement,
        ideal.viewportLeft,
        ideal.viewportTop,
        previewSize,
        targetRect,
      ),
    }
  }

  // Respaldo: elegimos entre arriba y abajo donde haya más espacio vertical libre,
  // manteniendo el preview dentro del viewport.
  const spaceAbove = targetRect.top - padding
  const spaceBelow = viewport.height - padding - targetRect.bottom
  const fallbackPlacement: TreePreviewPlacement = spaceBelow >= spaceAbove ? 'bottom' : 'top'
  const fallbackCandidate = computeCandidateCoords(
    fallbackPlacement,
    targetRect,
    previewSize,
    viewport,
    gap,
    padding,
  )
  const maxLeft = Math.max(padding, viewport.width - padding - previewSize.width)
  const maxTop = Math.max(padding, viewport.height - padding - previewSize.height)
  const viewportLeft = clamp(fallbackCandidate.viewportLeft, padding, maxLeft)
  const viewportTop = clamp(fallbackCandidate.viewportTop, padding, maxTop)

  return {
    left: Math.round(viewportLeft - stageRect.left),
    top: Math.round(viewportTop - stageRect.top),
    viewportLeft,
    viewportTop,
    placement: fallbackPlacement,
    transformOrigin: computeTransformOrigin(
      fallbackPlacement,
      viewportLeft,
      viewportTop,
      previewSize,
      targetRect,
    ),
  }
}
