import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { treeDataset } from '../../src/data/tree'

const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts', 'f020')
const shouldCapture = process.env.CAPTURE_TREE_RESILIENCE_SCREENSHOTS === '1'

declare global {
  interface Window {
    __treeObservedSections?: number
  }
}

test.describe('resiliencia y reduced motion del árbol (F020)', () => {
  test('con prefers-reduced-motion muestra el árbol completo sin movimiento decorativo y soporta activación en vivo', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la matriz desktop/tablet y cambio en vivo de reduced motion corre en el perfil desktop',
    )

    const consoleMessages: string[] = []
    const pageErrors: string[] = []
    const gsapRequests: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('request', (request) => {
      if (/\/assets\/gsap-/i.test(request.url())) {
        gsapRequests.push(request.url())
      }
    })

    // 1. Carga inicial con reduced motion en desktop 1440px: todo visible de inmediato, cero GSAP.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const stage = section.locator('[data-tree-desktop] .tree-stage')
    const svg = stage.locator('svg[data-tree-svg]')

    await expect(stage).toHaveAttribute('data-tree-animation', 'reduced')
    await section.scrollIntoViewIfNeeded()

    const initialMetrics = await page.evaluate(() => {
      const svgEl = document.querySelector<SVGSVGElement>('svg[data-tree-svg]')
      const drawables = Array.from(
        svgEl?.querySelectorAll(
          '.tree-path, .tree-diagram-label, [data-tree-fruit] > *, .tree-node-marker, .tree-node-caption',
        ) ?? [],
      )
      const marker = svgEl?.querySelector<SVGGElement>('.tree-node-marker')
      return {
        drawableCount: drawables.length,
        minOpacity: Math.min(...drawables.map((el) => parseFloat(getComputedStyle(el).opacity))),
        inlineStyledCount: svgEl?.querySelectorAll('[style]').length ?? -1,
        markerTransitionDuration: marker ? getComputedStyle(marker).transitionDuration : '',
      }
    })

    expect(initialMetrics.drawableCount).toBeGreaterThan(40)
    expect(initialMetrics.minOpacity).toBe(1)
    expect(initialMetrics.inlineStyledCount).toBe(0)
    expect(parseFloat(initialMetrics.markerTransitionDuration)).toBeLessThanOrEqual(0.01)
    expect(gsapRequests).toEqual([])

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, '01-reduced-motion-desktop-1440.png'),
      })
    }

    // Hover sin transform de escala decorativa y foco/preview completos bajo reduced motion.
    const fruitLink = svg.locator('a[data-tree-node-link="fruto-agenda"]')
    await fruitLink.hover()
    const hoverTransform = await fruitLink
      .locator('.tree-node-marker')
      .evaluate((el) => getComputedStyle(el).transform)
    expect(hoverTransform).toBe('none')

    await fruitLink.focus()
    const preview = page.locator('[data-tree-preview]')
    await expect(preview).toBeVisible()
    await expect(preview.locator('.tree-preview__section svg')).toHaveCount(1)

    if (shouldCapture) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, '02-reduced-motion-focus-preview-1440.png'),
      })
    }

    await page.keyboard.press('Escape')
    await expect(preview).toHaveCount(0)
    await expect(fruitLink).toBeFocused()

    // Tablet 768px con reduced motion sin overflow.
    await page.setViewportSize({ width: 768, height: 1024 })
    await expect(stage).toHaveAttribute('data-tree-animation', 'reduced')
    const tabletNoOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(tabletNoOverflow).toBe(true)

    if (shouldCapture) {
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, '06-reduced-motion-tablet-768.png'),
      })
    }

    // 2. Cambio en vivo a reduced motion a mitad de una secuencia activa (`playing` -> `reduced`).
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')

    await expect(stage).toHaveAttribute('data-tree-animation', 'waiting')
    await section.scrollIntoViewIfNeeded()
    await expect(stage).toHaveAttribute('data-tree-animation', 'playing', { timeout: 2_000 })

    // Activar reduced motion mientras GSAP está dibujando: debe asentar el árbol completo de inmediato.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(stage).toHaveAttribute('data-tree-animation', 'reduced')

    const settledMidRun = await page.evaluate(() => {
      const svgEl = document.querySelector<SVGSVGElement>('svg[data-tree-svg]')
      const drawables = Array.from(
        svgEl?.querySelectorAll(
          '.tree-path, .tree-diagram-label, [data-tree-fruit] > *, .tree-node-marker, .tree-node-caption',
        ) ?? [],
      )
      const hidden = drawables
        .map((el) => ({
          tag: el.tagName,
          cls: el.getAttribute('class'),
          id: el.getAttribute('id') ?? el.getAttribute('data-tree-path-id'),
          style: el.getAttribute('style'),
          opacityAttr: el.getAttribute('opacity'),
          computedOpacity: getComputedStyle(el).opacity,
        }))
        .filter((item) => parseFloat(item.computedOpacity) < 1)
      return {
        minOpacity: Math.min(...drawables.map((el) => parseFloat(getComputedStyle(el).opacity))),
        inlineStyledCount: svgEl?.querySelectorAll('[style]').length ?? -1,
        hidden,
      }
    })
    expect(settledMidRun.hidden).toEqual([])
    expect(settledMidRun.minOpacity).toBe(1)
    expect(settledMidRun.inlineStyledCount).toBe(0)

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('en mobile 390px y 320px con reduced motion conserva contenido completo, navegación y cero overflow', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'desktop-1440',
      'valida reduced motion en mobile-390 y narrow-320',
    )

    const consoleMessages: string[] = []
    const pageErrors: string[] = []
    const gsapRequests: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('request', (request) => {
      if (/\/assets\/gsap-/i.test(request.url())) {
        gsapRequests.push(request.url())
      }
    })

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const mobileView = page.locator('[data-tree-mobile]')
    await mobileView.scrollIntoViewIfNeeded()
    await expect(mobileView).toBeVisible()
    await expect(mobileView.locator('[data-tree-mobile-group]')).toHaveCount(3)
    await expect(mobileView.locator('a[data-tree-mobile-link]')).toHaveCount(
      treeDataset.nodes.length,
    )

    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(noOverflow).toBe(true)
    expect(gsapRequests).toEqual([])

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      const fileName =
        testInfo.project.name === 'mobile-390'
          ? '07-reduced-motion-mobile-390.png'
          : '08-reduced-motion-narrow-320.png'
      await mobileView.locator('[data-tree-mobile-group="raiz"]').scrollIntoViewIfNeeded()
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, fileName) })
    }

    await mobileView.locator('a[data-tree-mobile-link="raiz-orden"]').click()
    await expect(page).toHaveURL('/articulos/raiz-orden-y-documentacion')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Hábitos de estudio')

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('si el chunk de GSAP falla en red, el árbol se muestra completo y todos los enlaces siguen navegables sin errores no capturados', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la carga diferida de GSAP solo ocurre en desktop/tablet (>= 640px)',
    )

    const pageErrors: string[] = []
    let abortedGsapRequests = 0

    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.route('**/assets/gsap-*.js', async (route) => {
      abortedGsapRequests += 1
      await route.abort('failed')
    })

    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const stage = section.locator('[data-tree-desktop] .tree-stage')
    const svg = stage.locator('svg[data-tree-svg]')

    // Antes de cruzar el umbral, los 10 enlaces ya existen en el DOM.
    await expect(stage).toHaveAttribute('data-tree-animation', 'waiting')
    await expect(svg.locator('a[data-tree-node-link]')).toHaveCount(treeDataset.nodes.length)

    // Al entrar en viewport intenta cargar GSAP, falla la red y degrada automáticamente a `static`.
    await section.scrollIntoViewIfNeeded()
    await expect(stage).toHaveAttribute('data-tree-animation', 'static', { timeout: 3_000 })
    expect(abortedGsapRequests).toBeGreaterThanOrEqual(1)

    const fallbackState = await page.evaluate(() => {
      const svgEl = document.querySelector<SVGSVGElement>('svg[data-tree-svg]')
      const drawables = Array.from(
        svgEl?.querySelectorAll(
          '.tree-path, .tree-diagram-label, [data-tree-fruit] > *, .tree-node-marker, .tree-node-caption',
        ) ?? [],
      )
      return {
        minOpacity: Math.min(...drawables.map((el) => parseFloat(getComputedStyle(el).opacity))),
        inlineStyledCount: svgEl?.querySelectorAll('[style]').length ?? -1,
      }
    })

    expect(fallbackState.minOpacity).toBe(1)
    expect(fallbackState.inlineStyledCount).toBe(0)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, '05-gsap-failed-static-fallback-1440.png'),
      })
    }

    // Preview con foco y navegación por click funcionan completos sin GSAP.
    const targetLink = svg.locator('a[data-tree-node-link="fruto-organizador"]')
    await targetLink.focus()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()
    await targetLink.click()

    await expect(page).toHaveURL('/articulos/fruto-organizador-estudio-demo')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Organizador de estudio y entregas universitarias',
    )
    expect(pageErrors).toEqual([])
  })

  test('los enlaces existen y navegan antes, durante y después de GSAP con foco predecible', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la secuencia GSAP desktop se prueba en desktop-1440',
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
    const svg = stage.locator('svg[data-tree-svg]')

    // 1. ANTES de GSAP (`waiting` en scrollY = 0): todos los enlaces existen con href válido.
    await expect(stage).toHaveAttribute('data-tree-animation', 'waiting')
    await expect(svg.locator('a[data-tree-node-link]')).toHaveCount(treeDataset.nodes.length)

    // Enfocar un nodo antes de cruzar el 25% (sin scrollear la ventana): se revela y navega con Enter.
    const beforeLink = svg.locator('a[data-tree-node-link="fruto-agenda"]')
    await beforeLink.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }))
    await expect(beforeLink).toBeFocused()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()

    const beforeOpacity = await beforeLink.evaluate((el) => {
      const marker = el.querySelector<SVGElement>('.tree-node-marker')
      const caption = el.querySelector<SVGElement>('.tree-node-caption')
      return {
        marker: marker ? parseFloat(getComputedStyle(marker).opacity) : -1,
        caption: caption ? parseFloat(getComputedStyle(caption).opacity) : -1,
      }
    })
    expect(beforeOpacity.marker).toBe(1)
    expect(beforeOpacity.caption).toBe(1)

    // Escape cierra el preview pero el nodo enfocado sigue visible y navegable con Enter.
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-tree-preview]')).toHaveCount(0)
    await expect(beforeLink).toBeFocused()
    const opacityAfterEscape = await beforeLink
      .locator('.tree-node-marker')
      .evaluate((el) => parseFloat(getComputedStyle(el).opacity))
    expect(opacityAfterEscape).toBe(1)

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/articulos/fruto-agenda-taller-demo')
    await expect(page.locator('main#contenido')).toBeFocused()

    // 2. DURANTE GSAP (`playing`): volver a home, disparar y abrir artículo con teclado en plena animación.
    await page.getByRole('link', { name: 'Volver a la home' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.locator('main#contenido')).toBeFocused()

    await section.scrollIntoViewIfNeeded()
    await expect(stage).toHaveAttribute('data-tree-animation', 'playing', { timeout: 2_000 })

    const duringLink = svg.locator('a[data-tree-node-link="tronco-calidad"]')
    await duringLink.focus()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/articulos/tronco-pruebas-y-criterio-de-calidad')
    await expect(page.locator('main#contenido')).toBeFocused()

    // 3. DESPUÉS de GSAP (`completed`): volver a home, dejar terminar y recorrer con teclado.
    await page.getByRole('link', { name: 'Volver a la home' }).click()
    await expect(page).toHaveURL('/')
    await section.scrollIntoViewIfNeeded()
    await expect(stage).toHaveAttribute('data-tree-animation', 'completed', { timeout: 6_000 })

    const afterLink = svg.locator('a[data-tree-node-link="raiz-equipo"]')
    await afterLink.focus()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/articulos/raiz-trabajo-en-equipo-inicial')
    await expect(page.locator('main#contenido')).toBeFocused()

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('la navegación repetida entre home y artículos no deja observers activos, previews ni errores', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la verificación de observers activos del árbol GSAP corre en desktop',
    )

    // Instrumentar IntersectionObserver para contar exactamente cuántas secciones del árbol siguen observadas.
    await page.addInitScript(() => {
      const NativeIO = window.IntersectionObserver
      const observedTreeNodes = new Set<Element>()

      const updateCount = () => {
        window.__treeObservedSections = observedTreeNodes.size
      }
      updateCount()

      class TrackedIntersectionObserver extends NativeIO {
        private readonly ownTargets = new Set<Element>()

        override observe(target: Element): void {
          if (target.matches('section[data-narrative-tree]')) {
            this.ownTargets.add(target)
            observedTreeNodes.add(target)
            updateCount()
          }
          super.observe(target)
        }

        override unobserve(target: Element): void {
          if (this.ownTargets.delete(target)) {
            observedTreeNodes.delete(target)
            updateCount()
          }
          super.unobserve(target)
        }

        override disconnect(): void {
          for (const target of this.ownTargets) {
            observedTreeNodes.delete(target)
          }
          this.ownTargets.clear()
          updateCount()
          super.disconnect()
        }
      }

      window.IntersectionObserver = TrackedIntersectionObserver
    })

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

    const hops = [
      {
        nodeId: 'raiz-curiosidad',
        url: '/articulos/raiz-curiosidad-por-los-sistemas',
        returnVia: 'link' as const,
      },
      {
        nodeId: 'tronco-modelado',
        url: '/articulos/tronco-modelado-antes-de-programar',
        returnVia: 'back' as const,
      },
      {
        nodeId: 'fruto-catalogo',
        url: '/articulos/fruto-catalogo-biblioteca-demo',
        returnVia: 'link' as const,
      },
    ]

    await page.goto('/')

    for (const hop of hops) {
      const section = page.locator('section[data-narrative-tree]')
      const stage = section.locator('[data-tree-desktop] .tree-stage')

      await expect(stage).toHaveAttribute('data-tree-animation', /^(?:waiting|playing|completed)$/)
      await section.scrollIntoViewIfNeeded()
      await expect(stage).toHaveAttribute('data-tree-animation', /^(?:playing|completed)$/, {
        timeout: 3_000,
      })

      // Clic inmediato sin esperar a que termine la animación.
      await section.locator(`a[data-tree-node-link="${hop.nodeId}"]`).click()
      await expect(page).toHaveURL(hop.url)
      await expect(page.locator('main#contenido')).toBeFocused()
      await expect(page.locator('[data-tree-preview]')).toHaveCount(0)

      // Dejar correr el reloj del navegador para asegurar que no quede ningún callback/observer huérfano.
      await page.waitForTimeout(250)
      const activeObserversOnArticle = await page.evaluate(
        () => window.__treeObservedSections ?? -1,
      )
      expect(activeObserversOnArticle).toBe(0)

      if (hop.returnVia === 'back') {
        await page.goBack()
      } else {
        await page.getByRole('link', { name: 'Volver a la home' }).click()
      }
      await expect(page).toHaveURL('/')
      await expect(page.locator('section[data-narrative-tree] a[data-tree-node-link]')).toHaveCount(
        treeDataset.nodes.length,
      )
    }

    // Probar también forward/back del historial del navegador sin errores.
    await page.goBack()
    await expect(page).toHaveURL('/articulos/fruto-catalogo-biblioteca-demo')
    expect(await page.evaluate(() => window.__treeObservedSections ?? -1)).toBe(0)

    await page.goForward()
    await expect(page).toHaveURL('/')
    await expect(page.locator('section[data-narrative-tree] a[data-tree-node-link]')).toHaveCount(
      treeDataset.nodes.length,
    )

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('comunica las secciones sin depender de color ni animación y conserva claridad en escala de grises y alto contraste', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la inspección visual en escala de grises y forced-colors corre en desktop',
    )

    const consoleMessages: string[] = []
    const pageErrors: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const section = page.locator('section[data-narrative-tree]')
    const svg = section.locator('svg[data-tree-svg]')
    await section.scrollIntoViewIfNeeded()

    // Verificar estructura semántica, formas distintas y textos de banda explícitos.
    const semantics = await page.evaluate(() => {
      const svgEl = document.querySelector<SVGSVGElement>('svg[data-tree-svg]')
      const groups = Array.from(svgEl?.querySelectorAll('[data-tree-anchor-group]') ?? []).map(
        (el) => ({
          section: el.getAttribute('data-tree-anchor-group'),
          role: el.getAttribute('role'),
          label: el.getAttribute('aria-label'),
        }),
      )
      const bandLabels = Array.from(svgEl?.querySelectorAll('.tree-diagram-label') ?? []).map(
        (el) => el.textContent?.trim() ?? '',
      )
      const legendSections = Array.from(
        document.querySelectorAll('[data-tree-legend-section]'),
      ).map((el) => ({
        section: el.getAttribute('data-tree-legend-section'),
        hasGlyph: Boolean(el.querySelector('svg')),
      }))
      const markerSignatures = {
        raiz: Boolean(
          svgEl?.querySelector('[data-tree-section="raiz"] path.tree-anchor-raiz-frame'),
        ),
        tronco:
          Boolean(
            svgEl?.querySelector('[data-tree-section="tronco"] circle.tree-anchor-tronco-outer'),
          ) &&
          Boolean(
            svgEl?.querySelector('[data-tree-section="tronco"] circle.tree-anchor-tronco-inner'),
          ),
        fruto:
          Boolean(
            svgEl?.querySelector('[data-tree-section="fruto"] circle.tree-anchor-fruto-outer'),
          ) && Boolean(svgEl?.querySelector('[data-tree-fruit] .tree-fruit-orbit')),
      }
      return { groups, bandLabels, legendSections, markerSignatures }
    })

    expect(semantics.groups.map((g) => g.section)).toEqual(['raiz', 'tronco', 'fruto'])
    for (const group of semantics.groups) {
      expect(group.role).toBe('group')
      expect(group.label?.length ?? 0).toBeGreaterThan(5)
    }
    expect(semantics.bandLabels).toEqual(['Frutos', 'Tronco', 'Raíces'])
    expect(semantics.legendSections).toEqual([
      { section: 'raiz', hasGlyph: true },
      { section: 'tronco', hasGlyph: true },
      { section: 'fruto', hasGlyph: true },
    ])
    expect(semantics.markerSignatures).toEqual({ raiz: true, tronco: true, fruto: true })

    // Simulación monocromática (sin señal de color)
    await page.evaluate(() => {
      document.documentElement.style.filter = 'grayscale(1)'
    })
    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await section.screenshot({
        path: path.join(ARTIFACTS_DIR, '03-grayscale-no-color-1440.png'),
      })
    }
    await page.evaluate(() => {
      document.documentElement.style.filter = ''
    })

    // Modo de colores forzados del sistema (`forced-colors: active`) con foco visible en un nodo
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const focusLink = svg.locator('a[data-tree-node-link="tronco-flujo-web"]')
    await focusLink.focus()
    await expect(page.locator('[data-tree-preview]')).toBeVisible()
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))))

    const forcedColorAudit = await page.evaluate(() => {
      const bandLabel = document.querySelector<SVGTextElement>('.tree-diagram-label')
      const activeCaption = document.querySelector<SVGTextElement>(
        '.tree-node-link[data-active="true"] .tree-node-caption',
      )
      const preview = document.querySelector<HTMLElement>('[data-tree-preview]')
      return {
        bandLabelFill: bandLabel ? getComputedStyle(bandLabel).fill : '',
        bandLabelStroke: bandLabel ? getComputedStyle(bandLabel).stroke : '',
        activeCaptionFill: activeCaption ? getComputedStyle(activeCaption).fill : '',
        previewBg: preview ? getComputedStyle(preview).backgroundColor : '',
        previewColor: preview ? getComputedStyle(preview).color : '',
      }
    })
    expect(forcedColorAudit.bandLabelStroke).toBe('none')
    expect(forcedColorAudit.bandLabelFill).toBe(forcedColorAudit.previewColor)
    expect(forcedColorAudit.activeCaptionFill).toBe(forcedColorAudit.previewColor)
    expect(forcedColorAudit.previewBg).not.toBe(forcedColorAudit.previewColor)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, '04-forced-colors-high-contrast-1440.png'),
      })
    }

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
  })
})
