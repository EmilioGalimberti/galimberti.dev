import { describe, expect, it } from 'vitest'
import { getTree } from '../../src/lib/tree'
import {
  computeTreePreviewPosition,
  getCaptionLineOffsets,
  getNodeCaptionLayout,
  wrapTreeNodeLabel,
  type TreeRect,
} from '../../src/lib/tree-preview-position'

function makeRect(left: number, top: number, width: number, height: number): TreeRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  }
}

function overlaps(
  a: { left: number; top: number; width: number; height: number },
  b: TreeRect,
): boolean {
  return (
    a.left < b.right && a.left + a.width > b.left && a.top < b.bottom && a.top + a.height > b.top
  )
}

describe('posicionamiento y etiquetas de nodos del árbol (F017)', () => {
  it('envuelve títulos reales en hasta 2 líneas sin partir palabras ni dejar paréntesis abiertos', () => {
    const shortLines = wrapTreeNodeLabel('Fundamentos de programación y código legible', 29, 2)
    expect(shortLines).toEqual(['Fundamentos de programación y', 'código legible'])

    const demoLines = wrapTreeNodeLabel(
      'Agenda simple de turnos para un taller (proyecto demo)',
      29,
      2,
    )
    expect(demoLines).toEqual(['Agenda simple de turnos para', 'un taller (proyecto demo)'])

    const truncatedDemoLines = wrapTreeNodeLabel(
      'Agenda simple de turnos para un taller (proyecto demo)',
      24,
      2,
    )
    expect(truncatedDemoLines).toEqual(['Agenda simple de turnos', 'para un taller…'])

    const longLines = wrapTreeNodeLabel(
      'Catálogo accesible para una biblioteca comunitaria (proyecto demo)',
      29,
      2,
    )
    expect(longLines).toHaveLength(2)
    expect(longLines[0]?.length).toBeLessThanOrEqual(29)
    expect(longLines[1]?.length).toBeLessThanOrEqual(29)
    expect(longLines[1]).toBe('biblioteca comunitaria…')
    expect(longLines.join(' ')).not.toContain('...')
    expect(longLines.join(' ')).not.toContain('(')

    expect(wrapTreeNodeLabel('   ')).toEqual([])
  })

  it('deriva ubicación equilibrada de etiquetas para los 10 nodos desde section y viewBox', () => {
    const tree = getTree()

    for (const node of tree.nodes) {
      const layout = getNodeCaptionLayout(node, tree.viewBox)
      const lines = wrapTreeNodeLabel(node.title)
      const offsets = getCaptionLineOffsets(lines.length, layout)

      expect(lines.length).toBeGreaterThanOrEqual(1)
      expect(lines.length).toBeLessThanOrEqual(2)
      expect(offsets).toHaveLength(lines.length)
      expect(layout.preferredPreviewOrder).toHaveLength(4)

      for (const offsetY of offsets) {
        const absoluteY = node.position.y + offsetY
        expect(absoluteY).toBeGreaterThan(20)
        expect(absoluteY).toBeLessThan(tree.viewBox.height - 10)
      }
    }
  })

  it('evita recortes en los cuatro bordes del viewport y nunca cubre el target', () => {
    const previewSize = { width: 320, height: 152 }
    const stageRect = { left: 288, top: 120 }
    const viewport = { width: 1440, height: 900 }

    const edgeCases: Array<{
      name: string
      targetRect: TreeRect
      preferredOrder: readonly ('top' | 'bottom' | 'left' | 'right')[]
    }> = [
      {
        name: 'borde superior cercano al techo del viewport',
        targetRect: makeRect(700, 32, 36, 36),
        preferredOrder: ['top', 'bottom', 'right', 'left'],
      },
      {
        name: 'borde inferior cercano al piso del viewport',
        targetRect: makeRect(700, 820, 36, 36),
        preferredOrder: ['bottom', 'top', 'right', 'left'],
      },
      {
        name: 'borde izquierdo cercano al margen',
        targetRect: makeRect(24, 420, 36, 36),
        preferredOrder: ['left', 'right', 'top', 'bottom'],
      },
      {
        name: 'borde derecho cercano al margen',
        targetRect: makeRect(1380, 420, 36, 36),
        preferredOrder: ['right', 'left', 'top', 'bottom'],
      },
    ]

    for (const scenario of edgeCases) {
      const result = computeTreePreviewPosition({
        targetRect: scenario.targetRect,
        stageRect,
        previewSize,
        viewport,
        preferredOrder: scenario.preferredOrder,
      })

      expect(result.viewportLeft, scenario.name).toBeGreaterThanOrEqual(12)
      expect(result.viewportTop, scenario.name).toBeGreaterThanOrEqual(12)
      expect(result.viewportLeft + previewSize.width, scenario.name).toBeLessThanOrEqual(
        viewport.width - 12,
      )
      expect(result.viewportTop + previewSize.height, scenario.name).toBeLessThanOrEqual(
        viewport.height - 12,
      )
      expect(
        overlaps(
          {
            left: result.viewportLeft,
            top: result.viewportTop,
            width: previewSize.width,
            height: previewSize.height,
          },
          scenario.targetRect,
        ),
        `${scenario.name}: el preview no debe tapar al target`,
      ).toBe(false)
      expect(result.left).toBe(Math.round(result.viewportLeft - stageRect.left))
      expect(result.top).toBe(Math.round(result.viewportTop - stageRect.top))
    }
  })

  it('en viewport angosto de 320px mantiene el preview dentro de los márgenes sin cubrir el nodo', () => {
    const viewport = { width: 320, height: 640 }
    const previewSize = { width: 296, height: 156 }
    const stageRect = { left: 20, top: 200 }
    const targetRect = makeRect(252, 410, 28, 28)

    const result = computeTreePreviewPosition({
      targetRect,
      stageRect,
      previewSize,
      viewport,
      preferredOrder: ['right', 'top', 'bottom', 'left'],
    })

    expect(result.viewportLeft).toBeGreaterThanOrEqual(12)
    expect(result.viewportLeft + previewSize.width).toBeLessThanOrEqual(viewport.width - 12)
    expect(result.viewportTop).toBeGreaterThanOrEqual(12)
    expect(result.viewportTop + previewSize.height).toBeLessThanOrEqual(viewport.height - 12)
    expect(
      overlaps(
        {
          left: result.viewportLeft,
          top: result.viewportTop,
          width: previewSize.width,
          height: previewSize.height,
        },
        targetRect,
      ),
    ).toBe(false)
    expect(result.transformOrigin).toMatch(/px (0%|100%)$/)
  })
})
