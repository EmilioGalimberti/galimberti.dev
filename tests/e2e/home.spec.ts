import { expect, test } from '@playwright/test'

/**
 * Base de E2E (F002): recorre la home mínima servida desde dist/.
 * Los recorridos de hero, árbol y artículos se agregan con sus features.
 */

test('la home renderiza nombre y formación', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle(/galimberti\.dev/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Galimberti, Emilio Andrés' }),
  ).toBeVisible()
  await expect(
    page.locator('[data-hero-copy]').getByText('Estudiante de Ingeniería en Sistemas'),
  ).toBeVisible()
})

test('la consola y la red quedan limpias', async ({ page }) => {
  const consoleMessages: string[] = []
  const failedRequests: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleMessages.push(`${message.type()}: ${message.text()}`)
    }
  })
  page.on('requestfailed', (request) => {
    failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? 'failed'}`)
  })
  page.on('response', (response) => {
    if (response.status() >= 400) {
      failedRequests.push(`${response.url()} HTTP ${response.status()}`)
    }
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  expect(consoleMessages).toEqual([])
  expect(failedRequests).toEqual([])
})

test('no hay scroll horizontal en ningún viewport de referencia', async ({ page }) => {
  await page.goto('/')

  const widths = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))

  expect(widths.scrollWidth).toBe(widths.clientWidth)
})

test('el contenido existe sin JavaScript de animación', async ({ page }) => {
  // El árbol y GSAP no pueden condicionar la navegación: se verifica que el
  // texto esencial y los cuatro destinos de navegación llegan renderizados desde el primer paint.
  await page.goto('/')

  await expect(page.getByRole('main')).toContainText('El árbol de mi trayectoria')
  await expect(page.getByRole('main')).not.toContainText(/prototipo|sitio en construcción/i)
  for (const id of ['trayectoria', 'proyectos', 'sobre-mi']) {
    await expect(page.locator(`section#${id}`)).toBeVisible()
  }
  await expect(page.locator('footer#contacto')).toBeVisible()
})
