import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { contrastRatio } from '../../src/lib/contrast'
import { resolveContact } from '../../src/lib/contact'
import { contactSource } from '../../src/data/contact'

/**
 * Footer en el build real (F006).
 *
 * Verifica lo que el DOM de un navegador manda: el pie aparece en todas las rutas,
 * muestra solo el contacto confirmado sin links vacíos, no se pega al scroll, deja
 * contraste AA en su texto y aguanta 320px sin desbordar.
 */

const tokensSource = readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/styles/tokens.css'),
  'utf8',
)

function tokenHex(name: string): string {
  const hex = new RegExp(`--${name}:\\s*(#[0-9a-f]{3,8})`, 'i').exec(tokensSource)?.[1]
  if (!hex) throw new Error(`No se encontró --${name} en tokens.css`)
  return hex
}

function rgbOf(hex: string): string {
  const digits = hex.replace('#', '')
  const channels = [0, 2, 4].map((index) => Number.parseInt(digits.slice(index, index + 2), 16))
  return `rgb(${channels.join(', ')})`
}

const canvas = tokenHex('color-canvas')
const surface = tokenHex('color-surface')
const ink = tokenHex('color-ink')
const faint = tokenHex('color-ink-faint')
const brand = tokenHex('color-brand')

for (const route of ['/', '/articulos/una-prueba', '/ruta-que-no-es']) {
  test(`el footer está al pie de ${route} con solo el contacto confirmado`, async ({ page }) => {
    await page.goto(route)

    const footer = page.getByRole('contentinfo')
    await expect(footer).toBeVisible()
    await expect(footer).toContainText('Emilio Andrés Galimberti')

    const links = await footer.locator('a[href]').evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        text: anchor.textContent?.trim() ?? '',
        href: anchor.getAttribute('href') ?? '',
      })),
    )

    // El pie refleja exactamente lo que la config aprueba: ni un enlace de más
    // (no inventar) ni uno de menos (no descartar en silencio).
    expect(links).toEqual(
      resolveContact(contactSource).map((entry) => ({ text: entry.label, href: entry.href })),
    )
    expect(links.map((link) => link.text)).toEqual(['GitHub', 'LinkedIn', 'CV'])
    expect(links.every((link) => link.href.trim() !== '')).toBe(true)
    await expect(footer.getByText(/mailto:|hola@/i)).toHaveCount(0)
  })
}

test('el footer no acompaña el scroll y va después del contenido', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 320 })
  await page.goto('/')

  const footer = page.getByRole('contentinfo')
  const position = await footer.evaluate((element) => getComputedStyle(element).position)
  expect(position).toBe('static')

  const before = await footer.boundingBox()
  await page.evaluate(() => window.scrollTo(0, 400))
  const after = await footer.boundingBox()
  expect(after?.y).toBeLessThan(before?.y ?? 0)

  // Orden del documento: header → main → footer dentro del shell que monta el router.
  const order = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#root > div > *'))
      .map((element) => element.tagName.toLowerCase())
      .slice(0, 3),
  )
  expect(order).toEqual(['header', 'main', 'footer'])

  // Los enlaces del shell no animan el anillo: `transition-colors` de Tailwind v4
  // incluye outline-color y la confirmación de foco llegaría 120 ms tarde.
  const shellLinkClasses = await page.evaluate(() =>
    Array.from(document.querySelectorAll('header a, footer a')).map((anchor) => anchor.className),
  )
  expect(shellLinkClasses.length).toBeGreaterThan(0)
  for (const className of shellLinkClasses) {
    expect(className).not.toContain('transition-colors')
  }
})

test('el texto del footer mantiene contraste AA y el enlace su anillo', async ({ page }) => {
  await page.goto('/')

  const footer = page.getByRole('contentinfo')
  await expect(footer).toHaveAttribute('id', 'contacto')
  const styles = await footer.getByRole('link', { name: 'GitHub' }).evaluate((element) => {
    const computed = getComputedStyle(element)
    return {
      color: computed.color,
      backgroundColor: computed.backgroundColor,
      outline: `${computed.outlineWidth} ${computed.outlineStyle}`,
    }
  })
  expect(styles.color).toBe(rgbOf(ink))
  expect(styles.backgroundColor).toBe(rgbOf(surface))
  // 15.99:1 sobre superficie y 6.36:1 en el copyright sobre carbón, por encima del mínimo AA.
  expect(contrastRatio(ink, surface)).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio(faint, canvas)).toBeGreaterThanOrEqual(4.5)

  // Recorre los tab stops reales de la página (incluidos árbol y secciones de la home)
  // hasta llegar al enlace del footer, verificando que no hay trampas de foco.
  let focused = { inFooter: false, text: '', focusVisible: false, outline: '', offset: '' }
  for (let step = 0; step < 50; step += 1) {
    await page.keyboard.press('Tab')
    focused = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null
      if (!element) {
        return { inFooter: false, text: '', focusVisible: false, outline: '', offset: '' }
      }
      const computed = getComputedStyle(element)
      return {
        inFooter: Boolean(element.closest('footer')),
        text: element.textContent?.trim() ?? '',
        focusVisible: element.matches(':focus-visible'),
        outline: `${computed.outlineWidth} ${computed.outlineStyle} ${computed.outlineColor}`,
        offset: computed.outlineOffset,
      }
    })
    if (focused.inFooter && focused.text === 'GitHub') break
  }
  expect(focused.inFooter).toBe(true)
  expect(focused.text).toBe('GitHub')
  expect(focused.focusVisible).toBe(true)
  expect(focused.outline).toBe(`2px solid ${rgbOf(brand)}`)
  expect(focused.offset).toBe('3px')
})

test('el área táctil del enlace de contacto es cómoda', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  const box = await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'GitHub' })
    .boundingBox()
  expect(box).not.toBeNull()
  expect(box?.height).toBeGreaterThanOrEqual(44)
})

test('a 320px el footer no desborda y sus enlaces siguen legibles', async ({ page }) => {
  await page.goto('/')

  const widths = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(widths.scrollWidth).toBe(widths.clientWidth)

  const footer = page.getByRole('contentinfo')
  await expect(footer.getByText('Emilio Andrés Galimberti')).toBeVisible()
  await expect(footer.getByRole('link', { name: 'GitHub' })).toBeVisible()

  // El pie no tapa ni pisa el contenido: queda después del main.
  const boxes = await page.evaluate(() => ({
    main: document.querySelector('main')?.getBoundingClientRect().bottom ?? 0,
    footer: document.querySelector('footer')?.getBoundingClientRect().top ?? 0,
  }))
  expect(boxes.footer).toBeGreaterThanOrEqual(boxes.main)
})
