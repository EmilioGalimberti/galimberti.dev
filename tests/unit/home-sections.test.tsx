import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { SiteFooter } from '../../src/components/layout/SiteFooter'
import { contactSource } from '../../src/data/contact'
import { prototypeHomeContent } from '../../src/data/prototype-home'
import { resolveContact, type ContactSource } from '../../src/lib/contact'
import {
  formatTopicTag,
  getConfirmedProfileFacts,
  getFeaturedProjects,
  getHomeSection,
  getHomeSectionsMap,
  HOME_SECTION_IDS,
  HOME_SECTION_NAV_LABELS,
} from '../../src/lib/home-sections'
import { getTree } from '../../src/lib/tree'
import { Home } from '../../src/pages/Home'

function renderHomeWithRouter() {
  const router = createMemoryRouter(routes, { initialEntries: [paths.home] })
  const view = render(<RouterProvider router={router} />)
  return { router, ...view }
}

describe('secciones de home y presentación para RR. HH. (F021, D024)', () => {
  it('renderiza los cuatro destinos de navegación con IDs únicos, árbol sin sobre-explicación y jerarquía de headings sin saltos', () => {
    const { container } = renderHomeWithRouter()

    // Los cuatro anchors canónicos existen en orden: #trayectoria, #proyectos, #sobre-mi y #contacto (footer).
    const orderedAnchorIds = Array.from(container.querySelectorAll<HTMLElement>('[id]'))
      .map((el) => el.id)
      .filter((id) => (HOME_SECTION_IDS as readonly string[]).includes(id))
    expect(orderedAnchorIds).toEqual([...HOME_SECTION_IDS])

    for (const id of HOME_SECTION_IDS) {
      const matches = container.querySelectorAll(`#${id}`)
      expect(matches, `el ID #${id} debe ser único`).toHaveLength(1)

      const targetEl = matches[0] as HTMLElement
      expect(targetEl.className).toContain('scroll-mt-')

      if (id === 'contacto') {
        expect(targetEl.tagName).toBe('FOOTER')
        expect(targetEl.querySelector('nav[aria-label="Contacto"]')).not.toBeNull()
      } else {
        expect(targetEl.tagName).toBe('SECTION')
        const labelledBy = targetEl.getAttribute('aria-labelledby')
        expect(labelledBy).toBeTruthy()
        const heading = labelledBy ? container.querySelector(`#${labelledBy}`) : null
        expect(heading?.tagName).toBe('H2')
        expect(heading?.textContent?.trim()).toBe(getHomeSection(id).title)
      }
    }

    // `#trayectoria` es directamente el árbol con su título, sin párrafos introductorios encima.
    const treeSection = container.querySelector<HTMLElement>('section#trayectoria')
    expect(treeSection?.hasAttribute('data-narrative-tree')).toBe(true)
    expect(treeSection?.querySelectorAll(':scope > p')).toHaveLength(0)

    // No existe una sección `#contacto` duplicada dentro de `<main>`.
    expect(container.querySelector('main #contacto')).toBeNull()

    // Ningún atributo `id` duplicado en toda la home.
    const allIds = Array.from(container.querySelectorAll('[id]')).map((el) => el.id)
    expect(new Set(allIds).size).toBe(allIds.length)

    // Jerarquía de headings coherente: un único H1 y cero saltos de nivel (h1 -> h2 -> h3).
    const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((el) =>
      Number(el.tagName.slice(1)),
    )
    expect(headings.filter((level) => level === 1)).toHaveLength(1)
    expect(headings[0]).toBe(1)
    for (let index = 1; index < headings.length; index += 1) {
      const previous = headings[index - 1] ?? 1
      const current = headings[index] ?? 1
      expect(
        current,
        `salto de heading de H${previous} a H${current} en índice ${index}`,
      ).toBeLessThanOrEqual(previous + 1)
    }
  })

  it('no muestra carteles, badges ni textos de prototipo o MVP en la interfaz visible (D024)', () => {
    const { container } = renderHomeWithRouter()

    expect(container.querySelector('[data-prototype-notice]')).toBeNull()
    expect(container.querySelector('[data-placeholder-badge]')).toBeNull()
    expect(container.textContent).not.toMatch(
      /\b(?:prototipo|mvp|proyecto demo|ejemplo ficticio|texto de muestra|fixture|sitio en construcción)\b/i,
    )
  })

  it('expone en #proyectos exactamente los casos de estudio de la banda fruto sin duplicar contenido ni hardcodear slugs', () => {
    const tree = getTree()
    const frutoNodes = tree.sections.find((group) => group.section === 'fruto')?.nodes ?? []
    const featured = getFeaturedProjects(tree)

    expect(featured).toHaveLength(frutoNodes.length)
    expect(featured.map((item) => item.href)).toEqual(frutoNodes.map((node) => node.href))

    const { container } = render(<Home />)
    const projectsSection = container.querySelector<HTMLElement>('section#proyectos')
    expect(projectsSection).not.toBeNull()
    if (!projectsSection) return

    // `#proyectos` va directo al índice sin párrafos introductorios ni meta-copy redundante.
    expect(projectsSection.querySelector('[data-home-section-prose]')).toBeNull()
    expect(
      within(projectsSection).getByRole('heading', { level: 2, name: 'Proyectos' }),
    ).toBeVisible()
    expect(within(projectsSection).getByText(`${frutoNodes.length} casos de estudio`)).toBeVisible()
    expect(projectsSection.textContent).not.toMatch(/coronan el árbol|explicados con claridad/i)

    const links = Array.from(
      projectsSection.querySelectorAll<HTMLAnchorElement>('a[data-home-project-link]'),
    )
    expect(links).toHaveLength(frutoNodes.length)

    for (const node of frutoNodes) {
      const link = projectsSection.querySelector<HTMLAnchorElement>(
        `a[data-home-project-link="${node.id}"]`,
      )
      expect(link).not.toBeNull()
      if (!link) continue

      expect(link.getAttribute('href')).toBe(node.href)
      expect(within(link).getByRole('heading', { level: 3, name: node.title })).toBeVisible()
      expect(within(link).getByText(node.summary)).toBeVisible()
      expect(within(link).queryByText(/prototipo|proyecto-demo/i)).toBeNull()
    }
  })

  it('abre el artículo completo al activar un proyecto desde #proyectos dentro del router', async () => {
    const [firstProject] = getFeaturedProjects()
    expect(firstProject).toBeDefined()
    if (!firstProject) return

    const { container } = renderHomeWithRouter()
    const link = container.querySelector<HTMLAnchorElement>(
      `section#proyectos a[data-home-project-link="${firstProject.id}"]`,
    )
    expect(link).not.toBeNull()
    if (!link) return

    fireEvent.click(link, { button: 0 })

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(firstProject.title)
    })
  })

  it('presenta en #sobre-mi la ficha de datos confirmados sin afirmaciones inventadas ni avisos de prototipo', () => {
    const { container } = render(<Home />)

    const aboutSection = container.querySelector<HTMLElement>('section#sobre-mi')
    expect(aboutSection).not.toBeNull()
    if (!aboutSection) return

    const factsList = aboutSection.querySelector<HTMLElement>('[data-confirmed-profile-facts]')
    expect(factsList).not.toBeNull()
    if (!factsList) return

    for (const fact of getConfirmedProfileFacts()) {
      expect(within(factsList).getByText(fact.label)).toBeVisible()
      expect(within(factsList).getByText(fact.value)).toBeVisible()
    }
    expect(aboutSection.textContent).not.toMatch(/prototipo|mvp|antes del lanzamiento/i)
  })

  it('concentra #contacto en SiteFooter sin formularios ni duplicación y responde a configs completas y vacías', () => {
    const { container, rerender } = render(<SiteFooter />)
    const footer = container.querySelector<HTMLElement>('footer#contacto')
    expect(footer).not.toBeNull()
    if (!footer) return

    // Sin formulario de contacto (fuera del alcance actual según D009).
    expect(footer.querySelectorAll('form, input, textarea')).toHaveLength(0)

    const expected = resolveContact(contactSource)
    const links = Array.from(footer.querySelectorAll<HTMLAnchorElement>('a[data-contact]'))
    expect(links.map((el) => el.getAttribute('href'))).toEqual(expected.map((item) => item.href))
    expect(footer.querySelector('a[href^="mailto:"]')).toBeNull()

    // Configuración completa incluyendo email real: aparece en orden canónico.
    const completeSource: ContactSource = {
      ...contactSource,
      email: 'hola@galimberti.dev',
    }
    rerender(<SiteFooter source={completeSource} />)
    const emailLink = container.querySelector<HTMLAnchorElement>(
      'footer#contacto a[data-contact="email"]',
    )
    expect(emailLink).not.toBeNull()
    expect(emailLink?.getAttribute('href')).toBe('mailto:hola@galimberti.dev')
    expect(emailLink).toHaveTextContent('Email')

    // Configuración vacía: omite la navegación de contacto sin dejar enlaces rotos.
    rerender(<SiteFooter source={{}} />)
    expect(container.querySelectorAll('footer#contacto a[data-contact]')).toHaveLength(0)
    expect(container.querySelector('footer#contacto nav[aria-label="Contacto"]')).toBeNull()
  })

  it('cubre utilidades de datos y etiquetas legibles de la home', () => {
    const map = getHomeSectionsMap()
    expect(Object.keys(map)).toEqual([...HOME_SECTION_IDS])
    expect(HOME_SECTION_NAV_LABELS).toEqual({
      trayectoria: 'Trayectoria',
      proyectos: 'Proyectos',
      'sobre-mi': 'Sobre mí',
      contacto: 'Contacto',
    })

    expect(formatTopicTag('organizacion')).toBe('Organización')
    expect(formatTopicTag('busqueda')).toBe('Búsqueda')
    expect(formatTopicTag('diseno-responsive')).toBe('Diseno responsive')
    expect(formatTopicTag('   ')).toBe('')

    expect(() =>
      getHomeSection('contacto', {
        ...prototypeHomeContent,
        sections: prototypeHomeContent.sections.filter((section) => section.id !== 'contacto'),
      }),
    ).toThrow(/contacto/)
  })
})
