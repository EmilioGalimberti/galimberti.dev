import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { treeDataset } from '../../src/data/tree'

const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts', 'f019')
const shouldCapture = process.env.CAPTURE_TREE_ANIMATION_SCREENSHOTS === '1'

test.describe('animación GSAP automática de una sola vez del árbol (F019)', () => {
  test('activa una única secuencia (~2–3 s) al entrar ~25%, mantiene scroll libre y no se repite al salir y volver', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la secuencia SVG GSAP corre en desktop/tablet (>= 640px); mobile usa diagrama estático (F018)',
    )

    const consoleMessages: string[] = []
    const pageErrors: string[] = []
    const failedRequests: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('requestfailed', (request) => {
      failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? 'failed'}`)
    })
    page.on('response', (response) => {
      if (response.status() >= 400) {
        failedRequests.push(`${response.url()} HTTP ${response.status()}`)
      }
    })

    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const stage = section.locator('[data-tree-desktop] .tree-stage')
    const svg = stage.locator('svg[data-tree-svg]')

    // 1. Antes de entrar en pantalla: enlaces ya existen y la secuencia espera (~25%).
    await expect(stage).toHaveAttribute('data-tree-animation', 'waiting')
    await expect(stage).toHaveAttribute('data-tree-animation-plays', '0')
    await expect(svg.locator('a[data-tree-node-link]')).toHaveCount(treeDataset.nodes.length)

    // Ausencia total de pinning o bloqueo de scroll antes de activar.
    const layoutBefore = await page.evaluate(() => {
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      const stageEl = document.querySelector<HTMLElement>('[data-tree-desktop] .tree-stage')
      return {
        sectionPosition: sectionEl ? getComputedStyle(sectionEl).position : '',
        stagePosition: stageEl ? getComputedStyle(stageEl).position : '',
        htmlOverflowY: getComputedStyle(document.documentElement).overflowY,
        bodyOverflowY: getComputedStyle(document.body).overflowY,
      }
    })
    expect(layoutBefore.sectionPosition).not.toBe('fixed')
    expect(layoutBefore.sectionPosition).not.toBe('sticky')
    expect(layoutBefore.stagePosition).not.toBe('fixed')
    expect(layoutBefore.stagePosition).not.toBe('sticky')
    expect(layoutBefore.htmlOverflowY).not.toBe('hidden')
    expect(layoutBefore.bodyOverflowY).not.toBe('hidden')

    // 2. Scrollear por debajo del umbral (~10% visible): NO debe disparar todavía.
    await page.evaluate(() => {
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      if (!sectionEl) return
      const rect = sectionEl.getBoundingClientRect()
      const targetScroll = window.scrollY + rect.top - window.innerHeight + rect.height * 0.1
      window.scrollTo({ top: Math.max(0, targetScroll), behavior: 'instant' })
    })
    await page.waitForTimeout(180)
    await expect(stage).toHaveAttribute('data-tree-animation', 'waiting')
    await expect(stage).toHaveAttribute('data-tree-animation-plays', '0')

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, '01-waiting-before-threshold-1440.png'),
      })
    }

    // 3. Cruzar ~25% de visibilidad: dispara la timeline automáticamente una sola vez.
    const startedAt = Date.now()
    await page.evaluate(() => {
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      if (!sectionEl) return
      const rect = sectionEl.getBoundingClientRect()
      const targetScroll = window.scrollY + rect.top - window.innerHeight + rect.height * 0.3
      window.scrollTo({ top: Math.max(0, targetScroll), behavior: 'instant' })
    })

    await expect(stage).toHaveAttribute('data-tree-animation', 'playing', { timeout: 2_000 })
    await expect(stage).toHaveAttribute('data-tree-animation-plays', '1')

    // 4. Durante la secuencia: el scroll permanece 100% libre (sin pinning ni scrub).
    const scrollDuringStart = await page.evaluate(() => window.scrollY)
    await page.evaluate(() => {
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      if (!sectionEl) return
      const rect = sectionEl.getBoundingClientRect()
      window.scrollTo({
        top: Math.max(0, window.scrollY + rect.top - 24),
        behavior: 'instant',
      })
    })
    const scrollAfterMove = await page.evaluate(() => window.scrollY)
    expect(scrollAfterMove).toBeGreaterThan(scrollDuringStart + 100)

    // Comprobar posición no fija/sticky en plena reproducción y progresión real de capas.
    await page.waitForTimeout(650)
    const midSnapshot = await page.evaluate(() => {
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      const rootPath = document.querySelector<SVGPathElement>(
        'path[data-tree-path-id="raiz-left-primary"]',
      )
      const fruitCaption = document.querySelector<SVGTextElement>(
        '[data-tree-anchor="fruto-agenda"] .tree-node-caption',
      )
      return {
        sectionPosition: sectionEl ? getComputedStyle(sectionEl).position : '',
        rootOpacity: rootPath ? parseFloat(getComputedStyle(rootPath).opacity) : -1,
        fruitCaptionOpacity: fruitCaption ? parseFloat(getComputedStyle(fruitCaption).opacity) : -1,
      }
    })
    expect(midSnapshot.sectionPosition).not.toBe('fixed')
    expect(midSnapshot.sectionPosition).not.toBe('sticky')
    expect(midSnapshot.rootOpacity).toBeGreaterThan(0.5)
    expect(midSnapshot.fruitCaptionOpacity).toBeLessThan(0.5)

    if (shouldCapture) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, '02-mid-raices-tronco-1440.png'),
      })
      await page.waitForTimeout(1050)
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, '03-mid-ramas-frutos-1440.png'),
      })
    }

    // 5. Esperar finalización automática (sin requerir scroll adicional) y validar duración (~2–3 s).
    await expect(stage).toHaveAttribute('data-tree-animation', 'completed', { timeout: 6_000 })
    const elapsedMs = Date.now() - startedAt
    expect(elapsedMs).toBeGreaterThanOrEqual(1_800)
    expect(elapsedMs).toBeLessThanOrEqual(4_200)

    // Al finalizar, no quedan estilos inline residuales y se preservan los trazos punteados CSS.
    const completedState = await page.evaluate(() => {
      const svgEl = document.querySelector<SVGSVGElement>('svg[data-tree-svg]')
      const horizon = svgEl?.querySelector<SVGPathElement>(
        'path[data-tree-path-id="strata-ground-left"]',
      )
      const canopy = svgEl?.querySelector<SVGPathElement>(
        'path[data-tree-path-id="rama-canopy-arc"]',
      )
      const markers = Array.from(svgEl?.querySelectorAll('.tree-node-marker') ?? [])
      return {
        inlineStyledCount: svgEl?.querySelectorAll('[style]').length ?? -1,
        horizonDash: horizon ? getComputedStyle(horizon).strokeDasharray : 'none',
        canopyDash: canopy ? getComputedStyle(canopy).strokeDasharray : 'none',
        minMarkerOpacity: Math.min(
          ...markers.map((el) => parseFloat(getComputedStyle(el).opacity)),
        ),
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }
    })

    expect(completedState.inlineStyledCount).toBe(0)
    expect(completedState.horizonDash).not.toBe('none')
    expect(completedState.canopyDash).not.toBe('none')
    expect(completedState.minMarkerOpacity).toBe(1)
    expect(completedState.scrollWidth).toBe(completedState.clientWidth)

    if (shouldCapture) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, '04-completed-desktop-1440.png'),
      })
    }

    // 6. Salir completamente hacia arriba y volver a entrar: la animación NO debe repetirse.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(250)
    await section.scrollIntoViewIfNeeded()
    await page.waitForTimeout(350)

    await expect(stage).toHaveAttribute('data-tree-animation', 'completed')
    await expect(stage).toHaveAttribute('data-tree-animation-plays', '1')

    // El hover sobre los nodos sigue mostrando preview intacto después de terminar GSAP.
    const sampleLink = svg.locator('a[data-tree-node-link="fruto-agenda"]')
    await sampleLink.hover()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('permite navegar desde un nodo durante la animación y desmonta sin errores ni fugas', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la interacción durante la animación del árbol SVG se valida en desktop',
    )

    const consoleMessages: string[] = []
    const pageErrors: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const stage = section.locator('[data-tree-desktop] .tree-stage')
    await expect(stage).toHaveAttribute('data-tree-animation', 'waiting')

    await section.scrollIntoViewIfNeeded()
    await expect(stage).toHaveAttribute('data-tree-animation', 'playing', { timeout: 2_000 })

    // Abrir un artículo inmediatamente mientras la secuencia todavía está corriendo.
    const link = section.locator('a[data-tree-node-link="tronco-flujo-web"]')
    await link.click()

    await expect(page).toHaveURL('/articulos/tronco-flujo-web-y-datos')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Organización de datos y recorrido completo',
    )

    // Dejar correr el tiempo de la timeline ya desmontada para confirmar limpieza total.
    await page.waitForTimeout(400)

    await page.getByRole('link', { name: 'Volver a la home' }).click()
    await expect(page).toHaveURL('/')

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('completa correctamente la animación en tablet 768px sin overflow', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1440', 'se ejecuta una vez en el perfil desktop')

    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const stage = section.locator('[data-tree-desktop] .tree-stage')

    await section.scrollIntoViewIfNeeded()
    await expect(stage).toHaveAttribute('data-tree-animation', 'completed', { timeout: 6_000 })
    await expect(stage).toHaveAttribute('data-tree-animation-plays', '1')

    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(noOverflow).toBe(true)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, '05-completed-tablet-768.png'),
      })
    }
  })

  test('con prefers-reduced-motion muestra el árbol completo inmediatamente sin secuencia decorativa', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la verificación de reduced motion del árbol SVG corre en desktop',
    )

    const gsapRequests: string[] = []
    page.on('request', (request) => {
      if (/\/assets\/gsap-/i.test(request.url())) {
        gsapRequests.push(request.url())
      }
    })

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const stage = section.locator('[data-tree-desktop] .tree-stage')
    const svg = stage.locator('svg[data-tree-svg]')

    await expect(stage).toHaveAttribute('data-tree-animation', 'reduced')

    await section.scrollIntoViewIfNeeded()
    const minOpacity = await page.evaluate(() => {
      const elements = Array.from(
        document.querySelectorAll(
          'svg[data-tree-svg] .tree-path, svg[data-tree-svg] .tree-node-marker, svg[data-tree-svg] .tree-node-caption',
        ),
      )
      return Math.min(...elements.map((el) => parseFloat(getComputedStyle(el).opacity)))
    })
    expect(minOpacity).toBe(1)
    expect(await svg.locator('[style]').count()).toBe(0)
    expect(gsapRequests).toEqual([])

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, '06-reduced-motion-1440.png'),
      })
    }
  })

  test('en mobile (< 640px) mantiene la vista estática sin activar la timeline desktop', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'desktop-1440',
      'valida que mobile-390 y narrow-320 no ejecuten la secuencia desktop',
    )

    const gsapRequests: string[] = []
    page.on('request', (request) => {
      if (/\/assets\/gsap-/i.test(request.url())) {
        gsapRequests.push(request.url())
      }
    })

    await page.goto('/')

    const stage = page.locator('[data-tree-desktop] .tree-stage')
    const mobileView = page.locator('[data-tree-mobile]')

    await mobileView.scrollIntoViewIfNeeded()
    await expect(mobileView).toBeVisible()
    await expect(stage).toHaveAttribute('data-tree-animation', 'static')
    expect(gsapRequests).toEqual([])
  })
})
