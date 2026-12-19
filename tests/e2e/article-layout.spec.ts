import { expect, test } from '@playwright/test'

/**
 * Verificación visual y funcional del layout responsive minimalista de artículos (F013).
 *
 * Cubre criterios de aceptación y decisiones de diseño vigentes:
 * - Desktop: pantalla dividida 50/50. Izquierda con solo título y texto
 *   (~65–75 caracteres por línea); derecha con imagen de valores sticky ocupando
 *   exactamente la mitad derecha del viewport sin tarjetas ni índices encima.
 * - Tablet (768px), mobile (390px) y angosto (320px): una sola columna con el
 *   visual integrado junto a su sección y sin sticky lateral.
 * - Zoom 200%, navegación por headings (`#id`) y comprensibilidad sin JavaScript.
 */

const articleUrl = '/articulos/fruto-agenda-taller-demo'

test('el layout de artículo responde correctamente al viewport sin errores ni overflow', async ({
  page,
}, testInfo) => {
  const consoleIssues: string[] = []
  const pageErrors: string[] = []
  const failedRequests: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(`${message.type()}: ${message.text()}`)
    }
  })
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) {
      failedRequests.push(`${response.status()} ${response.url()}`)
    }
  })

  await page.goto(articleUrl)
  await page.evaluate(() => document.fonts.ready)

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  // Ausencia del ruido de metadatos / TOC descartado por diseño
  await expect(page.getByText('En este artículo')).toHaveCount(0)
  await expect(page.getByText('01/03')).toHaveCount(0)
  await expect(page.getByText('18 de diciembre de 2026')).toHaveCount(0)

  // Landmarks ARIA reales en Chromium: un único banner, main y contentinfo
  await expect(page.getByRole('banner')).toHaveCount(1)
  await expect(page.getByRole('main')).toHaveCount(1)
  await expect(page.getByRole('contentinfo')).toHaveCount(1)

  // Cero overflow horizontal en cualquier proyecto (1440, 390, 320)
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth)

  // D012: el header del sitio sigue siendo estático (nunca fixed ni sticky)
  const headerPosition = await page
    .locator('header')
    .first()
    .evaluate((el) => getComputedStyle(el).position)
  expect(headerPosition).toBe('static')

  const isDesktop = testInfo.project.name === 'desktop-1440'

  if (isDesktop) {
    const prose = page.locator('[data-article-prose]')
    const panel = page.locator('[data-article-visual-panel="desktop"]')
    const sidebarFigure = panel.locator('[data-article-visual="sidebar"]')
    const sidebarImg = sidebarFigure.locator('img')

    await expect(prose).toBeVisible()
    await expect(panel).toBeVisible()
    await expect(sidebarFigure).toBeVisible()
    await expect(sidebarImg).toBeVisible()

    // La imagen de valores carga correctamente sin roturas
    const imgMetrics = await sidebarImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
    }))
    expect(imgMetrics.complete).toBe(true)
    expect(imgMetrics.naturalWidth).toBeGreaterThan(0)
    expect(imgMetrics.naturalHeight).toBeGreaterThan(0)

    // El panel derecho ocupa exactamente la mitad derecha de la pantalla (50%)
    const viewport = page.viewportSize()!
    const proseBox = await prose.boundingBox()
    const panelBox = await panel.boundingBox()
    expect(proseBox).not.toBeNull()
    expect(panelBox).not.toBeNull()
    expect(panelBox!.x).toBeGreaterThanOrEqual(proseBox!.x + proseBox!.width)
    expect(Math.abs(panelBox!.x - viewport.width / 2)).toBeLessThanOrEqual(1)
    expect(Math.abs(panelBox!.width - viewport.width / 2)).toBeLessThanOrEqual(1)
    expect(Math.abs(panelBox!.x + panelBox!.width - viewport.width)).toBeLessThanOrEqual(1)

    // El contenedor interno es sticky a altura completa (`h-dvh`) y permanece
    // pegado a `top: 0` al scrollear mientras el header estático desaparece (D012)
    const stickyPosition = await panel
      .locator('> div')
      .evaluate((el) => getComputedStyle(el).position)
    expect(stickyPosition).toBe('sticky')

    await page.evaluate(() => window.scrollTo(0, 620))
    const scrollPositions = await page.evaluate(() => {
      const stickyEl = document.querySelector('[data-article-visual-panel="desktop"] > div')
      const rect = stickyEl?.getBoundingClientRect()
      return {
        stickyTop: rect?.top ?? -1,
        stickyHeight: rect?.height ?? 0,
        viewportHeight: window.innerHeight,
        headerBottom: document.querySelector('header')?.getBoundingClientRect().bottom ?? 999,
      }
    })
    expect(Math.abs(scrollPositions.stickyTop)).toBeLessThanOrEqual(1)
    expect(
      Math.abs(scrollPositions.stickyHeight - scrollPositions.viewportHeight),
    ).toBeLessThanOrEqual(1)
    expect(scrollPositions.headerBottom).toBeLessThan(0)
    await page.evaluate(() => window.scrollTo(0, 0))

    // El visual inline de mobile no se muestra en desktop
    const inlineVisuals = page.locator('[data-article-visual="inline"]')
    await expect(inlineVisuals).toHaveCount(1)
    await expect(inlineVisuals.first()).toBeHidden()

    // Medida de lectura real: 65–75 caracteres promedio en líneas completas de párrafo
    const measureStats = await page.evaluate(() => {
      const paragraphs = Array.from(
        document.querySelectorAll<HTMLParagraphElement>('[data-article-prose] > p'),
      )
      const fullLineLengths: number[] = []

      for (const paragraph of paragraphs) {
        const textNode = paragraph.firstChild
        if (!textNode || textNode.nodeType !== Node.TEXT_NODE) continue
        const text = textNode.textContent ?? ''
        const range = document.createRange()

        const lineTops: number[] = []
        const lineCharCounts: number[] = []

        for (let i = 0; i < text.length; i++) {
          range.setStart(textNode, i)
          range.setEnd(textNode, i + 1)
          const rect = range.getBoundingClientRect()
          if (rect.width === 0 && rect.height === 0) continue

          const existingIndex = lineTops.findIndex((top) => Math.abs(top - rect.top) < 4)
          if (existingIndex === -1) {
            lineTops.push(rect.top)
            lineCharCounts.push(1)
          } else {
            lineCharCounts[existingIndex] = (lineCharCounts[existingIndex] ?? 0) + 1
          }
        }

        // Excluir la última línea de cada párrafo (puede ser corta por fin de oración)
        if (lineCharCounts.length >= 2) {
          fullLineLengths.push(...lineCharCounts.slice(0, -1))
        }
      }

      const avg =
        fullLineLengths.length > 0
          ? fullLineLengths.reduce((sum, n) => sum + n, 0) / fullLineLengths.length
          : 0
      const proseWidth =
        document.querySelector('[data-article-prose]')?.getBoundingClientRect().width ?? 0

      return { avg, sampleCount: fullLineLengths.length, proseWidth }
    })

    expect(measureStats.sampleCount).toBeGreaterThanOrEqual(4)
    expect(measureStats.avg).toBeGreaterThanOrEqual(63)
    expect(measureStats.avg).toBeLessThanOrEqual(77)

    // Navegación directa por hash de heading `#resultado-de-muestra`
    await page.goto(`${articleUrl}#resultado-de-muestra`)
    const targetHeadingBox = await page.locator('#resultado-de-muestra').boundingBox()
    expect(targetHeadingBox).not.toBeNull()
    expect(targetHeadingBox!.y).toBeGreaterThanOrEqual(0)
  } else {
    // Mobile (390px) y angosto (320px): una sola columna, sin sticky lateral, visual integrado
    await expect(page.locator('[data-article-visual-panel="desktop"]')).toBeHidden()

    const inlineVisuals = page.locator('[data-article-visual="inline"]')
    await expect(inlineVisuals).toHaveCount(1)

    const heading = page.locator('#contexto-y-problema')
    const visual = page.locator(
      '[data-article-visual="inline"][data-visual-section="contexto-y-problema"]',
    )

    await expect(heading).toBeVisible()
    await expect(visual).toBeVisible()

    const visualPosition = await visual.evaluate((el) => getComputedStyle(el).position)
    expect(visualPosition).not.toBe('sticky')
    expect(visualPosition).not.toBe('fixed')

    const headingBox = await heading.boundingBox()
    const visualBox = await visual.boundingBox()
    expect(headingBox).not.toBeNull()
    expect(visualBox).not.toBeNull()
    expect(visualBox!.y).toBeGreaterThanOrEqual(headingBox!.y + headingBox!.height - 2)
  }

  expect(failedRequests).toEqual([])
  expect(consoleIssues).toEqual([])
  expect(pageErrors).toEqual([])
})

test('tablet 768px y zoom 200% refluyen a una sola columna sin pérdida ni overflow', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Verificación de tablet y zoom desde desktop')

  // Tablet 768×1024: una columna, visual inline visible, sin panel lateral sticky
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto(articleUrl)
  await page.evaluate(() => document.fonts.ready)

  await expect(page.locator('[data-article-visual-panel="desktop"]')).toBeHidden()
  await expect(page.locator('[data-article-visual="inline"]').first()).toBeVisible()
  const tabletOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )
  expect(tabletOverflow).toBe(true)

  // Zoom 200% sobre 1440×900 (reflow WCAG 1.4.10: viewport CSS 720×450)
  await page.setViewportSize({ width: 720, height: 450 })
  await expect(page.locator('[data-article-visual-panel="desktop"]')).toBeHidden()
  await expect(page.locator('[data-article-visual="inline"]').first()).toBeVisible()
  const zoomReflowOk = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )
  expect(zoomReflowOk).toBe(true)

  // Escalado de texto al 200% en 1440×900 (root font-size 32px)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  const textScaleOk = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )
  expect(textScaleOk).toBe(true)
})

test('el artículo y sus visuales son comprensibles y navegables sin JavaScript', async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Prueba JS desactivado desktop + mobile')

  // Desktop sin JS
  const desktopContext = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  })
  try {
    const page = await desktopContext.newPage()
    await page.goto(`${baseURL}${articleUrl}#decisiones-y-criterios`)

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('[data-article-visual="sidebar"]')).toBeVisible()
    await expect(page.locator('[data-article-visual="inline"]').first()).toBeHidden()

    const headingBox = await page.locator('#decisiones-y-criterios').boundingBox()
    expect(headingBox).not.toBeNull()
    expect(headingBox!.y).toBeGreaterThanOrEqual(0)
  } finally {
    await desktopContext.close()
  }

  // Mobile sin JS
  const mobileContext = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  })
  try {
    const page = await mobileContext.newPage()
    await page.goto(`${baseURL}${articleUrl}`)

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('[data-article-visual-panel="desktop"]')).toBeHidden()
    await expect(page.locator('[data-article-visual="inline"]')).toHaveCount(1)
    await expect(page.locator('[data-article-visual="inline"]').first()).toBeVisible()
  } finally {
    await mobileContext.close()
  }
})
