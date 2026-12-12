import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { heroBuckets, heroSrcset } from '../../src/lib/hero'
import { Home } from '../../src/pages/Home'

/**
 * Home con el hero de F007. Lo que se puede afirmar sin navegador: estructura del
 * `<picture>`, atributos de prioridad, texto real y ausencia de enlaces inventados.
 * La composición medida (rostro, contraste, LCP) está en tests/e2e/hero.spec.ts.
 */

describe('Home con hero (F007)', () => {
  it('muestra nombre y formación como encabezado principal', () => {
    render(<Home />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Galimberti, Emilio Andrés')
    expect(screen.getByText('Estudiante de Ingeniería en Sistemas')).toBeVisible()
  })

  it('declara que el sitio sigue en construcción', () => {
    render(<Home />)

    // Desde F004 el `<main>` pertenece al shell: la home solo aporta contenido.
    expect(screen.getByText(/^Sitio en construcción/)).toBeVisible()
  })

  it('no publica enlaces ni contactos inventados', () => {
    const { container } = render(<Home />)

    // Regla 6 de AGENTS.md: sin email, LinkedIn, GitHub o CV ficticios.
    expect(container.querySelector('a')).toBeNull()
    expect(container.textContent).not.toMatch(/mailto:|linkedin\.com|github\.com|\.pdf/i)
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
})
