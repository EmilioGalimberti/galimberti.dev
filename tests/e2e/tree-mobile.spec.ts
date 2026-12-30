import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { treeDataset } from '../../src/data/tree'
import {
  getMobileSectionAnchorId,
  MOBILE_DIAGRAM_SECTION_ORDER,
  MOBILE_TREE_VIEWBOX_ATTR,
} from '../../src/lib/tree-mobile'

const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts', 'f018')
const shouldCapture = process.env.CAPTURE_TREE_MOBILE_SCREENSHOTS === '1'

test.describe('árbol mobile simplificado y lista equivalente (F018)', () => {
  test('muestra diagrama simplificado y los tres grupos navegables sin overflow ni previews recortados en 390px y 320px', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'desktop-1440',
      'la vista mobile aplica por debajo del breakpoint sm (< 640px)',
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
    const desktopView = section.locator('[data-tree-desktop]')
    const mobileView = section.locator('[data-tree-mobile]')
    const mobileDiagram = mobileView.locator('svg[data-tree-mobile-diagram]')

    await section.scrollIntoViewIfNeeded()
    await expect(desktopView).toBeHidden()
    await expect(mobileView).toBeVisible()
    await expect(mobileDiagram).toBeVisible()
    await expect(mobileDiagram).toHaveAttribute('viewBox', MOBILE_TREE_VIEWBOX_ATTR)
    await expect(mobileView.locator('img, image, canvas')).toHaveCount(0)
    await expect(mobileDiagram.locator('[data-tree-mobile-marker]')).toHaveCount(
      treeDataset.nodes.length,
    )
    await expect(page.locator('[data-tree-preview]')).toHaveCount(0)

    // Sin pinning ni overflow horizontal; targets cómodos >= 44px en los saltos y artículos
    const layoutMetrics = await page.evaluate(() => {
      const sectionEl = document.querySelector<HTMLElement>('section[data-narrative-tree]')
      const mobileEl = document.querySelector<HTMLElement>('[data-tree-mobile]')
      const jumps = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('[data-tree-mobile-jump]'),
      )
      const items = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('[data-tree-mobile-link]'),
      )
      const viewportWidth = document.documentElement.clientWidth

      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: viewportWidth,
        sectionPosition: sectionEl ? getComputedStyle(sectionEl).position : '',
        mobilePosition: mobileEl ? getComputedStyle(mobileEl).position : '',
        jumpHeights: jumps.map((el) => el.getBoundingClientRect().height),
        jumpOverflow: jumps.some((el) => el.getBoundingClientRect().right > viewportWidth + 1),
        itemHeights: items.map((el) => el.getBoundingClientRect().height),
        itemOverflow: items.some((el) => el.getBoundingClientRect().right > viewportWidth + 1),
      }
    })

    expect(layoutMetrics.scrollWidth).toBe(layoutMetrics.clientWidth)
    expect(layoutMetrics.sectionPosition).not.toBe('fixed')
    expect(layoutMetrics.sectionPosition).not.toBe('sticky')
    expect(layoutMetrics.mobilePosition).not.toBe('fixed')
    expect(layoutMetrics.mobilePosition).not.toBe('sticky')
    expect(layoutMetrics.jumpHeights).toHaveLength(3)
    expect(Math.min(...layoutMetrics.jumpHeights)).toBeGreaterThanOrEqual(44)
    expect(layoutMetrics.jumpOverflow).toBe(false)
    expect(layoutMetrics.itemHeights).toHaveLength(treeDataset.nodes.length)
    expect(Math.min(...layoutMetrics.itemHeights)).toBeGreaterThanOrEqual(44)
    expect(layoutMetrics.itemOverflow).toBe(false)

    // Orden canónico de grupos (raíces → tronco → frutos) y presencia de los 10 artículos con resumen visible
    const groups = mobileView.locator('[data-tree-mobile-group]')
    await expect(groups).toHaveCount(3)
    await expect(groups.nth(0)).toHaveAttribute('data-tree-mobile-group', 'raiz')
    await expect(groups.nth(1)).toHaveAttribute('data-tree-mobile-group', 'tronco')
    await expect(groups.nth(2)).toHaveAttribute('data-tree-mobile-group', 'fruto')

    for (const sectionId of MOBILE_DIAGRAM_SECTION_ORDER) {
      const jumpLink = mobileView.locator(`a[data-tree-mobile-jump="${sectionId}"]`)
      await expect(jumpLink).toBeVisible()
      await expect(jumpLink).toHaveAttribute('href', `#${getMobileSectionAnchorId(sectionId)}`)
    }

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await page.evaluate(() => {
        const heading = document.getElementById('tree-section-heading')
        if (!heading) return
        window.scrollBy(0, heading.getBoundingClientRect().top - 24)
      })
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, `tree-mobile-top-${testInfo.project.name}.png`),
      })
      await page.evaluate(() => {
        const frutos = document.getElementById('arbol-fruto')
        if (!frutos) return
        window.scrollBy(0, frutos.getBoundingClientRect().top - 24)
      })
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, `tree-mobile-frutos-${testInfo.project.name}.png`),
      })
      await section.scrollIntoViewIfNeeded()
    }

    // Reflow a 200% de tamaño de fuente sin overflow horizontal (especialmente crítico en 320px)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const zoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(zoomOverflow).toBe(true)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })

    // Recorrido real por los 3 grupos: salta con el índice y abre un artículo de cada nivel
    const samples = [
      {
        section: 'raiz' as const,
        nodeId: 'raiz-curiosidad',
        url: '/articulos/raiz-curiosidad-por-los-sistemas',
        heading: 'Curiosidad temprana por entender cómo funcionan los sistemas',
      },
      {
        section: 'tronco' as const,
        nodeId: 'tronco-flujo-web',
        url: '/articulos/tronco-flujo-web-y-datos',
        heading: 'Organización de datos y recorrido completo de una aplicación web',
      },
      {
        section: 'fruto' as const,
        nodeId: 'fruto-catalogo',
        url: '/articulos/fruto-catalogo-biblioteca-demo',
        heading: 'Catálogo accesible para una biblioteca comunitaria',
      },
    ]

    for (const sample of samples) {
      await mobileView.locator(`a[data-tree-mobile-jump="${sample.section}"]`).click()
      await expect(page).toHaveURL(new RegExp(`#${getMobileSectionAnchorId(sample.section)}$`))

      const link = mobileView.locator(`a[data-tree-mobile-link="${sample.nodeId}"]`)
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeVisible()
      await link.click()

      await expect(page).toHaveURL(sample.url)
      await expect(page.getByRole('heading', { level: 1 })).toContainText(sample.heading)

      await page.getByRole('link', { name: 'Volver a la home' }).click()
      await expect(page).toHaveURL('/')
    }

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('compara automáticamente destinos entre el árbol desktop y la lista mobile y limpia previews al achicar', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la comparación entre desktop, tablet y mobile corre en un único proyecto',
    )

    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const desktopView = section.locator('[data-tree-desktop]')
    const mobileView = section.locator('[data-tree-mobile]')

    await section.scrollIntoViewIfNeeded()
    await expect(desktopView).toBeVisible()
    await expect(mobileView).toBeHidden()

    const desktopDestinations = await desktopView
      .locator('a[data-tree-node-link]')
      .evaluateAll((anchors) =>
        anchors.map((el) => ({
          id: el.getAttribute('data-tree-node-link'),
          section: el.getAttribute('data-tree-node-section'),
          href: el.getAttribute('href'),
        })),
      )

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, 'tree-desktop-1440.png'),
      })
    }

    // Abrir un preview en desktop y achicar el viewport a mobile: no debe quedar ningún preview recortado
    await desktopView.locator('a[data-tree-node-link="fruto-agenda"]').focus()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()

    // Tablet 768px sigue usando el árbol completo sin overflow
    await page.setViewportSize({ width: 768, height: 1024 })
    await expect(desktopView).toBeVisible()
    await expect(mobileView).toBeHidden()
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(tabletOverflow).toBe(true)

    if (shouldCapture) {
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, 'tree-tablet-768.png'),
      })
    }

    // Mobile 390px cambia a la representación simplificada y descarta el preview desktop
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(desktopView).toBeHidden()
    await expect(mobileView).toBeVisible()
    await expect(page.locator('[data-tree-preview]')).toHaveCount(0)

    const mobileDestinations = await mobileView
      .locator('a[data-tree-mobile-link]')
      .evaluateAll((anchors) =>
        anchors.map((el) => ({
          id: el.getAttribute('data-tree-mobile-link'),
          section: el.getAttribute('data-tree-mobile-section'),
          href: el.getAttribute('href'),
        })),
      )

    expect(desktopDestinations).toHaveLength(treeDataset.nodes.length)
    expect(mobileDestinations).toEqual(desktopDestinations)
  })

  test('en touch mobile un único tap abre el artículo sin hover ni doble tap', async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-390',
      'se valida una vez con contexto táctil mobile 390px',
    )

    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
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
    const mobileView = page.locator('[data-tree-mobile]')
    await mobileView.scrollIntoViewIfNeeded()

    // Tap en el salto de Frutos y luego un único tap directo al artículo
    await mobileView.locator('a[data-tree-mobile-jump="fruto"]').tap()
    await expect(page).toHaveURL(/#arbol-fruto$/)

    const targetLink = mobileView.locator('a[data-tree-mobile-link="fruto-agenda"]')
    await targetLink.scrollIntoViewIfNeeded()
    await targetLink.tap()

    await expect(page).toHaveURL('/articulos/fruto-agenda-taller-demo')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Agenda simple de turnos')
    expect(consoleMessages).toEqual([])

    await context.close()
  })

  test.describe('sin JavaScript (HTML prerenderizado mobile)', () => {
    test.use({ javaScriptEnabled: false })

    test('muestra los 3 grupos y los 10 enlaces navegables en mobile sin JS', async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name === 'desktop-1440',
        'prueba de vista mobile prerenderizada en 390px y 320px',
      )

      await page.goto('/')

      const desktopView = page.locator('[data-tree-desktop]')
      const mobileView = page.locator('[data-tree-mobile]')
      await expect(desktopView).toBeHidden()
      await expect(mobileView).toBeVisible()
      await expect(mobileView.locator('[data-tree-mobile-group]')).toHaveCount(3)
      await expect(mobileView.locator('a[data-tree-mobile-link]')).toHaveCount(
        treeDataset.nodes.length,
      )

      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      )
      expect(noOverflow).toBe(true)

      const link = mobileView.locator('a[data-tree-mobile-link="raiz-orden"]')
      await expect(link).toHaveAttribute('href', '/articulos/raiz-orden-y-documentacion')
      await link.click()
      await expect(page).toHaveURL('/articulos/raiz-orden-y-documentacion')
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Hábitos de estudio')
    })
  })
})
