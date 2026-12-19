import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router'
import type { DataRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { contactSource } from '../../src/data/contact'
import { getArticleBySlug } from '../../src/lib/articles'
import { resolveContact } from '../../src/lib/contact'
import { siteTitle } from '../../src/lib/use-document-title'

const sampleSlug = 'fruto-agenda-taller-demo'
const sampleArticlePath = paths.article(sampleSlug)
const sampleArticleTitle = getArticleBySlug(sampleSlug)?.frontmatter.title ?? ''

/**
 * Shell y navegación (F004) sobre el mismo array de rutas de la aplicación.
 *
 * Criterios cubiertos: existen home, ruta de artículo y fallback 404; el header no
 * es fijo ni sticky; la navegación tiene foco y título predecibles; no hay anchors
 * muertos. Lo que necesita CSS real (scroll, anillo, layout) está en tests/e2e.
 */

function renderShell(initialPath: string): DataRouter {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  render(<RouterProvider router={router} />)
  return router
}

async function goTo(router: DataRouter, to: string) {
  await act(async () => {
    await router.navigate(to)
  })
}

describe('shell compartido (F004)', () => {
  it('pinta la marca, un solo main y el outlet de la home', () => {
    renderShell(paths.home)

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'galimberti.dev' })).toHaveAttribute(
      'href',
      paths.home,
    )
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Galimberti, Emilio Andrés')
  })

  it('el shell no fija el header ni se pone encima del contenido', () => {
    renderShell(paths.home)

    const header = screen.getByRole('banner')
    const markup = header.outerHTML + (header.parentElement?.className ?? '')

    // D012: nada del shell puede acompañar el scroll.
    expect(markup).not.toMatch(/\b(fixed|sticky)\b/)
    expect(markup).not.toMatch(/\b(z-\d+|absolute)\b/)
    expect(header.getAttribute('style')).toBeNull()
  })

  it.each([paths.home, sampleArticlePath, '/articulos/slug-inexistente', '/no-existe'])(
    'en %s no queda ningún anchor muerto',
    async (pathname) => {
      renderShell(pathname)

      await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toBeVisible())

      const anchors = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]'))
      expect(anchors.length).toBeGreaterThan(0)
      // Enlaces externos válidos conocidos: los que produce la config de contacto.
      const allowedExternal = new Set(resolveContact(contactSource).map((entry) => entry.href))

      for (const anchor of anchors) {
        const href = anchor.getAttribute('href') ?? ''
        if (href.startsWith('#')) {
          const target = document.getElementById(href.slice(1))
          expect(target, `anchor #${href.slice(1)} sin destino`).not.toBeNull()
        } else if (/^https?:/.test(href)) {
          // Un enlace fuera del sitio solo existe si la config lo declaró y pasó la
          // validación: nada de perfiles inventados en el shell.
          expect(allowedExternal.has(href), `anchor externo no autorizado: ${href}`).toBe(true)
        } else {
          expect(matchRoutes(routes, href), `anchor sin ruta declarada: ${href}`).toBeTruthy()
        }
      }
    },
  )

  it('las tres rutas base responden y un slug inexistente cae en 404', async () => {
    const router = renderShell(paths.home)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Galimberti, Emilio Andrés')

    await goTo(router, sampleArticlePath)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(sampleArticleTitle)
    expect(screen.getByRole('link', { name: 'Volver a la home' })).toHaveAttribute(
      'href',
      paths.home,
    )

    await goTo(router, '/articulos/slug-inexistente')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Página no encontrada')
    expect(screen.getByText('/articulos/slug-inexistente')).toBeVisible()

    await goTo(router, '/ruta-que-no-es')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Página no encontrada')
    expect(screen.getByText('/ruta-que-no-es')).toBeVisible()
  })

  it('navegar con un enlace mueve el foco al contenido nuevo', async () => {
    renderShell(sampleArticlePath)

    const main = await screen.findByRole('main')
    expect(main.getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).not.toBe(main)

    fireEvent.click(screen.getByRole('link', { name: 'Volver a la home' }))
    await waitFor(() => expect(document.activeElement).toBe(main))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Galimberti, Emilio Andrés')
  })

  it('el título del documento sigue a la ruta activa', async () => {
    const router = renderShell(paths.home)
    expect(document.title).toBe(siteTitle())

    await goTo(router, sampleArticlePath)
    expect(document.title).toBe(siteTitle(sampleArticleTitle))

    await goTo(router, '/perdido')
    expect(document.title).toBe(siteTitle('Página no encontrada'))

    await goTo(router, paths.home)
    expect(document.title).toBe(siteTitle())
  })

  it('la carga inicial no roba el foco', async () => {
    renderShell(sampleArticlePath)

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(sampleArticleTitle),
    )
    expect(document.activeElement).toBe(document.body)
  })
})
