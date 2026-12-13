import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import sharp from 'sharp'
import {
  heroBuckets,
  heroBucketForViewport,
  heroObjectPosition,
  heroSubjectBox,
  heroVariantBySrc,
  type HeroBucket,
} from '../../src/lib/hero'

/**
 * Helpers de medición compartidos por `hero.spec.ts` (F007) y `halftone.spec.ts`
 * (F008). Todo lo que sale de acá lee píxeles reales del build servido: la
 * alternativa era confiar en que el CSS hace lo que dice.
 */

export type Rect = { x: number; y: number; width: number; height: number }
export type LcpEntry = { url?: string; size?: number; startTime?: number }
export type HeroMetrics = { lcp: LcpEntry[]; cls: number }

/**
 * Espera a que la fotografía esté decodificada. Sin esto, la primera captura puede
 * tomar el fondo vacío y el diff mide la carga de la imagen, no el tratamiento:
 * así aparecieron 72/255 que no existían.
 */
export async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>('.hero-media')
    return Boolean(image?.complete && image.naturalWidth > 0)
  })
  await page.evaluate(() => document.fonts.ready)
}

/** píxeles RGB de una región del viewport. */
export async function pixels(page: Page, clip: Rect): Promise<Uint8Array> {
  const shot = await page.screenshot({ clip })
  const { data } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return data
}

/**
 * Captura repetida hasta que dos fotogramas seguidos son idénticos. `img.complete`
 * informa decodificación, no presentación; sin esto la comparación se hace contra
 * un frame a medio pintar (determinístico bajo la carga de la suite, invisible
 * cuando el spec corre solo — la peor forma de intermitencia).
 */
export async function stablePixels(page: Page, clip: Rect): Promise<Uint8Array> {
  let previous = await pixels(page, clip)
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const current = await pixels(page, clip)
    if (meanDifference(previous, current) === 0) return current
    previous = current
  }
  throw new Error(`La región ${clip.x},${clip.y} no se estabiliza entre capturas`)
}

/** Media del valor absoluto de la diferencia por canal entre dos capturas. */
export function meanDifference(a: Uint8Array, b: Uint8Array): number {
  if (a.length !== b.length) throw new Error('Regiones distintas: no comparable')
  let total = 0
  for (let i = 0; i < a.length; i += 1) total += Math.abs((a[i] ?? 0) - (b[i] ?? 0))
  return total / a.length
}

/** Percentil bajo de una lista (0 = el peor valor). */
export function percentile(values: number[], fraction: number): number {
  const sorted = [...values].sort((first, second) => first - second)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))] ?? 0
}

/**
 * `object-position` calculado → la forma que modela la librería. Chromium
 * serializa `center bottom` como `50% 100%`, así que se interpreta el token
 * vertical en vez de buscar la palabra.
 */
export function verticalAnchor(computed: string): 'center' | 'bottom' {
  const parts = computed.trim().split(/\s+/)
  const vertical = parts[parts.length - 1] ?? '50%'
  return vertical === '100%' || vertical === 'bottom' ? 'bottom' : 'center'
}

/** Rect de la caja del rostro en coordenadas de página, según lo que pintó el navegador. */
export async function faceOnPage(page: Page): Promise<{ face: Rect; variant: string }> {
  const image = page.locator('.hero-media')
  const box = await image.boundingBox()
  if (!box) throw new Error('No está el <img> del hero')
  const measured = await image.evaluate((element: HTMLImageElement) => ({
    src: element.currentSrc,
    position: getComputedStyle(element).objectPosition,
  }))
  const variant = heroVariantBySrc(measured.src)
  if (!variant) throw new Error(`La variante servida no está en el manifiesto: ${measured.src}`)

  const owner = heroBuckets.find((bucket) => bucket.variants.includes(variant.variant))
  if (!owner) throw new Error(`${variant.variant} no pertenece a ningún bucket`)

  // El ancla que usa el navegador tiene que ser la declarada en la librería: la
  // proyección de la caja cambia entre `center` y `bottom`.
  const declared = verticalAnchor(measured.position)
  expect(declared, `object-position calculado: ${measured.position}`).toBe(
    heroObjectPosition[owner.id],
  )

  const local = heroSubjectBox(
    variant,
    'rostro',
    { width: box.width, height: box.height },
    declared,
  )
  return {
    face: { ...local, x: local.x + box.x, y: local.y + box.y },
    variant: `${variant.variant}.${variant.format}`,
  }
}

/** Intersección con el viewport: capturar fuera de pantalla no tiene sentido. */
export function clampToViewport(rect: Rect, width: number, height: number): Rect {
  const x = Math.max(0, rect.x)
  const y = Math.max(0, rect.y)
  const right = Math.min(width, rect.x + rect.width)
  const bottom = Math.min(height, rect.y + rect.height)
  return { x, y, width: right - x, height: bottom - y }
}

export function bucketFor(width: number, height: number): HeroBucket {
  return heroBucketForViewport(width, height)
}

/** Luminancia media por columna, promediada sobre todas las filas de la región. */
export function columnProfile(data: Uint8Array, width: number, height: number): number[] {
  const profile = new Array<number>(width).fill(0)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 3
      const red = data[offset] ?? 0
      const green = data[offset + 1] ?? 0
      const blue = data[offset + 2] ?? 0
      profile[x] = (profile[x] ?? 0) + 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
  }
  return profile.map((value) => value / Math.max(1, height))
}

/** Quita la componente DC y la rampa: el cielo aclara de izquierda a derecha. */
export function detrendLinear(profile: number[]): number[] {
  const n = profile.length
  if (n < 3) return profile.map(() => 0)
  let sumX = 0
  let sumY = 0
  let sumXY = 0
  let sumXX = 0
  for (let i = 0; i < n; i += 1) {
    sumX += i
    sumY += profile[i] ?? 0
    sumXY += i * (profile[i] ?? 0)
    sumXX += i * i
  }
  const denominator = n * sumXX - sumX * sumX
  const slope = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator
  const intercept = (sumY - slope * sumX) / n
  return profile.map((value, index) => value - (intercept + slope * index))
}

export type PeriodReading = {
  /** Período (px) con la mayor amplitud del espectro. */
  period: number
  amplitude: number
  /** Mediana de amplitudes en la banda: la referencia de "no hay patrón". */
  baseline: number
}

/**
 * Período dominante de un perfil por DFT barrida en una banda de períodos.
 *
 * Es la prueba de «se percibe como halftone y no como ruido ni moiré», y se usan dos
 * bandas separadas: la fundamental (la retícula diseñada) y la de batidos largos,
 * donde cae un moiré entre la trama y el detalle de la foto. Medir solo la
 * fundamental no alcanzaría: el ruido tampoco tiene pico propio.
 *
 * Detalle del lattice: dos subretículas cuadradas desplazadas media celda forman el
 * diamante. Al promediar filas, las dos fases se cancelan en el período `pitch` y
 * sobra el armónico `pitch/2`. Ese es el período esperado acá — y una cuadrícula
 * ortogonal daría `pitch`, así que la aserción también prueba el ángulo de pantalla.
 */
export function spectralPeak(
  profile: number[],
  minPeriod: number,
  maxPeriod: number,
): PeriodReading {
  const centered = detrendLinear(profile)
  const samples = centered.length
  if (samples < 4) return { period: 0, amplitude: 0, baseline: 0 }

  const amplitudes: Array<[number, number]> = []
  // Se barre desde el entero más cercano y de a 0.25 px: con un mínimo fraccionario
  // (pitch / 3) una grilla desfasada nunca pisa el período real y el pico se mide mal.
  for (let period = Math.ceil(minPeriod); period <= maxPeriod; period += 0.25) {
    let real = 0
    let imaginary = 0
    const step = (2 * Math.PI) / period
    for (let n = 0; n < samples; n += 1) {
      const value = centered[n] ?? 0
      real += value * Math.cos(step * n)
      imaginary += value * Math.sin(step * n)
    }
    amplitudes.push([period, Math.hypot(real, imaginary) / samples])
  }

  const sorted = [...amplitudes].sort((first, second) => second[1] - first[1])
  const top = sorted[0] ?? [0, 0]
  const magnitudes = amplitudes
    .map(([, amplitude]) => amplitude)
    .sort((first, second) => first - second)
  const baseline = magnitudes[Math.floor(magnitudes.length / 2)] ?? 0

  return { period: Math.round(top[0] * 2) / 2, amplitude: top[1], baseline }
}
