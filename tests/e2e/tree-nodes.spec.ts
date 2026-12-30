import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { treeDataset } from '../../src/data/tree'

const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts', 'f017')
const shouldCapture = process.env.CAPTURE_TREE_NODES_SCREENSHOTS === '1'

type RectBox = {
  left: number
  top: number
  right: number
  bottom: number
  width: number
  height: number
}

async function assertPreviewInsideViewportAndDisjoint(
  page: Page,
  nodeId: string,
  targetLocator: Locator,
) {
  const preview = page.locator('[data-tree-preview]')
  await expect(preview).toBeVisible()
  await expect(preview).toHaveAttribute('data-tree-preview-node', nodeId)
  await expect(preview).toHaveAttribute('data-positioned', 'true')

  const geometry = await page.evaluate(
    ([previewEl, visualEl]) => {
      if (!previewEl || !visualEl) return null
      const p = previewEl.getBoundingClientRect()
      const t = visualEl.getBoundingClientRect()
      return {
        preview: {
          left: p.left,
          top: p.top,
          right: p.right,
          bottom: p.bottom,
          width: p.width,
          height: p.height,
        } satisfies RectBox,
        target: {
          left: t.left,
          top: t.top,
          right: t.right,
          bottom: t.bottom,
          width: t.width,
          height: t.height,
        } satisfies RectBox,
        viewportWidth: document.documentElement.clientWidth,
        viewportHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
      }
    },
    [await preview.elementHandle(), await targetLocator.elementHandle()],
  )

  expect(geometry).not.toBeNull()
  if (!geometry) return

  expect(geometry.preview.left).toBeGreaterThanOrEqual(8)
  expect(geometry.preview.top).toBeGreaterThanOrEqual(8)
  expect(geometry.preview.right).toBeLessThanOrEqual(geometry.viewportWidth - 8)
  expect(geometry.preview.bottom).toBeLessThanOrEqual(geometry.viewportHeight - 8)
  expect(geometry.scrollWidth).toBe(geometry.viewportWidth)

  const overlapsTarget =
    geometry.preview.left < geometry.target.right &&
    geometry.preview.right > geometry.target.left &&
    geometry.preview.top < geometry.target.bottom &&
    geometry.preview.bottom > geometry.target.top

  expect(
    overlapsTarget,
    `el preview de ${nodeId} no debe tapar el target (${JSON.stringify(geometry.preview)} vs ${JSON.stringify(geometry.target)})`,
  ).toBe(false)
}

test.describe('nodos interactivos, previews y navegación (F017)', () => {
  test('cada nodo es un enlace real válido y hover/foco muestran el mismo preview sin recortes ni solapar el target', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'los nodos del árbol SVG completo aplican en desktop/tablet (>= 640px); mobile usa tree-mobile.spec.ts (F018)',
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
    await section.scrollIntoViewIfNeeded()

    const nodeLinks = section.locator('a[data-tree-node-link]')
    await expect(nodeLinks).toHaveCount(treeDataset.nodes.length)

    for (const node of treeDataset.nodes) {
      const link = section.locator(`a[data-tree-node-link="${node.id}"]`)
      await expect(link).toHaveAttribute('href', `/articulos/${node.slug}`)
      await expect(link).toHaveAttribute('aria-label', /.+/)
    }

    if (shouldCapture && testInfo.project.name === 'desktop-1440') {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, 'tree-nodes-idle-desktop-1440.png'),
      })
    }

    // Foco con teclado en los 3 niveles (funciona en desktop, mobile-390 y narrow-320)
    const sampleNodes = ['fruto-agenda', 'tronco-flujo-web', 'raiz-curiosidad'] as const
    for (const nodeId of sampleNodes) {
      const link = section.locator(`a[data-tree-node-link="${nodeId}"]`)
      const visual = section.locator(`[data-tree-node-visual="${nodeId}"]`)
      await link.scrollIntoViewIfNeeded()
      await link.focus()

      await assertPreviewInsideViewportAndDisjoint(page, nodeId, visual)

      if (shouldCapture && nodeId === 'tronco-flujo-web') {
        mkdirSync(ARTIFACTS_DIR, { recursive: true })
        await page.screenshot({
          path: path.join(ARTIFACTS_DIR, `tree-preview-focus-${testInfo.project.name}.png`),
        })
      }

      // Escape cierra el preview manteniendo el foco en el nodo activo
      await page.keyboard.press('Escape')
      await expect(page.locator('[data-tree-preview]')).toHaveCount(0)
      await expect(link).toBeFocused()
      await link.blur()
    }

    // En desktop verificamos también hover con mouse, equivalencia hover=focus y navegación por Enter y click
    if (testInfo.project.name === 'desktop-1440') {
      const hoverNodeId = 'fruto-catalogo'
      const hoverLink = section.locator(`a[data-tree-node-link="${hoverNodeId}"]`)
      const hoverVisual = section.locator(`[data-tree-node-visual="${hoverNodeId}"]`)
      await hoverLink.scrollIntoViewIfNeeded()
      await hoverLink.hover()

      const preview = page.locator('[data-tree-preview]')
      await assertPreviewInsideViewportAndDisjoint(page, hoverNodeId, hoverVisual)
      const hoverText = await preview.textContent()

      if (shouldCapture) {
        await page.screenshot({
          path: path.join(ARTIFACTS_DIR, 'tree-preview-hover-desktop-1440.png'),
        })
      }

      // Quitar mouse y activar foco real con teclado para comprobar equivalencia exacta
      await page.mouse.move(10, 10)
      await expect(preview).toHaveCount(0)

      await hoverLink.focus()
      await assertPreviewInsideViewportAndDisjoint(page, hoverNodeId, hoverVisual)
      expect(await preview.textContent()).toBe(hoverText)

      // Navegación por Enter hacia el artículo
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL('/articulos/fruto-catalogo-biblioteca-demo')
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Catálogo accesible')

      // Volver a home y navegar por click a otro nodo
      await page.getByRole('link', { name: 'Volver a la home' }).click()
      await expect(page).toHaveURL('/')
      const rootLink = page.locator('a[data-tree-node-link="raiz-orden"]')
      await rootLink.scrollIntoViewIfNeeded()
      await rootLink.click()
      await expect(page).toHaveURL('/articulos/raiz-orden-y-documentacion')
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Hábitos de estudio')
    }

    expect(consoleMessages).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('reubica el preview sin recortes en bordes extremos del viewport y en tablet 768px', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1440', 'se ejecuta una vez en el perfil desktop')

    await page.goto('/')

    // Forzar el nodo superior (`fruto-agenda`) pegado al borde superior del viewport
    await page.evaluate(() => {
      const target = document.querySelector('[data-tree-node-visual="fruto-agenda"]')
      if (!target) return
      const rect = target.getBoundingClientRect()
      window.scrollBy(0, rect.top - 24)
    })

    const topLink = page.locator('a[data-tree-node-link="fruto-agenda"]')
    const topVisual = page.locator('[data-tree-node-visual="fruto-agenda"]')
    await topLink.focus()
    await assertPreviewInsideViewportAndDisjoint(page, 'fruto-agenda', topVisual)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'tree-preview-top-edge-desktop-1440.png'),
      })
    }

    // Forzar el nodo inferior (`raiz-orden`) pegado al borde inferior del viewport
    await page.evaluate(() => {
      const target = document.querySelector('[data-tree-node-visual="raiz-orden"]')
      if (!target) return
      const rect = target.getBoundingClientRect()
      window.scrollBy(0, rect.bottom - (window.innerHeight - 24))
    })

    const bottomLink = page.locator('a[data-tree-node-link="raiz-orden"]')
    const bottomVisual = page.locator('[data-tree-node-visual="raiz-orden"]')
    await bottomLink.focus()
    await assertPreviewInsideViewportAndDisjoint(page, 'raiz-orden', bottomVisual)

    // Tablet 768px
    await page.setViewportSize({ width: 768, height: 1024 })
    const sideLink = page.locator('a[data-tree-node-link="fruto-organizador"]')
    const sideVisual = page.locator('[data-tree-node-visual="fruto-organizador"]')
    await sideLink.scrollIntoViewIfNeeded()
    await sideLink.focus()
    await assertPreviewInsideViewportAndDisjoint(page, 'fruto-organizador', sideVisual)

    if (shouldCapture) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'tree-preview-tablet-768.png'),
      })
    }
  })

  test('en dispositivo táctil tablet un único tap abre el artículo desde el SVG sin exigir hover ni doble tap', async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'se valida una vez con contexto táctil tablet 768px (mobile 390px usa tree-mobile.spec.ts)',
    )

    const context = await browser.newContext({
      viewport: { width: 768, height: 1024 },
      hasTouch: true,
      isMobile: true,
    })
    const page = await context.newPage()
    const consoleMessages: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })

    await page.goto('/')
    const targetLink = page.locator('a[data-tree-node-link="tronco-modelado"]')
    await targetLink.scrollIntoViewIfNeeded()

    // Un solo tap debe navegar directamente al artículo, sin estado intermedio ni doble tap
    await targetLink.tap()
    await expect(page).toHaveURL('/articulos/tronco-modelado-antes-de-programar')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Análisis y modelado de sistemas',
    )

    expect(consoleMessages).toEqual([])
    await context.close()
  })

  test.describe('sin JavaScript (HTML prerenderizado)', () => {
    test.use({ javaScriptEnabled: false })

    test('los 10 nodos son enlaces navegables directamente desde el HTML estático', async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== 'desktop-1440',
        'el árbol SVG completo aplica en desktop/tablet (>= 640px); mobile usa tree-mobile.spec.ts (F018)',
      )
      await page.goto('/')

      const links = page.locator('section[data-narrative-tree] a[data-tree-node-link]')
      await expect(links).toHaveCount(treeDataset.nodes.length)

      const firstFruit = page.locator('a[data-tree-node-link="fruto-agenda"]')
      await expect(firstFruit).toHaveAttribute('href', '/articulos/fruto-agenda-taller-demo')
      await firstFruit.click()
      await expect(page).toHaveURL('/articulos/fruto-agenda-taller-demo')
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Agenda simple de turnos')
    })
  })
})
