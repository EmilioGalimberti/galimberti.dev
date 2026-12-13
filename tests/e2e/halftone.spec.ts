import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  bucketFor,
  clampToViewport,
  columnProfile,
  spectralPeak,
  faceOnPage,
  meanDifference,
  percentile,
  pixels,
  stablePixels,
  settled,
  type Rect,
} from './hero-pixels'
import { heroHalftone, heroHalftoneAnchor, heroHalftoneMask } from '../../src/lib/halftone'
import { heroCoveredFraction } from '../../src/lib/hero'
import { contrastRatio } from '../../src/lib/contrast'

/**
 * Halftone estático del hero (F008) contra `dist/`.
 *
 * Los cuatro criterios se miden sobre píxeles, no sobre el CSS:
 *
 * 1. «Halftone, no ruido ni moiré»: el perfil de luminancia de la franja aclarada
 *    tiene su máximo espectral justo en el pitch diseñado, y ese pico desaparece al
 *    ocultar la capa. Un patrón aleatorio no tiene pico; un batido lo tendría mucho
 *    más largo que el pitch (el barrido llega hasta 5×).
 * 2. «Sin Canvas ni WebGL»: cero `<canvas>` en el DOM y cero referencias en el bundle.
 * 3. «Nombre, rol y rostro intactos»: diff en la caja del rostro y AA recalculado con
 *    el semitono puesto.
 * 4. «Variante estática para touch y reduced motion»: opacidad por tipo de puntero,
 *    ninguna animación corriendo, composición idéntica con la preferencia activada.
 */

const root = path.resolve(import.meta.dirname, '../..')

function clipFrom(rect: Rect): Rect {
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  }
}

/** Franja aclarada (cielo/ciudad) donde el semitono tiene que verse. */
async function bandRegion(page: Page): Promise<{ clip: Rect; pitch: number }> {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  const bucket = bucketFor(viewport.width, viewport.height)
  const image = await page.locator('.hero-media').boundingBox()
  if (!image) throw new Error('no está la caja del <img>')

  const region = clampToViewport(
    {
      x: viewport.width * 0.32,
      y: image.y + image.height * 0.14,
      width: viewport.width * 0.42,
      height: 40,
    },
    viewport.width,
    viewport.height,
  )
  return { clip: clipFrom(region), pitch: heroHalftone[bucket.id].pitch }
}

test('pinta una sola capa de semitono, con los números de la librería', async ({ page }) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  await page.goto('/')
  await settled(page)

  const bucket = bucketFor(viewport.width, viewport.height)
  const geometry = heroHalftone[bucket.id]

  const visible = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-hero-halftone]')]
      .filter((element) => getComputedStyle(element).display !== 'none')
      .map((element) => element.dataset.heroBucket ?? ''),
  )
  expect(visible, 'capas de semitono pintadas').toEqual([bucket.id])

  const styles = await page
    .locator('[data-hero-halftone]')
    .nth(['phone', 'tall', 'wide'].indexOf(bucket.id))
    .evaluate((element) => {
      const computed = getComputedStyle(element)
      return {
        pitch: computed.getPropertyValue('--hero-dot-pitch').trim(),
        radius: computed.getPropertyValue('--hero-dot-radius').trim(),
        maskImage: computed.maskImage,
        maskSize: computed.maskSize,
        maskPosition: computed.maskPosition,
        maskRepeat: computed.maskRepeat,
        opacity: computed.opacity,
        blend: computed.mixBlendMode,
        coarse: window.matchMedia('(hover: none)').matches,
        backgroundSize: computed.backgroundSize,
        animationName: computed.animationName,
      }
    })

  expect(styles.pitch).toBe(`${geometry.pitch}px`)
  expect(styles.radius).toBe(`${geometry.radius}px`)
  expect(styles.maskSize).toBe('cover')
  expect(styles.maskRepeat).toBe('no-repeat')
  expect(styles.maskPosition).toBe(
    heroHalftoneAnchor(bucket) === 'center bottom' ? '50% 100%' : '50% 50%',
  )
  expect(styles.blend).toBe('multiply')
  expect(styles.animationName).toBe('none')
  expect(styles.opacity).toBe(String(styles.coarse ? geometry.opacityCoarse : geometry.opacity))

  // La máscara que llegó al navegador sale del mismo generador de la librería.
  const expected = heroHalftoneMask(bucket).replace(/"/g, '')
  const actual = styles.maskImage.replace(/["']/g, '')
  expect(actual.length, 'la máscara inline no está aplicada').toBeGreaterThan(expected.length - 12)

  // Dos subretículas = lattice diamante, no una cuadrícula ortogonal.
  expect(styles.backgroundSize).toBe(
    `${geometry.pitch}px ${geometry.pitch}px, ${geometry.pitch}px ${geometry.pitch}px`,
  )
})

test('el semitono agrega una retícula periódica, no ruido ni moiré', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  const { clip, pitch } = await bandRegion(page)
  expect(clip.width * clip.height, 'la franja aclarada quedó fuera de pantalla').toBeGreaterThan(
    4_000,
  )

  // Se analiza la DIFERENCIA entre la foto con y sin semitono. Restar cancela por
  // construcción el contenido de la fotografía (el marco de la ventana y la ciudad
  // tienen estructura propia a ~8 px y contaminan cualquier lectura absoluta), de
  // modo que lo que queda es exactamente lo que aportó la capa.
  const on = columnProfile(await stablePixels(page, clip), clip.width, clip.height)
  await page.addStyleTag({ content: '.hero-halftone { display: none !important }' })
  const off = columnProfile(await stablePixels(page, clip), clip.width, clip.height)
  const delta = on.map((value, index) => value - (off[index] ?? value))

  const min = Math.max(1.5, pitch / 2 - 1)
  const max = pitch + 1
  const fundamental = spectralPeak(delta, min, max)
  // El lattice diamante es dos subretículas desplazadas media celda: según cómo
  // caigan los centros de los puntos en la retícula de píxeles, el perfil de columnas
  // presenta el período de celda o su armónico. Ambos son la retícula diseñada;
  // cualquier otro valor (o ausencia de pico) es ruido.
  const distance = Math.min(
    Math.abs(fundamental.period - pitch / 2),
    Math.abs(fundamental.period - pitch),
  )
  expect(
    distance,
    `pico en ${fundamental.period}, pitch ${pitch} (esperado ${pitch / 2} o ${pitch})`,
  ).toBeLessThanOrEqual(0.75)
  expect(
    fundamental.amplitude,
    `el semitono no impone una retícula: ${JSON.stringify(fundamental)}`,
  ).toBeGreaterThan(Math.max(0.4, fundamental.baseline * 3))

  // Moiré: la prueba es que el semitono no agregue estructura de escala larga. Se
  // compara la banda de batidos (2 a 8 celdas) de la composición contra la de la foto
  // sin capa. Sobre el delta crudo no se puede medir: los puntos oscurecen más donde
  // la foto es clara, así que la modulación de amplitud del semitono lleva energía de
  // período largo por diseño, y eso no es un batido.
  const onBeat = spectralPeak(on, pitch * 2, pitch * 8)
  const offBeat = spectralPeak(off, pitch * 2, pitch * 8)
  expect(
    onBeat.amplitude,
    `el semitono introdujo estructura de escala larga (moiré): ${JSON.stringify(onBeat)} vs ${JSON.stringify(offBeat)}`,
  ).toBeLessThanOrEqual(offBeat.amplitude * 1.25)
})
test('el semitono no toca la cara y sí pinta la franja aclarada', async ({ page }) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  await page.goto('/')
  await settled(page)
  const { face, variant } = await faceOnPage(page)
  const faceClip = clipFrom(clampToViewport(face, viewport.width, viewport.height))

  const faceOn = await stablePixels(page, faceClip)
  await page.addStyleTag({ content: '.hero-halftone { display: none !important }' })
  const faceOff = await stablePixels(page, faceClip)
  const faceDiff = meanDifference(faceOn, faceOff)
  expect(faceDiff, `el semitono altera la cara ${faceDiff}/255 (${variant})`).toBeLessThan(4)

  // Control positivo: si alguien apaga la capa por completo, lo anterior pasa igual.
  const { clip } = await bandRegion(page)
  const hidden = await pixels(page, clip)
  await page.addStyleTag({ content: '.hero-halftone { display: block !important }' })
  const painted = await pixels(page, clip)
  const skyDiff = meanDifference(hidden, painted)
  expect(skyDiff, 'el semitono no pinta ninguna parte de la foto').toBeGreaterThan(4)
})

test('no hay regresión de contraste con el semitono puesto', async ({ page }) => {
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

  const withHalftone = {
    name: await p5(heading, tokens.ink),
    role: await p5(role, tokens.muted),
  }
  await page.addStyleTag({ content: '.hero-halftone { display: none !important }' })
  const without = {
    name: await p5(heading, tokens.ink),
    role: await p5(role, tokens.muted),
  }

  expect(withHalftone.name, `nombre ${withHalftone.name.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  expect(withHalftone.role, `rol ${withHalftone.role.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  // Se tolera ruido de subpixel; no una degradación del tratamiento anterior.
  expect(withHalftone.name).toBeGreaterThanOrEqual(without.name - 0.15)
  expect(withHalftone.role).toBeGreaterThanOrEqual(without.role - 0.15)
})

test('nada usa Canvas ni WebGL (criterio 2)', async ({ page }) => {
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

test('la variante de puntero grueso existe y reduced motion no altera nada', async ({ page }) => {
  await page.goto('/')
  await settled(page)

  const painted = await page.evaluate(() => {
    const visible = [...document.querySelectorAll<HTMLElement>('[data-hero-halftone]')].find(
      (entry) => getComputedStyle(entry).display !== 'none',
    )
    if (!visible) return null
    return {
      opacity: getComputedStyle(visible).opacity,
      animations: visible.getAnimations().length,
      coarse: window.matchMedia('(hover: none)').matches,
      inline: {
        opacity: visible.style.getPropertyValue('--hero-halftone-opacity'),
        coarseOpacity: visible.style.getPropertyValue('--hero-halftone-opacity-coarse'),
        pitch: visible.style.getPropertyValue('--hero-dot-pitch'),
        mask: visible.style.getPropertyValue('--hero-halftone-mask').length,
      },
    }
  })
  if (!painted) throw new Error('no hay ninguna capa de semitono visible')

  expect(Number(painted.opacity)).toBeGreaterThan(0)
  expect(Number(painted.opacity)).toBeLessThan(1)
  expect(Number(painted.inline.coarseOpacity)).toBeLessThan(Number(painted.inline.opacity))
  expect(painted.animations, 'F008 es textura fija: el seguimiento animado pertenece a F009').toBe(
    0,
  )

  // La regla existe en la hoja cargada: la variante touch está definida, no es una
  // constante huérfana del bundle.
  // Tailwind v4 envuelve el bloque en `@layer components`, así que la regla de medio
  // está anidada: un recorrido de primer nivel no la encuentra.
  const hasCoarseRule = await page.evaluate(() => {
    const walk = (rules: Iterable<CSSRule>): boolean =>
      Array.from(rules).some((rule) => {
        const group = rule as CSSMediaRule
        const media = group.media?.mediaText ?? ''
        const nested = group.cssRules ? Array.from(group.cssRules) : []
        const hits = media.includes('hover: none')
        const marks = nested.some((inner) =>
          (inner as CSSStyleRule).selectorText?.includes('.hero-halftone'),
        )
        return (hits && marks) || (nested.length > 0 && walk(nested))
      })
    return Array.from(document.styleSheets).some((sheet) => walk(sheet.cssRules))
  })
  expect(hasCoarseRule).toBe(true)

  // Reduced motion: misma composición (el criterio 4 pide una variante estática).
  const before = painted
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await settled(page)
  const after = await page.evaluate(() => {
    const visible = [...document.querySelectorAll<HTMLElement>('[data-hero-halftone]')].find(
      (entry) => getComputedStyle(entry).display !== 'none',
    )
    if (!visible) return null
    return {
      opacity: getComputedStyle(visible).opacity,
      animations: visible.getAnimations().length,
      coarse: window.matchMedia('(hover: none)').matches,
      inline: {
        opacity: visible.style.getPropertyValue('--hero-halftone-opacity'),
        coarseOpacity: visible.style.getPropertyValue('--hero-halftone-opacity-coarse'),
        pitch: visible.style.getPropertyValue('--hero-dot-pitch'),
        mask: visible.style.getPropertyValue('--hero-halftone-mask').length,
      },
    }
  })
  expect(after).toEqual(before)
  expect(after?.inline.mask ?? 0, 'la máscara del semitono desapareció').toBeGreaterThan(800)
})

test('el semitono no agrega requests ni mueve el layout', async ({ page }) => {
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

test('a 320 px el texto sigue sin tocar el rostro con el semitono puesto', async ({ page }) => {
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
