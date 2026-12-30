import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { TREE_LAYER_ORDER } from '../../src/data/tree-artwork'

const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts', 'f016')
const shouldCapture = process.env.CAPTURE_TREE_SCREENSHOTS === '1'

test.describe('árbol SVG estático por capas (F016)', () => {
  test('renderiza el árbol con viewBox, todas las capas y 10 anclajes sin errores ni overflow', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'el árbol SVG completo aplica en desktop/tablet (>= 640px); mobile usa tree-mobile.spec.ts (F018)',
    )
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

    const section = page.locator('section[data-narrative-tree]')
    const svg = section.locator('svg[data-tree-svg]')
    await expect(section).toBeVisible()
    await expect(svg).toBeVisible()
    await expect(svg).toHaveAttribute('viewBox', '0 0 1000 900')
    await expect(section.locator('img, image, canvas')).toHaveCount(0)

    const metrics = await page.evaluate((expectedLayers) => {
      const svgEl = document.querySelector<SVGSVGElement>('svg[data-tree-svg]')
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      if (!svgEl || !sectionEl) return null

      const layers = Array.from(svgEl.querySelectorAll('[data-tree-layer]')).map((el) =>
        el.getAttribute('data-tree-layer'),
      )
      const anchors = svgEl.querySelectorAll('[data-tree-anchor]').length
      const fruits = svgEl.querySelectorAll('[data-tree-fruit]').length
      const paths = svgEl.querySelectorAll('path[data-tree-path]').length
      const primitives = svgEl.querySelectorAll('path, circle, rect, line, polygon').length
      const rect = svgEl.getBoundingClientRect()
      const sectionStyle = getComputedStyle(sectionEl)

      return {
        layers,
        expectedLayersMatch: JSON.stringify(layers) === JSON.stringify(expectedLayers),
        anchors,
        fruits,
        paths,
        primitives,
        svgBytes: new Blob([svgEl.outerHTML]).size,
        width: rect.width,
        height: rect.height,
        position: sectionStyle.position,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }
    }, TREE_LAYER_ORDER)

    expect(metrics).not.toBeNull()
    if (!metrics) return

    expect(metrics.expectedLayersMatch).toBe(true)
    expect(metrics.anchors).toBe(10)
    expect(metrics.fruits).toBe(3)
    expect(metrics.paths).toBeGreaterThanOrEqual(20)
    expect(metrics.primitives).toBeLessThanOrEqual(95)
    // Incluye los 10 enlaces semánticos `<a>`, etiquetas visibles y anillos de foco (F017).
    expect(metrics.svgBytes).toBeLessThan(24_000)
    expect(metrics.width).toBeGreaterThan(220)
    expect(metrics.height).toBeGreaterThan(190)
    expect(metrics.position).not.toBe('fixed')
    expect(metrics.position).not.toBe('sticky')
    expect(metrics.scrollWidth).toBe(metrics.clientWidth)

    // Scroll libre hasta la sección del árbol y de vuelta
    await section.scrollIntoViewIfNeeded()
    const scrollAfter = await page.evaluate(() => window.scrollY)
    expect(scrollAfter).toBeGreaterThan(0)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, `tree-${testInfo.project.name}.png`),
      })
    }

    expect(consoleMessages).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('mantiene legibilidad y ausencia de overflow en tablet 768px', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1440', 'se ejecuta una vez en el perfil desktop')

    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const svg = section.locator('svg[data-tree-svg]')
    await section.scrollIntoViewIfNeeded()
    await expect(svg).toBeVisible()

    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      svgWidth: document.querySelector('svg[data-tree-svg]')?.getBoundingClientRect().width ?? 0,
    }))

    expect(layout.scrollWidth).toBe(layout.clientWidth)
    expect(layout.svgWidth).toBeGreaterThan(500)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, 'tree-tablet-768.png'),
      })
    }
  })

  test.describe('sin JavaScript ni GSAP (HTML prerenderizado)', () => {
    test.use({ javaScriptEnabled: false })

    test('muestra el árbol completo, todas las capas y los 10 anclajes sin ejecutar JS', async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== 'desktop-1440',
        'el árbol SVG completo aplica en desktop/tablet (>= 640px); mobile usa tree-mobile.spec.ts (F018)',
      )
      await page.goto('/')

      const section = page.locator('section[data-narrative-tree]')
      const svg = section.locator('svg[data-tree-svg]')

      await expect(svg).toBeVisible()
      await expect(svg).toHaveAttribute('viewBox', '0 0 1000 900')
      await expect(svg.locator('[data-tree-layer]')).toHaveCount(TREE_LAYER_ORDER.length)
      await expect(svg.locator('[data-tree-anchor]')).toHaveCount(10)
      await expect(section.locator('[data-tree-legend-section]')).toHaveCount(3)
    })
  })
})
