import { expect, test } from '@playwright/test'

/**
 * Verificación visual y funcional del layout responsive de artículos (F013).
 *
 * Cubre criterios de aceptación y plan de verificación:
 * - Ancho de lectura de ~65–75 caracteres en desktop.
 * - Columna de lectura a la izquierda y visual sticky a la derecha en desktop
 *   sin reducir legibilidad ni solaparse.
 * - Una sola columna en tablet (768px), mobile (390px) y angosto (320px),
 *   con visuales integrados cerca de su sección y sin sticky lateral.
 * - Zoom 200%, navegación por headings y comprensibilidad sin JavaScript.
 */

const articleUrl = '/articulos/fruto-agenda-taller-demo'

test('el layout de artículo responde correctamente al viewport sin errores ni overflow', async ({
  page,
}, testInfo) => {
  const consoleIssues: string[] = []
  const pageErrors: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(`${message.type()}: ${message.text()}`)
    }
  })
  page.on('pageerror', (error) => pageErrors.push(error.message))

  await page.goto(articleUrl)
  await page.evaluate(() => document.fonts.ready)

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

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
    const sidebarCard = panel.locator('[data-article-visual="sidebar"]')

    await expect(prose).toBeVisible()
    await expect(panel).toBeVisible()
    await expect(sidebarCard).toBeVisible()

    // Lectura a la izquierda y columna visual a la derecha sin solapamiento
    const proseBox = await prose.boundingBox()
    const panelBox = await panel.boundingBox()
    expect(proseBox).not.toBeNull()
    expect(panelBox).not.toBeNull()
    expect(panelBox!.x).toBeGreaterThanOrEqual(proseBox!.x + proseBox!.width - 1)
    expect(panelBox!.width).toBeGreaterThanOrEqual(260)

    // El contenedor interno del panel visual es sticky en desktop y permanece
    // visible al scrollear mientras el header del sitio desaparece (D012)
    const stickyPosition = await panel
      .locator('> div')
      .evaluate((el) => getComputedStyle(el).position)
    expect(stickyPosition).toBe('sticky')

    await page.evaluate(() => window.scrollTo(0, 620))
    const scrollPositions = await page.evaluate(() => ({
      stickyTop:
        document
          .querySelector('[data-article-visual-panel="desktop"] > div')
          ?.getBoundingClientRect().top ?? -1,
      headerBottom: document.querySelector('header')?.getBoundingClientRect().bottom ?? 999,
    }))
    expect(scrollPositions.stickyTop).toBeGreaterThanOrEqual(24)
    expect(scrollPositions.stickyTop).toBeLessThanOrEqual(40)
    expect(scrollPositions.headerBottom).toBeLessThan(0)
    await page.evaluate(() => window.scrollTo(0, 0))

    // Los visuales inline de mobile no se duplican en desktop
    const inlineCount = await page.locator('[data-article-visual="inline"]').count()
    expect(inlineCount).toBe(3)
    for (let i = 0; i < inlineCount; i++) {
      await expect(page.locator('[data-article-visual="inline"]').nth(i)).toBeHidden()
    }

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

    // Navegación por headings desde el índice lateral
    await panel.getByRole('link', { name: 'Resultado de muestra' }).click()
    await expect(page).toHaveURL(/#resultado-de-muestra$/)
    const targetHeadingBox = await page.locator('#resultado-de-muestra').boundingBox()
    expect(targetHeadingBox).not.toBeNull()
    expect(targetHeadingBox!.y).toBeGreaterThanOrEqual(0)
  } else {
    // Mobile (390px) y angosto (320px): una sola columna, sin sticky lateral, visuales integrados
    await expect(page.locator('[data-article-visual-panel="desktop"]')).toBeHidden()

    const inlineVisuals = page.locator('[data-article-visual="inline"]')
    await expect(inlineVisuals).toHaveCount(3)

    const sections = ['contexto-y-problema', 'decisiones-y-criterios', 'resultado-de-muestra']
    for (const sectionId of sections) {
      const heading = page.locator(`#${sectionId}`)
      const card = page.locator(
        `[data-article-visual="inline"][data-visual-section="${sectionId}"]`,
      )

      await expect(heading).toBeVisible()
      await expect(card).toBeVisible()

      const cardPosition = await card.evaluate((el) => getComputedStyle(el).position)
      expect(cardPosition).not.toBe('sticky')
      expect(cardPosition).not.toBe('fixed')

      // El visual aparece inmediatamente después de su heading y antes del siguiente h2
      const headingBox = await heading.boundingBox()
      const cardBox = await card.boundingBox()
      expect(headingBox).not.toBeNull()
      expect(cardBox).not.toBeNull()
      expect(cardBox!.y).toBeGreaterThanOrEqual(headingBox!.y + headingBox!.height - 2)
    }

    // Índice nativo <details> funciona sin JS complejo y salta al heading
    const mobileToc = page.locator('[data-article-toc="mobile"]')
    await expect(mobileToc).toBeVisible()
    await mobileToc.locator('summary').click()
    await mobileToc.getByRole('link', { name: 'Decisiones y criterios' }).click()
    await expect(page).toHaveURL(/#decisiones-y-criterios$/)
  }

  expect(consoleIssues).toEqual([])
  expect(pageErrors).toEqual([])
})

test('tablet 768px y zoom 200% refluyen a una sola columna sin pérdida ni overflow', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Verificación de tablet y zoom desde desktop')

  // Tablet 768×1024: una columna, visuales inline visibles, sin panel lateral sticky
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
    await page.goto(`${baseURL}${articleUrl}`)

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // Landmarks ARIA reales en Chromium: un único banner, main y contentinfo
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('[data-article-visual="sidebar"]')).toBeVisible()
    await expect(page.locator('[data-article-visual="inline"]').first()).toBeHidden()

    await page
      .locator('[data-article-visual-panel="desktop"]')
      .getByRole('link', { name: 'Decisiones y criterios' })
      .click()
    await expect(page).toHaveURL(/#decisiones-y-criterios$/)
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

    // Landmarks ARIA reales en Chromium: un único banner, main y contentinfo
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('[data-article-visual-panel="desktop"]')).toBeHidden()
    await expect(page.locator('[data-article-visual="inline"]')).toHaveCount(3)
    await expect(page.locator('[data-article-visual="inline"]').first()).toBeVisible()

    // <details> despliega de forma nativa sin JavaScript
    const mobileToc = page.locator('[data-article-toc="mobile"]')
    await mobileToc.locator('summary').click()
    await expect(mobileToc.getByRole('link', { name: 'Resultado de muestra' })).toBeVisible()
  } finally {
    await mobileContext.close()
  }
})
