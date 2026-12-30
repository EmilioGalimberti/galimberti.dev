import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { NarrativeTree } from '../../src/components/tree/NarrativeTree'
import { getTree, getTreeNodes } from '../../src/lib/tree'
import {
  formatArticleCountLabel,
  getMobileDiagramPaths,
  getMobileDiagramStrata,
  getMobileSectionAnchorId,
  MOBILE_DIAGRAM_SECTION_ORDER,
  MOBILE_TREE_VIEWBOX,
  MOBILE_TREE_VIEWBOX_ATTR,
} from '../../src/lib/tree-mobile'

function renderHomeWithRouter() {
  const router = createMemoryRouter(routes, { initialEntries: [paths.home] })
  const view = render(<RouterProvider router={router} />)
  return { router, ...view }
}

describe('árbol mobile simplificado y lista equivalente (F018)', () => {
  it('deriva los estratos y trazos del diagrama mobile directamente desde ResolvedTree', () => {
    const tree = getTree()
    const strata = getMobileDiagramStrata(tree)
    const diagramPaths = getMobileDiagramPaths(strata)

    expect(strata.map((item) => item.section)).toEqual([...MOBILE_DIAGRAM_SECTION_ORDER])

    const expectedCounts = new Map(
      tree.sections.map((group) => [group.section, group.nodes.length]),
    )
    for (const stratum of strata) {
      expect(stratum.count).toBe(expectedCounts.get(stratum.section))
      expect(stratum.markers).toHaveLength(stratum.count)
      expect(stratum.anchorId).toBe(getMobileSectionAnchorId(stratum.section))

      for (const marker of stratum.markers) {
        expect(marker.x).toBeGreaterThan(0)
        expect(marker.x).toBeLessThan(MOBILE_TREE_VIEWBOX.width)
        expect(marker.y).toBeGreaterThan(0)
        expect(marker.y).toBeLessThan(MOBILE_TREE_VIEWBOX.height)
      }
    }

    // 2 trazos base (horizonte + eje central) + 1 conexión por cada nodo del árbol
    expect(diagramPaths).toHaveLength(2 + tree.nodes.length)
    expect(formatArticleCountLabel(1)).toBe('1 artículo')
    expect(formatArticleCountLabel(3)).toBe('3 artículos')
  })

  it('mantiene paridad automática 1:1 entre los destinos del árbol desktop y la lista mobile', () => {
    const tree = getTree()
    const { container } = render(<NarrativeTree tree={tree} />)

    const desktopLinks = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('[data-tree-desktop] a[data-tree-node-link]'),
    ).map((anchor) => ({
      id: anchor.getAttribute('data-tree-node-link'),
      section: anchor.getAttribute('data-tree-node-section'),
      href: anchor.getAttribute('href'),
    }))

    const mobileLinks = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('[data-tree-mobile] a[data-tree-mobile-link]'),
    ).map((anchor) => ({
      id: anchor.getAttribute('data-tree-mobile-link'),
      section: anchor.getAttribute('data-tree-mobile-section'),
      href: anchor.getAttribute('href'),
    }))

    expect(desktopLinks).toHaveLength(tree.nodes.length)
    expect(mobileLinks).toHaveLength(tree.nodes.length)
    expect(mobileLinks).toEqual(desktopLinks)
  })

  it('agrupa los artículos por raíces, tronco y frutos usando los mismos datos sin requerir hover', () => {
    const tree = getTree()
    const { container } = render(<NarrativeTree tree={tree} />)

    const mobileRoot = container.querySelector<HTMLElement>('[data-tree-mobile]')
    expect(mobileRoot).not.toBeNull()
    if (!mobileRoot) return

    const diagram = mobileRoot.querySelector<SVGSVGElement>('svg[data-tree-mobile-diagram]')
    expect(diagram).not.toBeNull()
    expect(diagram?.getAttribute('viewBox')).toBe(MOBILE_TREE_VIEWBOX_ATTR)
    expect(diagram?.getAttribute('aria-hidden')).toBe('true')
    expect(mobileRoot.querySelectorAll('img, image, canvas')).toHaveLength(0)
    expect(diagram?.querySelectorAll('[data-tree-mobile-marker]')).toHaveLength(tree.nodes.length)

    // Índice rápido por nivel apunta a los tres grupos reales
    const nav = within(mobileRoot).getByRole('navigation', { name: 'Niveles del árbol' })
    for (const section of MOBILE_DIAGRAM_SECTION_ORDER) {
      const jump = nav.querySelector<HTMLAnchorElement>(`a[data-tree-mobile-jump="${section}"]`)
      expect(jump).not.toBeNull()
      expect(jump?.getAttribute('href')).toBe(`#${getMobileSectionAnchorId(section)}`)
    }

    // Grupos en orden narrativo canónico (raíces → tronco → frutos) con resúmenes visibles sin tooltip
    const groups = Array.from(mobileRoot.querySelectorAll<HTMLElement>('[data-tree-mobile-group]'))
    expect(groups.map((el) => el.getAttribute('data-tree-mobile-group'))).toEqual(
      tree.sections.map((section) => section.section),
    )

    for (const sectionGroup of tree.sections) {
      const groupEl = mobileRoot.querySelector<HTMLElement>(
        `#${getMobileSectionAnchorId(sectionGroup.section)}`,
      )
      expect(groupEl).not.toBeNull()
      if (!groupEl) continue

      expect(
        within(groupEl).getByRole('heading', { level: 3, name: sectionGroup.label }),
      ).toBeVisible()
      expect(within(groupEl).getByText(sectionGroup.headline)).toBeVisible()
      expect(
        within(groupEl).getByText(formatArticleCountLabel(sectionGroup.nodes.length)),
      ).toBeVisible()

      for (const node of sectionGroup.nodes) {
        const link = within(groupEl).getByRole('link', { name: node.title })
        expect(link).toHaveAttribute('href', node.href)
        expect(link).toHaveAccessibleDescription(node.summary)
        expect(within(link).getByText(node.summary)).toBeVisible()
      }
    }

    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('navega al artículo correspondiente al activar un enlace de la lista mobile', async () => {
    const targetNode = getTreeNodes().find((node) => node.id === 'tronco-flujo-web')
    expect(targetNode).toBeDefined()
    if (!targetNode) return

    const { container } = renderHomeWithRouter()
    const mobileLink = container.querySelector<HTMLAnchorElement>(
      `a[data-tree-mobile-link="${targetNode.id}"]`,
    )
    expect(mobileLink).not.toBeNull()
    if (!mobileLink) return

    fireEvent.click(mobileLink, { button: 0 })

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(targetNode.title)
    })
  })
})
