import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

/**
 * Verificación de prerender estático y rutas de artículos (F012).
 *
 * Inspecciona tanto los archivos HTML reales generados en `dist/` como el
 * comportamiento en navegador real (con y sin JavaScript, hidratación sin
 * advertencias, refresh directo y fallback 404).
 */

const testDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(testDir, '../..')
const distDir = path.join(repoRoot, 'dist')
const articlesContentDir = path.join(repoRoot, 'src/content/articles')

const sampleArticlePath = '/articulos/fruto-agenda-taller-demo'
const sampleArticleTitle = 'Agenda simple de turnos para un taller (proyecto demo)'

function expectedFixtureSlugs(): string[] {
  return readdirSync(articlesContentDir)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => file.replace(/\.mdx$/, ''))
    .sort()
}

test('dist/ contiene HTML prerenderizado real para home, cada artículo publicado y 404', () => {
  const homeHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8')
  expect(homeHtml).toContain('data-prerender-route="/"')
  expect(homeHtml).toContain('Galimberti, Emilio Andrés')
  expect(homeHtml).toContain('<picture>')
  expect(homeHtml).toContain('rel="preload"')
  expect(homeHtml).toContain('<meta name="description"')
  for (const sectionId of ['trayectoria', 'proyectos', 'sobre-mi', 'contacto']) {
    expect(homeHtml).toContain(`id="${sectionId}"`)
  }

  const slugs = expectedFixtureSlugs()
  expect(slugs.length).toBeGreaterThanOrEqual(3)

  for (const slug of slugs) {
    const htmlPath = path.join(distDir, 'articulos', slug, 'index.html')
    expect(existsSync(htmlPath), `falta HTML prerenderizado para ${slug}`).toBe(true)

    const html = readFileSync(htmlPath, 'utf8')
    expect(html).toContain(`data-prerender-route="/articulos/${slug}"`)
    expect(html).toContain('<main id="contenido"')
    expect(html).toContain('<h1')
    expect(html).toContain('<article')
    expect(html).toContain('<meta name="description"')
    // Las páginas de artículos no precargan la foto del hero de la home.
    expect(html).not.toMatch(/rel="preload"[^>]*\/images\/hero\//i)
  }

  const notFoundHtml = readFileSync(path.join(distDir, '404.html'), 'utf8')
  expect(notFoundHtml).toContain('data-prerender-route="__404__"')
  expect(notFoundHtml).toContain('Página no encontrada')
  expect(notFoundHtml).toContain('Volver a la home')
  expect(notFoundHtml).not.toMatch(/rel="preload"[^>]*\/images\/hero\//i)
})

test('home y un artículo publicado muestran contenido real con JavaScript desactivado', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()

  try {
    await page.goto(`${baseURL}/`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')
    await expect(
      page.locator('[data-hero-copy]').getByText('Estudiante de Ingeniería en Sistemas'),
    ).toBeVisible()

    await page.goto(`${baseURL}${sampleArticlePath}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(sampleArticleTitle)
    await expect(page.locator('#contexto-y-problema')).toHaveText('Contexto y problema')
    await expect(page.getByRole('link', { name: 'Volver a la home' })).toHaveAttribute('href', '/')
  } finally {
    await context.close()
  }
})

test('refresh directo, hidratación sin warnings y slug inexistente en preview estático', async ({
  page,
}) => {
  const consoleIssues: string[] = []
  const pageErrors: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(`${message.type()}: ${message.text()}`)
    }
  })
  page.on('pageerror', (error) => pageErrors.push(error.message))

  await page.goto(sampleArticlePath)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sampleArticleTitle)
  await expect(page.locator('#decisiones-y-criterios')).toBeVisible()

  // Refresh directo sobre el artículo prerenderizado
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sampleArticleTitle)

  // Navegación cliente desde el artículo a la home tras hidratación
  await page.getByRole('link', { name: 'Volver a la home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')

  // Slug inexistente en /articulos/:slug resuelve en 404 sin errores de consola
  await page.goto('/articulos/este-slug-no-existe')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada')
  await expect(page.getByText('/articulos/este-slug-no-existe')).toBeVisible()

  expect(consoleIssues).toEqual([])
  expect(pageErrors).toEqual([])
})
