import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  bucketFor,
  clampToViewport,
  columnProfile,
  faceOnPage,
  percentile,
  settled,
  spectralPeak,
  stablePixels,
  type Rect,
} from './hero-pixels'
import { heroCoveredFraction, heroVariantBySrc } from '../../src/lib/hero'
import { contrastRatio } from '../../src/lib/contrast'

/**
 * Patrón LED dot-matrix del hero (F008 + F044, D023) contra `dist/`.
 *
 * Con el master LED dot-matrix 2688×1512, el patrón de puntos forma parte
 * nativa de la fotografía (sin doble trama oscura en `multiply` que genere
 * moiré). Acá se verifica sobre píxeles reales:
 *
 * 1. La ventana/cielo exhibe la retícula periódica LED proyectada desde el master
 *    (pitch nativo ~13.38 px), con pico espectral claro y sin capas extra en reposo.
 * 2. Cero `<canvas>` en el DOM y cero WebGL en el bundle.
 * 3. Contraste AA ≥ 4.5:1 del nombre y rol en todos los viewports.
 * 4. Composición idéntica y sin animaciones en reposo ni bajo `prefers-reduced-motion`.
 * 5. Un solo request de imagen del hero, cero requests `data:` y CLS < 0.001.
 */

const root = path.resolve(import.meta.dirname, '../..')

/** Pitch nativo medido de los diodos LED en el master 2688×1512. */
const MASTER_LED_PITCH_PX = 13.375

function clipFrom(rect: Rect): Rect {
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  }
}

/** Franja del cielo/ventana LED y pitch proyectado en píxeles CSS del viewport. */
async function ledWindowRegion(page: Page): Promise<{ clip: Rect; expectedPitch: number }> {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  const image = await page.locator('.hero-media').boundingBox()
  if (!image) throw new Error('no está la caja del <img>')

  const src = await page
    .locator('.hero-media')
    .evaluate((element: HTMLImageElement) => element.currentSrc)
  const variant = heroVariantBySrc(src)
  if (!variant) throw new Error(`variante desconocida: ${src}`)

  const scale = Math.max(image.width / variant.width, image.height / variant.height)
  const masterToCss = (variant.width / variant.crop.width) * scale
  const expectedPitch = MASTER_LED_PITCH_PX * masterToCss

  const bucket = bucketFor(viewport.width, viewport.height)
  // En wide el panel derecho de la ventana cubre x 42%..68% de la imagen; en tall/phone x 10%..58%.
  const xStart = image.x + (bucket.id === 'wide' ? image.width * 0.44 : image.width * 0.1)
  const width = bucket.id === 'wide' ? image.width * 0.24 : image.width * 0.44

  const region = clampToViewport(
    {
      x: xStart,
      y: image.y + image.height * 0.2,
      width,
      height: 44,
    },
    viewport.width,
    viewport.height,
  )
  return { clip: clipFrom(region), expectedPitch }
}

test('en reposo no se superponen capas interactivas y la ventana exhibe la retícula LED nativa', async ({
  page,
}) => {
  await page.goto('/')
  await settled(page)

  // Ninguna capa reactiva debe estar visible ni animándose en reposo.
  const visibleCursorLayers = await page.evaluate(
    () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[data-hero-cursor-field], [data-hero-cursor-chroma]',
        ),
      ].filter((element) => getComputedStyle(element).display !== 'none').length,
  )
  expect(visibleCursorLayers).toBe(0)

  const { clip, expectedPitch } = await ledWindowRegion(page)
  expect(clip.width * clip.height, 'la franja LED quedó fuera de pantalla').toBeGreaterThan(2_000)

  const profile = columnProfile(await stablePixels(page, clip), clip.width, clip.height)
  const peak = spectralPeak(profile, Math.max(2, expectedPitch - 2.5), expectedPitch + 2.5)
  expect(
    Math.abs(peak.period - expectedPitch),
    `pico LED en ${peak.period}px, esperado ~${expectedPitch.toFixed(2)}px`,
  ).toBeLessThanOrEqual(1.25)
  expect(
    peak.amplitude,
    `el patrón LED no presenta un pico periódico claro: ${JSON.stringify(peak)}`,
  ).toBeGreaterThan(Math.max(1.5, peak.baseline * 2.5))
})

test('nombre y rol mantienen contraste AA ≥ 4.5:1 sobre el hero LED a color', async ({ page }) => {
  await page.goto('/')
  await settled(page)

  const heading = await page.locator('h1').boundingBox()
  const role = await page.getByText('Estudiante de Ingeniería en Sistemas').boundingBox()
  if (!heading || !role) throw new Error('sin cajas de texto')

  const tokens = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement)
    return {
      ink: styles.getPropertyValue('--color-ink').trim(),
      muted: styles.getPropertyValue('--color-ink-muted').trim(),
    }
  })
  await page.addStyleTag({ content: '[data-hero-copy] { visibility: hidden !important }' })

  async function p5(box: Rect, foreground: string): Promise<number> {
    const data = await stablePixels(page, clipFrom(box))
    const ratios: number[] = []
    for (let i = 0; i < data.length; i += 3) {
      const rgb = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]
      const hex = `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
      ratios.push(contrastRatio(foreground, hex))
    }
    return percentile(ratios, 0.05)
  }

  const nameContrast = await p5(heading, tokens.ink)
  const roleContrast = await p5(role, tokens.muted)
  expect(nameContrast, `nombre ${nameContrast.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  expect(roleContrast, `rol ${roleContrast.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
})

test('nada usa Canvas ni WebGL (D007)', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  expect(await page.locator('canvas').count()).toBe(0)

  const assets = readdirSync(path.join(root, 'dist/assets')).filter((file) => file.endsWith('.js'))
  expect(assets.length).toBeGreaterThan(0)
  const bundle = assets
    .map((file) => readFileSync(path.join(root, 'dist/assets', file), 'utf8'))
    .join('')
  expect(bundle).not.toMatch(/getContext\(\s*["']webgl/i)
  expect(bundle).not.toMatch(/webglcontext/i)
  expect(bundle).not.toMatch(/createElement\(\s*["']canvas["']\s*\)/i)
})

test('reduced motion mantiene la misma composición estática sin animaciones', async ({ page }) => {
  await page.goto('/')
  await settled(page)

  const snapshot = async () =>
    page.evaluate(() => {
      const hero = document.querySelector<HTMLElement>('[data-hero]')
      const img = document.querySelector<HTMLImageElement>('.hero-media')
      return {
        heroHeight: hero?.getBoundingClientRect().height ?? 0,
        src: img?.currentSrc ?? '',
        animations: hero?.getAnimations({ subtree: true }).length ?? 0,
      }
    })

  const before = await snapshot()
  expect(before.animations).toBe(0)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await settled(page)
  const after = await snapshot()
  expect(after).toEqual(before)
})

test('el hero LED no agrega requests extra ni mueve el layout', async ({ page }) => {
  const heroRequests: string[] = []
  const dataRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/images/hero/')) heroRequests.push(request.url())
    if (request.url().startsWith('data:')) dataRequests.push(request.url())
  })

  await page.addInitScript(() => {
    const store = { cls: 0 }
    Object.defineProperty(window, '__halftoneMetrics', { value: store, configurable: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<
        PerformanceEntry & { value: number; hadRecentInput: boolean }
      >) {
        if (!entry.hadRecentInput) store.cls += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })

  await page.goto('/')
  await settled(page)

  expect(heroRequests, `pide más de una foto: ${heroRequests.join(' ')}`).toHaveLength(1)
  expect(dataRequests, 'la máscara se resolvió como recurso de red').toEqual([])

  const cls = await page.evaluate(
    () => (window as unknown as { __halftoneMetrics: { cls: number } }).__halftoneMetrics.cls,
  )
  expect(cls).toBeLessThan(0.001)
})

test('a 320 px el texto sigue sin tocar el rostro y sin desborde horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await settled(page)

  const { face } = await faceOnPage(page)
  const copy = await page.locator('[data-hero-copy]').boundingBox()
  if (!copy) throw new Error('no está el bloque de texto')
  expect(heroCoveredFraction(face, copy)).toBe(0)

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)

  const sharpOk = await sharp(await page.screenshot()).metadata()
  expect(sharpOk.format).toBe('png')
})
