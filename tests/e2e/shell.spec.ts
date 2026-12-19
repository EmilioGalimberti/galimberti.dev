import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/**
 * Shell y navegación (F004) sobre el build servido por `npm run preview`.
 *
 * Cubre lo que solo se ve en un navegador real: refresh directo de una ruta,
 * fallback 404, header que no acompaña el scroll, reset/restauración de scroll,
 * foco después de navegar y ausencia de desborde en las tres vistas.
 */

const articlePath = '/articulos/fruto-agenda-taller-demo'
const articleTitle = 'Agenda simple de turnos para un taller (proyecto demo)'

/** Anillo de foco del elemento activo, como `2px solid rgb(...)`. */
function focusRing(page: Page): Promise<string> {
  return page.evaluate(() => {
    const styles = getComputedStyle(document.activeElement as Element)
    return `${styles.outlineWidth} ${styles.outlineStyle} ${styles.outlineColor}`
  })
}

/**
 * Espera a que terminen las cargas antes de la siguiente navegación. Sin esto,
 * Chromium aborta los woff2 en vuelo y `requestfailed` reporta ERR_ABORTED: ruido
 * del recorrido, no un defecto de la app (la aserción sigue siendo estricta).
 */
function settle(page: Page): Promise<unknown> {
  return page.evaluate(() => document.fonts.ready)
}

async function expectNoOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(widths.scrollWidth, `${page.url()} desborda`).toBe(widths.clientWidth)
}

test('la home, un artículo y el 404 existen y refrescan directo', async ({ page }) => {
  for (const [path, heading] of [
    ['/', 'Galimberti, Emilio Andrés'],
    [articlePath, articleTitle],
    ['/articulos/slug-inexistente', 'Página no encontrada'],
    ['/ruta-que-no-existe', 'Página no encontrada'],
  ] as const) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await expect(page.getByRole('main')).toBeVisible()
  }
})

test('navegar por un enlace no recarga el documento', async ({ page }) => {
  const documents: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'document') documents.push(request.url())
  })

  await page.goto(articlePath)
  await page.getByRole('link', { name: 'Volver a la home' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')
  await expect(page).toHaveURL(/\/$/)
  expect(documents).toHaveLength(1)
})

test('el historial del navegador entra y sale del artículo', async ({ page }) => {
  await page.goto('/')
  await page.goto(articlePath)

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')

  await page.goForward()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(articleTitle)
})

test('el título del documento sigue a la ruta', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/^Emilio Andrés Galimberti · galimberti\.dev$/)

  await page.getByRole('banner').getByRole('link').click()
  await expect(page).toHaveTitle(/^Emilio Andrés Galimberti · galimberti\.dev$/)

  await page.goto(articlePath)
  await expect(page).toHaveTitle(
    /^Agenda simple de turnos para un taller \(proyecto demo\) · galimberti\.dev$/,
  )

  await page.goto('/sin-nada-aqui')
  await expect(page).toHaveTitle(/^Página no encontrada · galimberti\.dev$/)
})

test('el header no es fixed ni sticky y sale con el scroll (D012)', async ({ page }) => {
  // Altura chica a propósito: hay que poder desplazarse para probar D012.
  await page.setViewportSize({ width: 1440, height: 320 })
  await page.goto('/')
  const header = page.getByRole('banner')

  const position = await header.evaluate((element) => getComputedStyle(element).position)
  expect(position).toBe('static')

  await page.evaluate(() => window.scrollTo(0, 400))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  const box = await header.boundingBox()
  expect(box?.y).toBeLessThan(0)
})

test('la navegación resetea el scroll y volver lo restaura', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 320 })
  await page.goto(articlePath)

  await page.evaluate(() => window.scrollTo(0, 150))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  await page.getByRole('link', { name: 'Volver a la home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

  await page.goBack()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
})

test('después de navegar el foco queda en el contenido y los enlaces conservan su anillo', async ({
  page,
}) => {
  await page.goto(articlePath)
  const back = page.getByRole('link', { name: 'Volver a la home' })

  await back.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')

  const focused = await page.evaluate(() => {
    const element = document.activeElement
    const styles = element ? getComputedStyle(element) : null
    return {
      id: element?.id ?? '',
      focusVisible: element?.matches(':focus-visible') ?? false,
      outlineStyle: styles?.outlineStyle ?? '',
    }
  })
  expect(focused.id).toBe('contenido')
  // El contenedor de ruta no finge ser un control: aunque :focus-visible lo
  // tome, base.css le quita el anillo (3px es el `medium` huérfano de un
  // outline-style none, no un anillo dibujado).
  expect(focused.focusVisible).toBe(true)
  expect(focused.outlineStyle).toBe('none')

  // Tab desde el contenedor sale del documento (la home todavía no tiene enlaces
  // propios: llegan con F021/F022), así que la prueba útil es hacia atrás: el foco
  // sigue dentro del documento nuevo y entra en la marca con su anillo.
  await page.keyboard.press('Shift+Tab')
  const ring = await page.evaluate(() => {
    const element = document.activeElement as Element
    const styles = getComputedStyle(element)
    return {
      text: element.textContent?.trim() ?? '',
      href: element.getAttribute('href') ?? '',
      focusVisible: element.matches(':focus-visible'),
      outline: `${styles.outlineWidth} ${styles.outlineStyle}`,
      offset: styles.outlineOffset,
    }
  })
  expect(ring.text).toBe('galimberti.dev')
  expect(ring.href).toBe('/')
  expect(ring.focusVisible).toBe(true)
  expect(ring.outline).toBe('2px solid')
  expect(ring.offset).toBe('3px')
  // El anillo llega inmediato: los enlaces del shell no usan `transition-colors`
  // (en Tailwind v4 esa utilidad también anima outline-color, y la confirmación de
  // foco no puede tardar 120 ms). Ajustado en F006.
  expect(await focusRing(page)).toBe('2px solid rgb(62, 155, 255)')
})

test('no hay desborde horizontal en las tres vistas', async ({ page }) => {
  for (const path of ['/', articlePath, '/sin-nada-aqui']) {
    await page.goto(path)
    await expectNoOverflow(page)
  }
})

test('una ruta con contenido largo sin espacios no rompe el shell', async ({ page }) => {
  // Slugs y paths los define el contenido (o un visitante que escribe mal la URL):
  // un token de 90 caracteres sin espacios no puede ensanchar el documento.
  const monster = 'a'.repeat(90)

  await page.goto(`/articulos/${monster}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada')
  await expectNoOverflow(page)

  await page.goto(`/${monster}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada')
  await expectNoOverflow(page)
})

test('la consola y la red quedan limpias al recorrer el shell', async ({ page }) => {
  const consoleMessages: string[] = []
  const failedRequests: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleMessages.push(`${message.type()}: ${message.text()}`)
    }
  })
  page.on('requestfailed', (request) =>
    failedRequests.push(`${request.url()} ${request.failure()?.errorText}`),
  )
  page.on('response', (response) => {
    if (response.status() >= 400) failedRequests.push(`${response.url()} HTTP ${response.status()}`)
  })

  await page.goto('/')
  await settle(page)
  await page.getByRole('banner').getByRole('link').click()
  await settle(page)
  await page.goto(articlePath)
  await settle(page)
  await page.getByRole('link', { name: 'Volver a la home' }).click()
  await settle(page)
  await page.goto('/una-ruta-olvidada')
  await settle(page)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página no encontrada')
  expect(consoleMessages).toEqual([])
  expect(failedRequests).toEqual([])
})
