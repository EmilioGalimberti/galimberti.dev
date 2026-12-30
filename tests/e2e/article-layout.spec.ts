import { expect, test } from '@playwright/test'

/**
 * Verificación visual y funcional del layout editorial de artículos en dos bloques (F013, D022).
 *
 * Cubre criterios de aceptación y decisión D022:
 * - Bloque 1 (portada integrada 50/50): título, summary e invitación alineados al
 *   eje centrado del sitio; video animado 16:9 a sangre difuminado desde la derecha
 *   sin superponer <picture> debajo; altura calibrada para dejar asomar el bloque
 *   inferior en el primer viewport (sin falso final).
 * - Bloque 2 (cuerpo en 3 columnas en desktop): índice numerado sticky a la izquierda,
 *   lectura centrada de ~65–75 caracteres al centro y ficha de metadatos estática a
 *   la derecha.
 * - Tablet (768px), mobile (390px), angosto (320px), zoom 200%, reduced motion y sin JS.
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

  // El visual panorámico 16:9 reproduce el video silencioso en bucle sin superponer <picture> debajo
  // (regresión: evita que un póster estático debajo sangre por `mix-blend-mode: lighten`).
  const heroFigure = page.locator('[data-article-visual="hero"]')
  const heroPicture = heroFigure.locator('picture')
  const heroVideo = heroFigure.locator('[data-article-hero-video]')
  await expect(heroFigure).toBeVisible()
  await expect(heroVideo).toBeVisible()
  await expect(heroPicture).toBeHidden()
  await expect(heroVideo).toHaveAttribute('poster', /\/images\/values\/be-kind-poster\.webp$/)

  await expect
    .poll(async () =>
      heroVideo.evaluate((el: HTMLVideoElement) => ({
        readyState: el.readyState,
        paused: el.paused,
        muted: el.muted,
        loop: el.loop,
        videoWidth: el.videoWidth,
        videoHeight: el.videoHeight,
      })),
    )
    .toMatchObject({
      paused: false,
      muted: true,
      loop: true,
      videoWidth: 1280,
      videoHeight: 720,
    })

  const heroVisualBox = await heroFigure.boundingBox()
  expect(heroVisualBox).not.toBeNull()
  expect(heroVisualBox!.width).toBeGreaterThan(heroVisualBox!.height)

  const isDesktop = testInfo.project.name === 'desktop-1440'

  if (isDesktop) {
    const viewport = page.viewportSize()!
    const heroBox = await page.locator('[data-article-hero]').boundingBox()
    const h1Box = await page.getByRole('heading', { level: 1 }).boundingBox()
    const bodySection = page.locator('[data-article-body]')
    const bodyBox = await bodySection.boundingBox()

    // Bloque 1: sin badge "Frutos", portada integrada con video a sangre de arriba abajo y velo protector
    await expect(page.locator('[data-article-hero]').getByText('Frutos')).toHaveCount(0)
    await expect(page.locator('[data-article-hero-scrim]')).toBeVisible()
    expect(heroBox).not.toBeNull()
    expect(h1Box).not.toBeNull()
    expect(bodyBox).not.toBeNull()
    expect(heroVisualBox!.x).toBeGreaterThanOrEqual(h1Box!.x + h1Box!.width - 1)
    expect(Math.abs(heroVisualBox!.y - heroBox!.y)).toBeLessThanOrEqual(2)
    expect(Math.abs(heroVisualBox!.y + heroVisualBox!.height - bodyBox!.y)).toBeLessThanOrEqual(2)
    expect(Math.abs(heroVisualBox!.x + heroVisualBox!.width - viewport.width)).toBeLessThanOrEqual(
      2,
    )

    // Anti falso final (false floor): el inicio del bloque de lectura asoma en el 1er viewport
    expect(bodyBox!.y).toBeGreaterThan(viewport.height * 0.55)
    expect(bodyBox!.y).toBeLessThan(viewport.height - 60)

    // Bloque 2: tres columnas a ancho completo con lectura centrada y carriles pegados a los bordes
    const desktopToc = page.locator('[data-article-toc="desktop"]')
    const desktopTocContent = desktopToc.locator('> div')
    const prose = page.locator('[data-article-prose]')
    const desktopMeta = page.locator('[data-article-meta="desktop"]')
    const desktopMetaContent = desktopMeta.locator('> div')

    await expect(desktopToc).toBeVisible()
    await expect(prose).toBeVisible()
    await expect(desktopMeta).toBeVisible()
    await expect(page.locator('[data-article-toc="mobile"]')).toBeHidden()
    await expect(page.locator('[data-article-meta="mobile"]')).toBeHidden()

    const tocBox = await desktopTocContent.boundingBox()
    const proseBox = await prose.boundingBox()
    const metaBox = await desktopMetaContent.boundingBox()
    expect(tocBox).not.toBeNull()
    expect(proseBox).not.toBeNull()
    expect(metaBox).not.toBeNull()

    expect(tocBox!.x).toBeLessThanOrEqual(48)
    expect(viewport.width - (metaBox!.x + metaBox!.width)).toBeLessThanOrEqual(48)
    expect(tocBox!.x + tocBox!.width).toBeLessThanOrEqual(proseBox!.x)
    expect(proseBox!.x + proseBox!.width).toBeLessThanOrEqual(metaBox!.x)

    // Columna de lectura centrada horizontalmente en la pantalla
    const proseCenter = proseBox!.x + proseBox!.width / 2
    expect(Math.abs(proseCenter - viewport.width / 2)).toBeLessThanOrEqual(2)

    // Solo el índice izquierdo acompaña el scroll (sticky); la ficha derecha queda arriba (static)
    const tocPosition = await desktopTocContent.evaluate((el) => getComputedStyle(el).position)
    const metaPosition = await desktopMetaContent.evaluate((el) => getComputedStyle(el).position)
    expect(tocPosition).toBe('sticky')
    expect(metaPosition).toBe('static')

    await page.evaluate(() => window.scrollTo(0, 1100))
    const scrollPositions = await page.evaluate(() => ({
      tocTop:
        document.querySelector('[data-article-toc="desktop"] > div')?.getBoundingClientRect().top ??
        -1,
      metaBottom:
        document.querySelector('[data-article-meta="desktop"] > div')?.getBoundingClientRect()
          .bottom ?? 999,
      headerBottom: document.querySelector('header')?.getBoundingClientRect().bottom ?? 999,
    }))
    expect(scrollPositions.tocTop).toBeGreaterThanOrEqual(24)
    expect(scrollPositions.tocTop).toBeLessThanOrEqual(40)
    expect(scrollPositions.metaBottom).toBeLessThan(0)
    expect(scrollPositions.headerBottom).toBeLessThan(0)
    await page.evaluate(() => window.scrollTo(0, 0))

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

    // Navegación desde la portada hacia el cuerpo y desde el índice numerado hacia headings
    await page.getByRole('link', { name: 'Leer el artículo' }).click()
    await expect(page).toHaveURL(/#cuerpo-articulo$/)

    await desktopToc.getByRole('link', { name: /Resultado y aprendizajes/i }).click()
    await expect(page).toHaveURL(/#resultado-y-aprendizajes$/)
    const targetHeadingBox = await page.locator('#resultado-y-aprendizajes').boundingBox()
    expect(targetHeadingBox).not.toBeNull()
    expect(targetHeadingBox!.y).toBeGreaterThanOrEqual(0)
  } else {
    // Mobile (390px) y angosto (320px): una sola columna, portada apilada, sin sticky lateral
    await expect(page.locator('[data-article-toc="desktop"]')).toBeHidden()
    await expect(page.locator('[data-article-meta="desktop"]')).toBeHidden()
    await expect(page.locator('[data-article-meta="mobile"]')).toBeVisible()

    const h1Box = await page.getByRole('heading', { level: 1 }).boundingBox()
    expect(h1Box).not.toBeNull()
    expect(heroVisualBox!.y).toBeGreaterThanOrEqual(h1Box!.y + h1Box!.height)

    const heroPosition = await heroFigure.evaluate((el) => getComputedStyle(el).position)
    expect(heroPosition).not.toBe('sticky')
    expect(heroPosition).not.toBe('fixed')

    // Índice colapsable compacto arriba del cuerpo navega por headings
    const mobileToc = page.locator('[data-article-toc="mobile"]')
    await expect(mobileToc).toBeVisible()
    await mobileToc.locator('summary').click()
    await mobileToc.getByRole('link', { name: /Decisiones y criterios/i }).click()
    await expect(page).toHaveURL(/#decisiones-y-criterios$/)
  }

  expect(failedRequests).toEqual([])
  expect(consoleIssues).toEqual([])
  expect(pageErrors).toEqual([])
})

test('tablet 768px, zoom 200% y reduced motion mantienen legibilidad sin overflow', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop-1440',
    'Verificación de tablet, zoom y reduced motion',
  )

  // Tablet 768×1024: una columna, sin carriles sticky laterales
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto(articleUrl)
  await page.evaluate(() => document.fonts.ready)

  await expect(page.locator('[data-article-toc="desktop"]')).toBeHidden()
  await expect(page.locator('[data-article-meta="desktop"]')).toBeHidden()
  await expect(page.locator('[data-article-toc="mobile"]')).toBeVisible()
  await expect(page.locator('[data-article-visual="hero"]')).toBeVisible()
  const tabletOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )
  expect(tabletOverflow).toBe(true)

  // Zoom 200% sobre 1440×900 (reflow WCAG 1.4.10: viewport CSS 720×450)
  await page.setViewportSize({ width: 720, height: 450 })
  await expect(page.locator('[data-article-toc="desktop"]')).toBeHidden()
  await expect(page.locator('[data-article-toc="mobile"]')).toBeVisible()
  const zoomReflowOk = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )
  expect(zoomReflowOk).toBe(true)

  // Escalado de texto al 200% + reduced motion en 1440×900: video oculto y pausado, <picture> estático visible y cargado
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('[data-article-hero-video]')).toBeHidden()
  const videoPaused = await page
    .locator('[data-article-hero-video]')
    .evaluate((el: HTMLVideoElement) => el.paused)
  expect(videoPaused).toBe(true)

  const reducedImg = page.locator('[data-article-visual="hero"] img')
  await expect(reducedImg).toBeVisible()
  await expect
    .poll(async () =>
      reducedImg.evaluate((el: HTMLImageElement) => ({
        complete: el.complete,
        naturalWidth: el.naturalWidth,
        naturalHeight: el.naturalHeight,
      })),
    )
    .toMatchObject({
      complete: true,
      naturalWidth: 1280,
      naturalHeight: 720,
    })

  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  const textScaleOk = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )
  expect(textScaleOk).toBe(true)
})

test('el artículo, índice numerado y ficha son navegables y comprensibles sin JavaScript', async ({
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
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('[data-article-visual="hero"]')).toBeVisible()
    await expect(page.locator('[data-article-hero-video]')).toBeVisible()
    await expect(page.locator('[data-article-visual="hero"] picture')).toBeHidden()
    await expect(page.locator('[data-article-toc="desktop"]')).toBeVisible()
    await expect(page.locator('[data-article-meta="desktop"]')).toBeVisible()

    // Sin JS + reduced motion: CSS muestra el <picture> estático y oculta el video
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('[data-article-hero-video]')).toBeHidden()
    await expect(page.locator('[data-article-visual="hero"] img')).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    await page
      .locator('[data-article-toc="desktop"]')
      .getByRole('link', { name: /Decisiones y criterios/i })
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
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('[data-article-visual="hero"]')).toBeVisible()
    await expect(page.locator('[data-article-toc="desktop"]')).toBeHidden()

    // <details> despliega de forma nativa sin JavaScript
    const mobileToc = page.locator('[data-article-toc="mobile"]')
    await mobileToc.locator('summary').click()
    await expect(mobileToc.getByRole('link', { name: /Resultado y aprendizajes/i })).toBeVisible()
  } finally {
    await mobileContext.close()
  }
})
