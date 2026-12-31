import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  bucketFor,
  clampToViewport,
  detrendLinear,
  faceOnPage,
  percentile,
  settled,
  stablePixels,
  type PeriodReading,
  type Rect,
} from './hero-pixels'
import { heroCoveredFraction, heroVariantBySrc } from '../../src/lib/hero'
import { contrastRatio } from '../../src/lib/contrast'

/**
 * Patrón LED dot-matrix del hero (F008 + F044, D023) contra `dist/`.
 *
 * Con el master LED dot-matrix B&N 2688×1512, el tramado de puntos forma parte
 * nativa de la ilustración (sin doble trama oscura en `multiply` que genere
 * moiré). Acá se verifica sobre píxeles reales:
 *
 * 1. La escena exhibe el tramado periódico nativo proyectado desde el master
 *    (retícula ortogonal exacta de 7.0 px, 384×216 puntos), con pico espectral
 *    claro y sin capas extra en reposo.
 * 2. Cero `<canvas>` en el DOM y cero WebGL en el bundle.
 * 3. Contraste AA ≥ 4.5:1 del nombre y rol en todos los viewports.
 * 4. Composición idéntica y sin animaciones en reposo ni bajo `prefers-reduced-motion`.
 * 5. Un solo request de imagen del hero, cero requests `data:` y CLS < 0.001.
 */

const root = path.resolve(import.meta.dirname, '../..')

/** Período nativo medido de la retícula LED dot-matrix (384×216) en el master 2688×1512. */
const MASTER_LED_PITCH_PX = 7.0

function clipFrom(rect: Rect): Rect {
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  }
}

/**
 * Espectro horizontal promediando las amplitudes DFT fila a fila: en un mosaico
 * de tablero de ajedrez, promediar luminancia verticalmente antes de la DFT
 * cancela las fases alternadas, mientras promediar el módulo por fila conserva
 * intacto el pico del período fundamental del mosaico.
 */
function rowSpectrumPeak(
  data: Uint8Array,
  width: number,
  height: number,
  minPeriod: number,
  maxPeriod: number,
): PeriodReading {
  const periods: number[] = []
  for (
    let period = Math.max(2, Math.floor(minPeriod * 4) / 4);
    period <= maxPeriod;
    period += 0.25
  ) {
    periods.push(period)
  }
  const totals = new Array<number>(periods.length).fill(0)

  for (let y = 0; y < height; y += 1) {
    const row = new Array<number>(width)
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 3
      row[x] =
        0.2126 * (data[offset] ?? 0) +
        0.7152 * (data[offset + 1] ?? 0) +
        0.0722 * (data[offset + 2] ?? 0)
    }
    const centered = detrendLinear(row)
    for (let p = 0; p < periods.length; p += 1) {
      const period = periods[p]!
      const step = (2 * Math.PI) / period
      let real = 0
      let imaginary = 0
      for (let x = 0; x < width; x += 1) {
        const value = centered[x] ?? 0
        real += value * Math.cos(step * x)
        imaginary += value * Math.sin(step * x)
      }
      totals[p] = (totals[p] ?? 0) + (2 * Math.hypot(real, imaginary)) / width / height
    }
  }

  let bestIndex = 0
  for (let i = 1; i < totals.length; i += 1) {
    if ((totals[i] ?? 0) > (totals[bestIndex] ?? 0)) bestIndex = i
  }
  const sorted = [...totals].sort((a, b) => a - b)
  const baseline = sorted[Math.floor(sorted.length / 2)] ?? 0
  return {
    period: Math.round((periods[bestIndex] ?? 0) * 4) / 4,
    amplitude: totals[bestIndex] ?? 0,
    baseline,
  }
}

/** Franja del cielo/pared con trama LED y pitch proyectado en píxeles CSS del viewport. */
async function ledMatrixRegion(page: Page): Promise<{ clip: Rect; expectedPitch: number }> {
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
  // En wide la pared derecha tiene retícula LED continua y uniforme (x 84%..96%);
  // en tall/phone las nubes de la ventana superior (x 8%..56%).
  const xStart = bucket.id === 'wide' ? viewport.width * 0.84 : viewport.width * 0.08
  const width = bucket.id === 'wide' ? viewport.width * 0.12 : viewport.width * 0.48
  const yStart =
    bucket.id === 'wide' ? image.y + image.height * 0.25 : image.y + image.height * 0.16

  const region = clampToViewport(
    {
      x: xStart,
      y: yStart,
      width,
      height: 44,
    },
    viewport.width,
    viewport.height,
  )
  return { clip: clipFrom(region), expectedPitch }
}

test('en reposo no se superponen capas interactivas y la escena exhibe la retícula LED dot-matrix nativa', async ({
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

  const { clip, expectedPitch } = await ledMatrixRegion(page)
  expect(clip.width * clip.height, 'la franja LED quedó fuera de pantalla').toBeGreaterThan(2_000)

  const data = await stablePixels(page, clip)
  const peak = rowSpectrumPeak(
    data,
    clip.width,
    clip.height,
    Math.max(2, expectedPitch - 1.5),
    Math.min(expectedPitch + 2, expectedPitch * 1.6),
  )
  expect(
    Math.abs(peak.period - expectedPitch),
    `pico de la retícula LED en ${peak.period}px, esperado ~${expectedPitch.toFixed(2)}px`,
  ).toBeLessThanOrEqual(1.0)
  expect(
    peak.amplitude,
    `la retícula LED dot-matrix no presenta un pico periódico claro: ${JSON.stringify(peak)}`,
  ).toBeGreaterThan(Math.max(3, peak.baseline * 2.5))
})

test('nombre y rol mantienen contraste AA ≥ 4.5:1 sobre el hero LED dot-matrix B&N', async ({
  page,
}) => {
  await page.goto('/')
  await settled(page)

  const heading = await page.locator('h1').boundingBox()
  const role = await page
    .locator('[data-hero-copy]')
    .getByText('Estudiante de Ingeniería en Sistemas')
    .boundingBox()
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

test('el hero LED dot-matrix no agrega requests extra ni mueve el layout', async ({ page }) => {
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
