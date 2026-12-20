// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { getPrerenderRoutes, renderRoute } from '../../src/app/entry-server'
import { getPublishedArticleSlugs } from '../../src/lib/articles'
import { siteTitle } from '../../src/lib/use-document-title'

describe('prerender estático en build (F012)', () => {
  it('descubre la home y todos los artículos publicados desde MDX', () => {
    const routes = getPrerenderRoutes()
    const slugs = getPublishedArticleSlugs()

    expect(routes[0]).toBe('/')
    expect(routes).toHaveLength(1 + slugs.length)
    for (const slug of slugs) {
      expect(routes).toContain(`/articulos/${slug}`)
    }
  })

  it('renderiza la home a HTML real con hero, nombre y rol', async () => {
    const result = await renderRoute('/')

    expect(result.status).toBe(200)
    expect(result.title).toBe(siteTitle())
    expect(result.description.length).toBeGreaterThan(20)
    expect(result.html).toContain('<main id="contenido"')
    expect(result.html).toContain('Galimberti, Emilio Andrés')
    expect(result.html).toContain('Estudiante de Ingeniería en Sistemas')
    expect(result.html).toContain('<picture>')
    expect(result.hydrationData).not.toBeNull()
  })

  it('renderiza un artículo MDX publicado con encabezados sincronizados y contenido real del fixture', async () => {
    const result = await renderRoute('/articulos/fruto-agenda-taller-demo')

    expect(result.status).toBe(200)
    expect(result.title).toBe(siteTitle('Agenda simple de turnos para un taller (proyecto demo)'))
    expect(result.description).toContain('agenda clara para coordinar turnos')
    expect(result.html).toContain('<h1')
    expect(result.html).toContain('Agenda simple de turnos para un taller (proyecto demo)')
    expect(result.html).toMatch(/<h2\b[^>]*id="contexto-y-problema"[^>]*>Contexto y problema<\/h2>/)
    expect(result.html).toMatch(
      /<h2\b[^>]*id="resultado-de-muestra"[^>]*>Resultado de muestra<\/h2>/,
    )
    expect(result.html).toContain('Volver a la home')
    expect(result.hydrationData).not.toBeNull()
  })

  it('devuelve estado 404 y HTML de fallback para slugs inexistentes y rutas desconocidas', async () => {
    const missingSlug = await renderRoute('/articulos/slug-inexistente')
    expect(missingSlug.status).toBe(404)
    expect(missingSlug.title).toBe(siteTitle('Página no encontrada'))
    expect(missingSlug.html).toContain('Página no encontrada')
    expect(missingSlug.html).toContain('/articulos/slug-inexistente')
    expect(missingSlug.hydrationData).toBeNull()

    const fallback404 = await renderRoute('/404')
    expect(fallback404.status).toBe(404)
    expect(fallback404.html).toContain('Página no encontrada')
    expect(fallback404.html).not.toContain('No hay nada en')
    expect(fallback404.hydrationData).toBeNull()
  })
})
