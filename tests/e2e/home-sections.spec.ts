import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { contactSource } from '../../src/data/contact'
import { treeDataset } from '../../src/data/tree'
import { resolveContact } from '../../src/lib/contact'
import { HOME_SECTION_IDS } from '../../src/lib/prototype-content'

const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts', 'f021')
const shouldCapture = process.env.CAPTURE_HOME_SCREENSHOTS === '1'

test.describe('secciones de home y presentación para RR. HH. (F021)', () => {
  test('presenta árbol limpio en #trayectoria, #proyectos, #sobre-mi y cierre #contacto en footer con anchors reales', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-1440',
      'la verificación editorial completa y saltos por anchor en desktop/tablet corre en desktop-1440',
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
    await page.evaluate(() => document.fonts.ready)

    // 1. Los 4 destinos existen con IDs únicos y cero avisos de prototipo (D024).
    await expect(page.locator('[data-prototype-notice]')).toHaveCount(0)
    await expect(page.locator('[data-placeholder-badge]')).toHaveCount(0)

    const structure = await page.evaluate(
      (expectedIds) => {
        const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id)
        const duplicateIds = ids.filter((id, idx) => ids.indexOf(id) !== idx)
        const bodyText = document.body.textContent ?? ''

        const targets = expectedIds.map((id) => {
          const el = document.getElementById(id)
          const styles = el ? getComputedStyle(el) : null
          return {
            id,
            exists: Boolean(el),
            tag: el?.tagName ?? '',
            scrollMarginTop: styles ? parseFloat(styles.scrollMarginTop) : 0,
            hasHeading: Boolean(el?.querySelector('h2')),
            hasContactNav: Boolean(el?.querySelector('nav[aria-label="Contacto"]')),
          }
        })

        const treeIntroParagraphCount = document.querySelectorAll(
          'section#trayectoria > p, section#trayectoria > div > p',
        ).length
        const projectsIntroProseCount = document.querySelectorAll(
          'section#proyectos [data-home-section-prose]',
        ).length

        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(
          (el) => ({
            level: Number(el.tagName.slice(1)),
            text: el.textContent?.trim() ?? '',
          }),
        )

        // Medir ancho real de los párrafos de lectura visibles de #sobre-mi y resúmenes de #proyectos.
        const paragraphWidths = Array.from(
          document.querySelectorAll<HTMLParagraphElement>(
            'section#sobre-mi [data-home-section-prose] p, section#proyectos a[data-home-project-link] p',
          ),
        )
          .filter(
            (p) =>
              p.textContent &&
              p.textContent.trim().length > 80 &&
              p.getBoundingClientRect().width > 0,
          )
          .map((p) => ({
            width: Math.round(p.getBoundingClientRect().width),
            fontFamily: getComputedStyle(p).fontFamily,
          }))

        const hasForm = document.querySelectorAll('form, input, textarea').length > 0

        return {
          duplicateIds,
          bodyText,
          targets,
          treeIntroParagraphCount,
          projectsIntroProseCount,
          headings,
          paragraphWidths,
          hasForm,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }
      },
      [...HOME_SECTION_IDS],
    )

    expect(structure.duplicateIds).toEqual([])
    expect(structure.bodyText).not.toMatch(
      /\b(?:prototipo|mvp|proyecto demo|ejemplo ficticio|texto de muestra|fixture|sitio en construcción)\b/i,
    )
    expect(structure.bodyText).not.toMatch(/coronan el árbol/i)
    expect(structure.hasForm).toBe(false)
    expect(structure.treeIntroParagraphCount).toBe(0)
    expect(structure.projectsIntroProseCount).toBe(0)
    expect(structure.scrollWidth).toBe(structure.clientWidth)

    for (const target of structure.targets) {
      expect(target.exists, `falta #${target.id}`).toBe(true)
      expect(target.tag).toBe(target.id === 'contacto' ? 'FOOTER' : 'SECTION')
      expect(target.scrollMarginTop).toBeGreaterThanOrEqual(24)
      if (target.id === 'contacto') {
        expect(target.hasContactNav).toBe(true)
      } else {
        expect(target.hasHeading).toBe(true)
      }
    }

    // Jerarquía sin saltos y un único H1.
    expect(structure.headings.filter((h) => h.level === 1)).toHaveLength(1)
    for (let index = 1; index < structure.headings.length; index += 1) {
      const previous = structure.headings[index - 1]?.level ?? 1
      const current = structure.headings[index]?.level ?? 1
      expect(current).toBeLessThanOrEqual(previous + 1)
    }

    // Párrafos de lectura en Geist Sans y dentro de la medida controlada (~34rem / 544px).
    expect(structure.paragraphWidths.length).toBeGreaterThanOrEqual(4)
    for (const item of structure.paragraphWidths) {
      expect(item.fontFamily).toContain('Geist Variable')
      expect(item.width).toBeLessThanOrEqual(560)
      expect(item.width).toBeGreaterThanOrEqual(300)
    }

    // 2. Saltos directos por hash a cada uno de los cuatro destinos.
    for (const targetId of HOME_SECTION_IDS) {
      await page.goto(`/#${targetId}`)
      const box = await page.locator(`#${targetId}`).evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return {
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          viewportHeight: window.innerHeight,
        }
      })
      // El destino queda visible dentro del viewport al navegar por hash.
      expect(box.top, `#${targetId} debe quedar visible al saltar por hash`).toBeGreaterThanOrEqual(
        -8,
      )
      expect(box.top, `#${targetId} no debe quedar debajo del viewport`).toBeLessThan(
        box.viewportHeight - 40,
      )
    }

    // 3. Capturas de la home completa en desktop 1440px (con árbol ya asentado) y tablet 768px.
    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'home-full-desktop-1440.png'),
        fullPage: true,
      })

      await page.locator('section#trayectoria').scrollIntoViewIfNeeded()
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'home-section-trayectoria-1440.png'),
      })

      await page.locator('section#proyectos').scrollIntoViewIfNeeded()
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'home-sections-proyectos-sobre-mi-1440.png'),
      })

      await page.locator('footer#contacto').scrollIntoViewIfNeeded()
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'home-section-sobre-mi-footer-1440.png'),
      })

      await page.setViewportSize({ width: 768, height: 1024 })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'home-full-tablet-768.png'),
        fullPage: true,
      })

      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/')
    }

    // 4. Paridad de #proyectos con la banda `fruto` del árbol y navegación real al artículo.
    const expectedFrutos = treeDataset.nodes.filter((node) => node.section === 'fruto')
    const projectLinks = page.locator('section#proyectos a[data-home-project-link]')
    await expect(projectLinks).toHaveCount(expectedFrutos.length)

    const firstFruto = expectedFrutos[0]
    expect(firstFruto).toBeDefined()
    if (firstFruto) {
      const expectedHref = `/articulos/${firstFruto.slug}`
      const link = page.locator(`section#proyectos a[data-home-project-link="${firstFruto.id}"]`)
      const expectedTitle = (await link.locator('h3').textContent())?.trim() ?? ''
      expect(expectedTitle.length).toBeGreaterThan(10)
      await expect(link).toHaveAttribute('href', expectedHref)
      await link.scrollIntoViewIfNeeded()
      await link.click()
      await expect(page).toHaveURL(expectedHref)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(expectedTitle)
      await page.getByRole('link', { name: 'Volver a la home' }).click()
      await expect(page).toHaveURL('/')
    }

    // 5. Canales de #contacto en footer coinciden con `resolveContact(contactSource)` sin duplicación en main.
    const expectedContact = resolveContact(contactSource)
    await expect(page.locator('main #contacto')).toHaveCount(0)
    const contactLinks = page.locator('footer#contacto a[data-contact]')
    await expect(contactLinks).toHaveCount(expectedContact.length)
    for (const entry of expectedContact) {
      const link = page.locator(`footer#contacto a[data-contact="${entry.key}"]`)
      await expect(link).toHaveAttribute('href', entry.href)
      const box = await link.boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    }

    // Verificar teclado real (Tab -> `:focus-visible`) desde el último proyecto al primer canal del footer.
    const lastProjectLink = projectLinks.last()
    const firstContactLink = page.locator(
      `footer#contacto a[data-contact="${expectedContact[0]?.key ?? 'github'}"]`,
    )
    await lastProjectLink.scrollIntoViewIfNeeded()
    await lastProjectLink.focus()
    await page.keyboard.press('Tab')
    await expect(firstContactLink).toBeFocused()
    const contactFocus = await firstContactLink.evaluate((el) => {
      const styles = getComputedStyle(el)
      return {
        focusVisible: el.matches(':focus-visible'),
        outlineWidth: styles.outlineWidth,
        outlineStyle: styles.outlineStyle,
        outlineColor: styles.outlineColor,
        outlineOffset: styles.outlineOffset,
      }
    })
    expect(contactFocus.focusVisible).toBe(true)
    expect(contactFocus.outlineStyle).toBe('solid')
    expect(contactFocus.outlineWidth).toBe('2px')
    expect(contactFocus.outlineOffset).toBe('3px')
    expect(contactFocus.outlineColor).toBe('rgb(62, 155, 255)')

    // 6. Tablet 768px sin desborde horizontal.
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')
    const tabletWidths = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(tabletWidths.scrollWidth).toBe(tabletWidths.clientWidth)

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('en mobile 390px y 320px conserva lectura clara, targets táctiles cómodos, reflow al 200% y cero overflow', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'desktop-1440',
      'la verificación mobile cubre los proyectos mobile-390 y narrow-320',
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
    await page.evaluate(() => document.fonts.ready)

    for (const id of HOME_SECTION_IDS) {
      await expect(page.locator(`#${id}`)).toBeVisible()
    }

    const metrics = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth
      const projectLinks = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('section#proyectos a[data-home-project-link]'),
      )
      const contactLinks = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('footer#contacto a[data-contact]'),
      )
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: viewportWidth,
        minProjectHeight: Math.min(...projectLinks.map((el) => el.getBoundingClientRect().height)),
        minContactHeight: Math.min(...contactLinks.map((el) => el.getBoundingClientRect().height)),
        anyOverflowRight: [...projectLinks, ...contactLinks].some(
          (el) => el.getBoundingClientRect().right > viewportWidth + 1,
        ),
      }
    })

    expect(metrics.scrollWidth).toBe(metrics.clientWidth)
    expect(metrics.minProjectHeight).toBeGreaterThanOrEqual(44)
    expect(metrics.minContactHeight).toBeGreaterThanOrEqual(44)
    expect(metrics.anyOverflowRight).toBe(false)

    if (shouldCapture) {
      mkdirSync(ARTIFACTS_DIR, { recursive: true })
      const fileName =
        testInfo.project.name === 'mobile-390'
          ? 'home-full-mobile-390.png'
          : 'home-full-narrow-320.png'
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, fileName),
        fullPage: true,
      })
    }

    // Reflow al 200% de tamaño de fuente sin desborde horizontal.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const zoomWidths = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(zoomWidths.scrollWidth).toBe(zoomWidths.clientWidth)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })

    expect(consoleMessages).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test.describe('sin JavaScript (HTML prerenderizado)', () => {
    test.use({ javaScriptEnabled: false })

    test('expone los cuatro destinos y enlaces reales sin ejecutar JS ni textos de prototipo', async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== 'desktop-1440',
        'se valida una vez contra dist/index.html estático',
      )

      await page.goto('/')

      await expect(page.locator('[data-prototype-notice]')).toHaveCount(0)
      await expect(page.getByRole('main')).not.toContainText(/prototipo|proyecto demo|mvp/i)
      for (const id of HOME_SECTION_IDS) {
        await expect(page.locator(`#${id}`)).toBeVisible()
        if (id === 'contacto') {
          await expect(page.locator('footer#contacto nav[aria-label="Contacto"]')).toBeVisible()
        } else {
          await expect(page.locator(`#${id} h2`)).toBeVisible()
        }
      }

      const firstProject = treeDataset.nodes.find((node) => node.section === 'fruto')
      expect(firstProject).toBeDefined()
      if (firstProject) {
        const expectedHref = `/articulos/${firstProject.slug}`
        const link = page.locator(
          `section#proyectos a[data-home-project-link="${firstProject.id}"]`,
        )
        const expectedTitle = (await link.locator('h3').textContent())?.trim() ?? ''
        await expect(link).toHaveAttribute('href', expectedHref)
        await link.click()
        await expect(page).toHaveURL(expectedHref)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(expectedTitle)
      }
    })
  })
})
