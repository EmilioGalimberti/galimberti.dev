import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { contactSource } from '../../src/data/contact'
import { prototypeHomeContent } from '../../src/data/prototype-home'
import { resolveContact, type ContactSource } from '../../src/lib/contact'
import {
  formatContactDisplayTarget,
  formatTopicTag,
  getConfirmedProfileFacts,
  getFeaturedProjects,
  getHomeContactChannels,
  getHomeSection,
  getHomeSectionsMap,
  hasPrototypeContent,
  HOME_SECTION_IDS,
  HOME_SECTION_NAV_LABELS,
} from '../../src/lib/home-sections'
import type { PrototypeHomeContent } from '../../src/lib/prototype-content'
import { getTree } from '../../src/lib/tree'
import { Home } from '../../src/pages/Home'

function renderHomeWithRouter() {
  const router = createMemoryRouter(routes, { initialEntries: [paths.home] })
  const view = render(<RouterProvider router={router} />)
  return { router, ...view }
}

describe('secciones de home y presentación para RR. HH. (F021)', () => {
  it('renderiza las cuatro secciones de navegación con IDs únicos, landmarks y jerarquía de headings sin saltos', () => {
    const { container } = render(<Home />)

    // Todas las secciones de navegación existen en orden canónico con IDs únicos.
    const sections = Array.from(
      container.querySelectorAll<HTMLElement>('section[data-home-section]'),
    )
    expect(sections.map((section) => section.id)).toEqual([...HOME_SECTION_IDS])

    for (const id of HOME_SECTION_IDS) {
      const matches = container.querySelectorAll(`#${id}`)
      expect(matches, `el ID #${id} debe ser único`).toHaveLength(1)

      const sectionEl = matches[0] as HTMLElement
      const labelledBy = sectionEl.getAttribute('aria-labelledby')
      expect(labelledBy).toBe(`${id}-heading`)
      const heading = container.querySelector(`#${labelledBy}`)
      expect(heading?.tagName).toBe('H2')
      expect(heading?.textContent?.trim()).toBe(getHomeSection(id).title)
      expect(sectionEl.className).toContain('scroll-mt-')
    }

    // Ningún atributo `id` duplicado en toda la home.
    const allIds = Array.from(container.querySelectorAll('[id]')).map((el) => el.id)
    expect(new Set(allIds).size).toBe(allIds.length)

    // Jerarquía de headings coherente: un único H1 y cero saltos de nivel (h1 -> h2 -> h3 -> h4).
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
      expect(within(link).getByText('Ejemplo de prototipo')).toBeVisible()
      // Las etiquetas técnicas internas de prototipo no contaminan los chips visibles.
      expect(within(link).queryByText(/^proyecto-demo$/i)).toBeNull()
      expect(within(link).queryByText(/^prototipo$/i)).toBeNull()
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

  it('separa los datos confirmados del texto de prototipo en #sobre-mi y oculta avisos cuando deja de ser prototipo', () => {
    const { container, rerender } = render(<Home />)

    expect(container.querySelector('[data-prototype-notice]')).not.toBeNull()
    expect(container.querySelectorAll('[data-placeholder-badge]')).toHaveLength(
      HOME_SECTION_IDS.length,
    )

    const aboutSection = container.querySelector<HTMLElement>('section#sobre-mi')
    expect(aboutSection).not.toBeNull()
    if (!aboutSection) return

    const factsList = aboutSection.querySelector<HTMLElement>('[data-confirmed-profile-facts]')
    expect(factsList).not.toBeNull()
    if (!factsList) return

    for (const fact of getConfirmedProfileFacts(true)) {
      expect(within(factsList).getByText(fact.label)).toBeVisible()
      expect(within(factsList).getByText(fact.value)).toBeVisible()
    }
    expect(within(aboutSection).getByText(/Nota de prototipo/i)).toBeVisible()

    // Si en el release se reemplazan los placeholders por contenido confirmado,
    // los marcadores de prototipo desaparecen sin editar componentes visuales.
    const confirmedContent: PrototypeHomeContent = {
      placeholderBanner: { ...prototypeHomeContent.placeholderBanner, isPlaceholder: false },
      bands: prototypeHomeContent.bands.map((band) => ({ ...band, isPlaceholder: false })),
      sections: prototypeHomeContent.sections.map((section) => ({
        ...section,
        isPlaceholder: false,
      })),
    }

    rerender(<Home content={confirmedContent} />)
    expect(container.querySelector('[data-prototype-notice]')).toBeNull()
    expect(container.querySelectorAll('[data-placeholder-badge]')).toHaveLength(0)
  })

  it('muestra en #contacto solo canales confirmados (sin formularios ni enlaces inventados) y soporta configuraciones completas y vacías', () => {
    const { container, rerender } = render(<Home />)
    const contactSection = container.querySelector<HTMLElement>('section#contacto')
    expect(contactSection).not.toBeNull()
    if (!contactSection) return

    // Sin formulario de contacto (fuera del MVP según docs/PROJECT_OVERVIEW.md).
    expect(contactSection.querySelectorAll('form, input, textarea')).toHaveLength(0)

    const expected = resolveContact(contactSource)
    const links = Array.from(
      contactSection.querySelectorAll<HTMLAnchorElement>('a[data-home-contact]'),
    )
    expect(links.map((el) => el.getAttribute('href'))).toEqual(expected.map((item) => item.href))
    expect(contactSection.querySelector('a[href^="mailto:"]')).toBeNull()

    // Configuración completa incluyendo email real: aparece en orden canónico.
    const completeSource: ContactSource = {
      ...contactSource,
      email: 'hola@galimberti.dev',
    }
    rerender(<Home contact={completeSource} />)
    const emailLink = container.querySelector<HTMLAnchorElement>(
      'section#contacto a[data-home-contact="email"]',
    )
    expect(emailLink).not.toBeNull()
    expect(emailLink?.getAttribute('href')).toBe('mailto:hola@galimberti.dev')
    expect(emailLink).toHaveTextContent('hola@galimberti.dev')

    // Configuración vacía: estado vacío honesto sin enlaces rotos.
    rerender(<Home contact={{}} />)
    expect(container.querySelectorAll('section#contacto a[data-home-contact]')).toHaveLength(0)
    expect(container.querySelector('[data-home-contact-empty]')).not.toBeNull()
  })

  it('cubre utilidades de datos, etiquetas legibles y destinos de contacto', () => {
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

    const channels = getHomeContactChannels({
      email: 'emilio@galimberti.dev',
      github: 'https://github.com/EmilioGalimberti',
      linkedin: 'www.linkedin.com/in/emiliogalimberti',
      cv: 'https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view?usp=sharing',
    })
    expect(channels.map((item) => item.displayTarget)).toEqual([
      'emilio@galimberti.dev',
      'github.com/EmilioGalimberti',
      'linkedin.com/in/emiliogalimberti',
      'PDF en Google Drive',
    ])
    expect(
      formatContactDisplayTarget({
        key: 'cv',
        label: 'CV',
        href: '/cv/emilio.pdf',
        kind: 'file',
      }),
    ).toBe('/cv/emilio.pdf')

    expect(hasPrototypeContent()).toBe(true)
    expect(() =>
      getHomeSection('contacto', {
        ...prototypeHomeContent,
        sections: prototypeHomeContent.sections.filter((section) => section.id !== 'contacto'),
      }),
    ).toThrow(/contacto/)
  })
})
