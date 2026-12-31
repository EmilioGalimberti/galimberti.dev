import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { contactSource } from '../../src/data/contact'
import { resolveContact } from '../../src/lib/contact'
import { heroHalftone } from '../../src/lib/halftone'
import { heroBuckets, heroSrcset, type HeroBucket } from '../../src/lib/hero'
import { Home } from '../../src/pages/Home'

/**
 * Home con el hero de F007. Lo que se puede afirmar sin navegador: estructura del
 * `<picture>`, atributos de prioridad, texto real y ausencia de enlaces inventados.
 * La composición medida (rostro, contraste, LCP) está en tests/e2e/hero.spec.ts.
 */

describe('Home con hero (F007)', () => {
  it('muestra nombre y formación como encabezado principal', () => {
    const { container } = render(<Home />)
    const hero = container.querySelector<HTMLElement>('[data-hero]')
    expect(hero).not.toBeNull()
    if (!hero) return

    expect(within(hero).getByRole('heading', { level: 1 })).toHaveTextContent(
      'Galimberti, Emilio Andrés',
    )
    expect(within(hero).getByText('Estudiante de Ingeniería en Sistemas')).toBeVisible()
  })

  it('presenta las secciones principales de la home sin carteles de prototipo', () => {
    const { container } = render(<Home />)

    // Desde F004 el `<main>` y el `<footer id="contacto">` pertenecen al shell;
    // la home compone `#trayectoria` (árbol solo con su título), `#proyectos` y `#sobre-mi`.
    for (const id of ['trayectoria', 'proyectos', 'sobre-mi']) {
      expect(container.querySelector(`section#${id}`)).not.toBeNull()
    }
    expect(container.querySelector('section#contacto')).toBeNull()
    expect(container.textContent).not.toMatch(/sitio en construcción|contenido de prototipo/i)
  })

  it('no publica enlaces externos ni contactos inventados', () => {
    const { container } = render(<Home />)

    // Regla 6 de AGENTS.md: solo enlaces internos (`/articulos/:slug`), anclas
    // internas válidas (`#arbol-*`) o canales confirmados por `resolveContact()`.
    const allowedExternal = new Set(resolveContact(contactSource).map((entry) => entry.href))
    const links = Array.from(container.querySelectorAll('a[href]'))
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      const href = link.getAttribute('href') ?? ''
      if (/^https?:/.test(href)) {
        expect(allowedExternal.has(href), `enlace externo no autorizado: ${href}`).toBe(true)
      } else {
        expect(href).toMatch(/^(?:\/articulos\/[a-z0-9-]+|#arbol-(?:raiz|tronco|fruto))$/)
      }
    }
    expect(container.textContent).not.toMatch(/mailto:|example\.com|hola@/i)
  })

  it('ofrece un source por bucket y formato, AVIF primero', () => {
    const { container } = render(<Home />)
    const sources = Array.from(container.querySelectorAll('picture source'))
    const expected = (['avif', 'webp'] as const).flatMap((format) =>
      heroBuckets.map(
        (bucket) => `${format}|${bucket.media}|${heroSrcset(bucket, format)}|${bucket.sizes}`,
      ),
    )

    // Se compara la cadena completa: si un srcset se arma con rutas copiadas en vez
    // de salir del manifiesto, esta aserción lo nota.
    expect(
      sources.map(
        (source) =>
          `${source.getAttribute('type')?.split('/')[1]}|${source.getAttribute('media')}|${source.getAttribute('srcset')}|${source.getAttribute('sizes')}`,
      ),
    ).toEqual(expected)
    expect(sources).toHaveLength(heroBuckets.length * 2)
  })

  it('el `<img>` es contenido prioritario y describe la foto real', () => {
    render(<Home />)
    const image = screen.getByRole('img')

    expect(image).toHaveAttribute('loading', 'eager')
    expect(image).toHaveAttribute('fetchpriority', 'high')
    expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(image.getAttribute('height'))).toBeGreaterThan(0)
    expect(image.getAttribute('alt')).toMatch(/notebook/)
    expect(image.getAttribute('alt')).toMatch(/sillón|ventana/)
  })

  it('el hero es la primera sección de la home y no es un enlace', () => {
    const { container } = render(<Home />)
    const main = container.querySelector('[data-hero]')

    expect(main).not.toBeNull()
    expect(main?.tagName).toBe('SECTION')
    expect(main?.querySelectorAll('a, button')).toHaveLength(0)
    // El indicador de scroll es decorativo: no puede anunciar un destino que no existe.
    expect(main?.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })

  it('declara las capas interactivas del cursor por bucket con su geometría y aislamiento', () => {
    const { container } = render(<Home />)
    const fields = Array.from(container.querySelectorAll('[data-hero-cursor-field]'))
    const chromas = Array.from(container.querySelectorAll('[data-hero-cursor-chroma]'))

    expect(fields.map((layer) => layer.getAttribute('data-hero-bucket'))).toEqual([
      'phone',
      'tall',
      'wide',
    ])
    expect(chromas.map((layer) => layer.getAttribute('data-hero-bucket'))).toEqual([
      'phone',
      'tall',
      'wide',
    ])
    for (const layer of fields) {
      const id = (layer.getAttribute('data-hero-bucket') ?? 'wide') as HeroBucket['id']
      const geometry = heroHalftone[id]
      const style = layer.getAttribute('style') ?? ''
      expect(style).toContain(`--hero-field-pitch: ${geometry.fieldPitch}px`)
      expect(style).toContain(`--hero-cursor-radius: ${geometry.cursorRadius}px`)
      expect(style).toContain('--hero-cursor-face-mask: url("data:image/svg+xml,')
      expect(style).toContain('--hero-halftone-mask-position')
      expect(layer.getAttribute('aria-hidden')).toBe('true')
    }
    // La sección aísla la mezcla: `screen`/`multiply` no deben escapar del hero.
    expect(container.querySelector('[data-hero]')?.className).toContain('isolate')
  })
})
