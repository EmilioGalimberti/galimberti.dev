import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { NarrativeTree } from '../../src/components/tree/NarrativeTree'
import { getTree, getTreeNodes } from '../../src/lib/tree'

function renderHomeWithRouter() {
  const router = createMemoryRouter(routes, { initialEntries: [paths.home] })
  const view = render(<RouterProvider router={router} />)
  return { router, ...view }
}

describe('nodos interactivos, previews y navegación del árbol (F017)', () => {
  it('renderiza cada uno de los 10 nodos como enlace real con href canónico y nombre accesible', () => {
    const tree = getTree()
    const sectionLabels = new Map(tree.sections.map((group) => [group.section, group.label]))
    const { container } = render(<NarrativeTree />)

    const links = Array.from(container.querySelectorAll<SVGAElement>('a[data-tree-node-link]'))
    expect(links).toHaveLength(tree.nodes.length)

    for (const node of tree.nodes) {
      const link = container.querySelector<SVGAElement>(`a[data-tree-node-link="${node.id}"]`)
      expect(link, `debe existir el enlace real del nodo ${node.id}`).not.toBeNull()
      expect(link?.getAttribute('href')).toBe(node.href)
      expect(link?.getAttribute('aria-label')).toBe(
        `${node.title} — ${sectionLabels.get(node.section)}`,
      )
      expect(link?.querySelector('.tree-node-caption')?.textContent?.trim().length).toBeGreaterThan(
        0,
      )
    }
  })

  it('muestra el mismo preview equivalente al hacer hover y al enfocar con teclado', () => {
    const [firstNode, secondNode] = getTreeNodes()
    expect(firstNode).toBeDefined()
    expect(secondNode).toBeDefined()
    if (!firstNode || !secondNode) return

    const { container } = render(<NarrativeTree />)
    const firstLink = container.querySelector<SVGAElement>(
      `a[data-tree-node-link="${firstNode.id}"]`,
    )
    const secondLink = container.querySelector<SVGAElement>(
      `a[data-tree-node-link="${secondNode.id}"]`,
    )
    expect(firstLink).not.toBeNull()
    expect(secondLink).not.toBeNull()
    if (!firstLink || !secondLink) return

    expect(screen.queryByRole('tooltip')).toBeNull()

    // Hover con puntero fino
    fireEvent.pointerEnter(firstLink, { pointerType: 'mouse' })
    const hoverTooltip = screen.getByRole('tooltip')
    expect(hoverTooltip).toHaveAttribute('data-tree-preview-node', firstNode.id)
    expect(hoverTooltip).toHaveTextContent(firstNode.title)
    expect(hoverTooltip).toHaveTextContent(firstNode.summary)
    expect(hoverTooltip).not.toHaveTextContent(/prototipo/i)
    expect(firstLink.getAttribute('aria-describedby')).toBeTruthy()
    const hoverSnapshot = hoverTooltip.textContent

    fireEvent.pointerLeave(firstLink, { pointerType: 'mouse' })
    expect(screen.queryByRole('tooltip')).toBeNull()

    // Foco con teclado sobre el mismo nodo: contenido equivalente + instantáneo
    fireEvent.focus(firstLink)
    const focusTooltip = screen.getByRole('tooltip')
    expect(focusTooltip).toHaveAttribute('data-tree-preview-node', firstNode.id)
    expect(focusTooltip).toHaveAttribute('data-instant', 'true')
    expect(focusTooltip.textContent).toBe(hoverSnapshot)

    // Escape cierra el preview sin perder ni bloquear el foco
    fireEvent.keyDown(firstLink, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()

    // Tab hacia el siguiente nodo vuelve a abrir el preview
    fireEvent.blur(firstLink)
    fireEvent.focus(secondLink)
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-tree-preview-node', secondNode.id)
  })

  it('no exige hover ni abre preview al tocar con pointerType touch', () => {
    const [node] = getTreeNodes()
    expect(node).toBeDefined()
    if (!node) return

    const { container } = render(<NarrativeTree />)
    const link = container.querySelector<SVGAElement>(`a[data-tree-node-link="${node.id}"]`)
    expect(link).not.toBeNull()
    if (!link) return

    fireEvent.pointerEnter(link, { pointerType: 'touch' })
    expect(screen.queryByRole('tooltip')).toBeNull()

    fireEvent.pointerDown(link, { pointerType: 'touch' })
    fireEvent.focus(link)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('navega al artículo correspondiente al hacer click primario sin perder la integridad del router', async () => {
    const targetNode = getTreeNodes().find((node) => node.id === 'fruto-agenda')
    expect(targetNode).toBeDefined()
    if (!targetNode) return

    const { container } = renderHomeWithRouter()
    const link = container.querySelector<SVGAElement>(`a[data-tree-node-link="${targetNode.id}"]`)
    expect(link).not.toBeNull()
    if (!link) return

    fireEvent.click(link, { button: 0 })

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(targetNode.title)
    })
  })
})
