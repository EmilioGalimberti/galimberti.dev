import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NarrativeTree } from '../../src/components/tree/NarrativeTree'
import { TreeSvg } from '../../src/components/tree/TreeSvg'
import { ALL_TREE_ARTWORK_PATHS, TREE_LAYER_ORDER } from '../../src/data/tree-artwork'
import { getTree, getTreeNodeById, getTreeNodes } from '../../src/lib/tree'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function extractPathEndpoints(d: string): {
  start: { x: number; y: number }
  end: { x: number; y: number }
} {
  const startMatch = /^M\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/.exec(d.trim())
  if (!startMatch || !startMatch[1] || !startMatch[2]) {
    throw new Error(`Path SVG sin comando M inicial válido: "${d}"`)
  }
  const start = { x: Number(startMatch[1]), y: Number(startMatch[2]) }

  const numbers = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
  const lastCommandMatch = /([MCVH])\s*([^MCVH]*)$/.exec(d.trim())
  const lastCommand = lastCommandMatch?.[1]

  if (lastCommand === 'H') {
    const endX = numbers[numbers.length - 1]
    return { start, end: { x: endX ?? start.x, y: start.y } }
  }
  if (lastCommand === 'V') {
    const endY = numbers[numbers.length - 1]
    return { start, end: { x: start.x, y: endY ?? start.y } }
  }

  const endX = numbers[numbers.length - 2]
  const endY = numbers[numbers.length - 1]
  return {
    start,
    end: { x: endX ?? start.x, y: endY ?? start.y },
  }
}

describe('árbol SVG estático por capas (F016)', () => {
  it('renderiza un SVG con viewBox, seis capas identificadas y cero imágenes raster o hotspots', () => {
    const { container } = render(<NarrativeTree />)
    const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')

    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('viewBox')).toBe(getTree().viewBoxAttr)
    expect(svg?.getAttribute('viewBox')).toBe('0 0 1000 900')
    expect(container.querySelectorAll('img, image, canvas')).toHaveLength(0)

    const layers = Array.from(svg?.querySelectorAll('[data-tree-layer]') ?? [])
    expect(layers.map((layer) => layer.getAttribute('data-tree-layer'))).toEqual([
      ...TREE_LAYER_ORDER,
    ])
    for (const layerName of TREE_LAYER_ORDER) {
      expect(svg?.querySelector(`#tree-layer-${layerName}`)).not.toBeNull()
    }

    const paths = Array.from(svg?.querySelectorAll('path[data-tree-path]') ?? [])
    expect(paths).toHaveLength(ALL_TREE_ARTWORK_PATHS.length)
    const pathIds = paths.map((el) => el.getAttribute('data-tree-path-id'))
    expect(new Set(pathIds).size).toBe(ALL_TREE_ARTWORK_PATHS.length)
  })

  it('posiciona los 10 anclajes y 3 halos de frutos desde el modelo de datos de F015', () => {
    const nodes = getTreeNodes()
    const { container } = render(<TreeSvg />)

    const anchors = Array.from(container.querySelectorAll('[data-tree-anchor]'))
    expect(anchors).toHaveLength(nodes.length)

    for (const node of nodes) {
      const anchor = container.querySelector(`[data-tree-anchor="${node.id}"]`)
      expect(anchor, `debe existir el anclaje ${node.id}`).not.toBeNull()
      expect(anchor?.getAttribute('data-tree-section')).toBe(node.section)
      expect(anchor?.getAttribute('data-tree-slug')).toBe(node.slug)
      expect(anchor?.getAttribute('transform')).toBe(
        `translate(${node.position.x} ${node.position.y})`,
      )
    }

    const fruitNodes = nodes.filter((node) => node.section === 'fruto')
    const fruits = Array.from(container.querySelectorAll('[data-tree-fruit]'))
    expect(fruits).toHaveLength(fruitNodes.length)
    for (const fruit of fruitNodes) {
      const group = container.querySelector(`[data-tree-fruit="${fruit.id}"]`)
      expect(group?.getAttribute('transform')).toBe(
        `translate(${fruit.position.x} ${fruit.position.y})`,
      )
    }
  })

  it('conecta físicamente cada nodo con al menos un trazo estructural exactamente en sus coordenadas', () => {
    const connectedNodes = new Set<string>()

    for (const segment of ALL_TREE_ARTWORK_PATHS) {
      if (!segment.targetNodeId) continue
      const node = getTreeNodeById(segment.targetNodeId)
      expect(node, `targetNodeId "${segment.targetNodeId}" debe existir en tree.ts`).toBeDefined()
      if (!node) continue

      const endpoints = extractPathEndpoints(segment.d)
      const anchorPoint = segment.anchorAt === 'start' ? endpoints.start : endpoints.end
      expect(
        anchorPoint,
        `el path "${segment.id}" debe tocar exactamente la coordenada de "${node.id}"`,
      ).toEqual(node.position)

      connectedNodes.add(node.id)
    }

    for (const node of getTreeNodes()) {
      expect(
        connectedNodes.has(node.id),
        `el nodo "${node.id}" debe tener al menos un trazo conectado en tree-artwork.ts`,
      ).toBe(true)
    }
  })

  it('mantiene el SVG limpio, liviano y sin filtros ni colores literales en tree.css', () => {
    const { container } = render(<TreeSvg />)
    const svg = container.querySelector('svg[data-tree-svg]')
    expect(svg).not.toBeNull()

    const pathCount = svg?.querySelectorAll('path').length ?? 0
    const primitiveCount = svg?.querySelectorAll('path, circle, rect, line, polygon').length ?? 0
    const serializedBytes = Buffer.byteLength(svg?.outerHTML ?? '', 'utf8')

    expect(pathCount).toBeGreaterThanOrEqual(20)
    expect(pathCount).toBeLessThanOrEqual(45)
    expect(primitiveCount).toBeLessThanOrEqual(95)
    expect(serializedBytes).toBeLessThan(14_000)
    expect(svg?.querySelectorAll('filter, linearGradient, radialGradient')).toHaveLength(0)

    const css = readFileSync(path.join(ROOT_DIR, 'src/styles/tree.css'), 'utf8')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/\brgba?\s*\(/)
    expect(css).toContain('var(--color-brand)')
    expect(css).toContain('var(--color-line-strong)')
  })

  it('funciona completo sin GSAP y ofrece leyenda HTML accesible para las tres secciones', () => {
    const { container } = render(<NarrativeTree />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'El árbol de mi trayectoria' }),
    ).toBeVisible()
    // Sin párrafos explicativos arriba del árbol: el título y la metáfora hablan solos.
    expect(container.querySelectorAll('section[data-narrative-tree] > p')).toHaveLength(0)

    const legend = container.querySelector<HTMLElement>('[data-tree-legend]')
    expect(legend).not.toBeNull()
    if (!legend) return

    for (const section of getTree().sections) {
      expect(within(legend).getByText(section.headline)).toBeVisible()
    }
    expect(within(legend).getAllByText('3 nodos')).toHaveLength(2)
    expect(within(legend).getByText('4 nodos')).toBeVisible()
  })

  it('expone renderAnchor para que F017 envuelva cada anclaje sin tocar el arte base', () => {
    const { container } = render(
      <TreeSvg
        renderAnchor={(node, defaultMarker) => <g data-custom-wrapper={node.id}>{defaultMarker}</g>}
      />,
    )

    expect(container.querySelectorAll('[data-custom-wrapper]')).toHaveLength(getTreeNodes().length)
  })
})
