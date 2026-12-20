import { expect, test } from '@playwright/test'
import {
  bucketFor,
  clampToViewport,
  faceOnPage,
  meanDifference,
  stablePixels,
  settled,
  type HeroMetrics,
  type LcpEntry,
  type Rect,
} from './hero-pixels'
import { heroCoveredFraction, heroSrcset } from '../../src/lib/hero'
import { contrastRatio } from '../../src/lib/contrast'

/**
 * Composición del hero (F007) en Chromium contra `dist/`.
 *
 * Los cuatro criterios de aceptación se verifican midiendo, no mirando:
 * cobertura del viewport, legibilidad del nombre/rol, que nada tape el rostro y
 * que el contenido no dependa de la animación. La caja del rostro no se estima a
 * ojo: se calcula desde las cajas medidas del original (F005) aplicando la
 * geometría real de `object-fit: cover` sobre el tamaño que dibujó el navegador.
 */

test('el hero ocupa el primer viewport con el escenario contenido en su proporción nativa', async ({
  page,
}) => {
  const viewport = page.viewportSize()
  expect(viewport, 'el proyecto no define viewport').not.toBeNull()
  if (!viewport) return
  await page.goto('/')

  const header = await page.getByRole('banner').boundingBox()
  const image = await page.locator('.hero-media').boundingBox()
  const hero = await page.locator('[data-hero]').boundingBox()
  expect(header, 'sin caja del header').not.toBeNull()
  expect(image, 'sin caja del <img>').not.toBeNull()
  expect(hero, 'sin caja del hero').not.toBeNull()
  if (!header || !image || !hero) return

  // El hero arranca donde termina la banda del header y cubre el primer viewport
  // sobre `--color-canvas`, mientras la imagen vive contenida en su proporción
  // nativa (16:9 completo en desktop) para mantener finos los puntos LED.
  expect(Math.round(hero.y)).toBe(Math.round(header.height))
  expect(Math.round(hero.height)).toBe(viewport.height - Math.round(header.height))
  expect(image.x).toBeGreaterThanOrEqual(0)
  expect(image.x + image.width).toBeLessThanOrEqual(viewport.width + 1)
  expect(image.y).toBeGreaterThanOrEqual(header.height - 1)
  expect(image.y + image.height).toBeLessThanOrEqual(viewport.height + 1)
  if (viewport.width >= 640 && viewport.width >= viewport.height) {
    expect(image.width / image.height).toBeCloseTo(16 / 9, 1)
  }

  // Y sigue habiendo página abajo: el pie no acompaña, se llega con scroll.
  const scrollable = await page.evaluate(
    () => document.documentElement.scrollHeight > window.innerHeight,
  )
  expect(scrollable).toBe(true)
})

test('nombre y rol existen como texto y se leen', async ({ page }) => {
  await page.goto('/')

  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText('Galimberti, Emilio Andrés')
  await expect(heading).toBeVisible()
  await expect(page.getByText('Estudiante de Ingeniería en Sistemas')).toBeVisible()

  // Es texto HTML, no lettering incrustado en la imagen (ACCESSIBILITY.md).
  const insideImage = await page.evaluate(() => {
    const img = document.querySelector('.hero-media')
    return {
      alt: img?.getAttribute('alt') ?? '',
      altHasRole: /Ingeniería en Sistemas/.test(img?.getAttribute('alt') ?? ''),
    }
  })
  expect(insideImage.altHasRole).toBe(false)
  expect(insideImage.alt.length).toBeGreaterThan(40)
})

test('el bloque de texto no pisa el rostro medido sobre el original', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  const { face, variant } = await faceOnPage(page)

  const copy = await page.locator('[data-hero-copy]').boundingBox()
  const heading = await page.locator('h1').boundingBox()
  const role = await page.getByText('Estudiante de Ingeniería en Sistemas').boundingBox()
  expect(copy && heading && role && face.width * face.height).toBeTruthy()

  // Criterio 3: ni el contenedor, ni el nombre, ni el rol tocan la cara. Se exige
  // intersección nula, no "poca": 0 px².
  for (const [label, box] of [
    ['contenedor', copy],
    ['nombre', heading],
    ['rol', role],
  ] as const) {
    const fraction = heroCoveredFraction(face, box!)
    expect(fraction, `${label} tapa ${(fraction * 100).toFixed(1)}% del rostro (${variant})`).toBe(
      0,
    )
  }

  // El indicador de scroll decorativo tampoco.
  const cueLocator = page.locator('[data-hero-scroll-cue]')
  const cue = (await cueLocator.isVisible()) ? await cueLocator.boundingBox() : null
  if (cue) expect(heroCoveredFraction(face, cue)).toBe(0)
})

test('el degradado no oscurece el rostro', async ({ page }) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  await page.goto('/')
  await settled(page)
  const { face, variant } = await faceOnPage(page)
  const region = clampToViewport(face, viewport.width, viewport.height)
  expect(
    region.width * region.height,
    `${variant}: el rostro quedó fuera de pantalla`,
  ).toBeGreaterThan(2_000)

  const clip = {
    x: Math.round(region.x),
    y: Math.round(region.y),
    width: Math.round(region.width),
    height: Math.round(region.height),
  }
  const treated = await stablePixels(page, clip)

  await page.addStyleTag({ content: '.hero-scrim { display: none !important }' })
  const withoutScrim = await stablePixels(page, clip)

  // El overlay sobre la cara tiene que ser negligible: menos de 6/255 de media.
  const diff = meanDifference(treated, withoutScrim)
  expect(
    diff,
    `el scrim cambia el rostro ${diff.toFixed(2)}/255 (${variant}, región ${clip.x},${clip.y} ${clip.width}x${clip.height})`,
  ).toBeLessThan(6)

  // El tratamiento cromático a color conserva la luminosidad natural del rostro
  // sin actuar como velo oscuro ni desaturar la escena a blanco y negro.
  await page.addStyleTag({ content: '.hero-media { filter: none !important }' })
  const untreated = await stablePixels(page, clip)
  let luminanceDiff = 0
  let chroma = 0
  const pixelCount = Math.max(1, withoutScrim.length / 3)
  for (let i = 0; i < withoutScrim.length; i += 3) {
    const rA = withoutScrim[i] ?? 0
    const gA = withoutScrim[i + 1] ?? 0
    const bA = withoutScrim[i + 2] ?? 0
    const rB = untreated[i] ?? 0
    const gB = untreated[i + 1] ?? 0
    const bB = untreated[i + 2] ?? 0
    const lumA = 0.2126 * rA + 0.7152 * gA + 0.0722 * bA
    const lumB = 0.2126 * rB + 0.7152 * gB + 0.0722 * bB
    luminanceDiff += Math.abs(lumA - lumB)
    chroma += Math.max(rA, gA, bA) - Math.min(rA, gA, bA)
  }
  const meanLumDiff = luminanceDiff / pixelCount
  const meanChroma = chroma / pixelCount
  expect(
    meanLumDiff,
    `el tratamiento oscurece/altera la luminosidad del rostro ${meanLumDiff.toFixed(2)}/255 (${variant})`,
  ).toBeLessThan(14)
  expect(
    meanChroma,
    `la fotografía LED debe conservar su color real (croma ${meanChroma.toFixed(2)}/255)`,
  ).toBeGreaterThan(10)
})

test('el texto cumple AA contra los píxeles reales que tiene detrás', async ({ page }) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  await page.goto('/')
  await settled(page)

  const tokens = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement)
    return {
      ink: styles.getPropertyValue('--color-ink').trim(),
      muted: styles.getPropertyValue('--color-ink-muted').trim(),
    }
  })

  const heading = await page.locator('h1').boundingBox()
  const role = await page.getByText('Estudiante de Ingeniería en Sistemas').boundingBox()
  if (!heading || !role) throw new Error('el nombre o el rol no tienen caja')

  // Se fotografía el fondo con el texto invisible: el contraste se mide contra lo
  // que realmente se ve, no contra `--color-canvas`.
  await page.addStyleTag({ content: '[data-hero-copy] { visibility: hidden !important }' })

  async function worstContrast(
    box: Rect,
    foreground: string,
    size: { width: number; height: number },
  ): Promise<number> {
    const clip = clampToViewport(box, size.width, size.height)
    const data = await stablePixels(page, {
      x: Math.round(clip.x),
      y: Math.round(clip.y),
      width: Math.round(clip.width),
      height: Math.round(clip.height),
    })
    const ratios: number[] = []
    for (let i = 0; i < data.length; i += 3) {
      const rgb = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]
      const hex = `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
      ratios.push(contrastRatio(foreground, hex))
    }
    ratios.sort((first, second) => first - second)
    // Percentil 5: el 95% del área del texto tiene que alcanzar AA (4.5).
    return ratios[Math.floor(ratios.length * 0.05)] ?? 0
  }

  const nameRatio = await worstContrast(heading, tokens.ink, viewport)
  const roleRatio = await worstContrast(role, tokens.muted, viewport)
  expect(nameRatio, `nombre ${nameRatio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  expect(roleRatio, `rol ${roleRatio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
})

test('cada viewport descarga una sola variante, la de su bucket, y esa es el LCP', async ({
  page,
}) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')

  await page.addInitScript(() => {
    const store: HeroMetrics = { lcp: [], cls: 0 }
    Object.defineProperty(window, '__heroMetrics', { value: store, configurable: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & LcpEntry>) {
        store.lcp.push({ url: entry.url, size: entry.size })
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<
        PerformanceEntry & { value: number; hadRecentInput: boolean }
      >) {
        if (!entry.hadRecentInput) store.cls += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })

  const requested: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/images/hero/')) requested.push(request.url())
  })

  await page.goto('/')
  await settled(page)

  const bucket = bucketFor(viewport.width, viewport.height)
  const chosen = await page
    .locator('.hero-media')
    .evaluate((element: HTMLImageElement) => element.currentSrc.split('/').pop() ?? '')
  const files = [...new Set(requested.map((url) => url.split('/').pop() ?? url))]

  // El `<picture>` elige una variante y el `preload` de index.html acierta la misma:
  // en el recorrido entra un solo archivo. Si el `media` del preload se desalineara,
  // aparecerían dos (el preloaded y el elegido) — que es justamente lo que cayó en
  // la primera corrida, por emulación móvil con `screen` de desktop.
  expect(files, `variantes pedidas: ${files.join(', ')}`).toEqual([chosen])
  expect(chosen, `bucket esperado ${bucket.id}`).toMatch(
    new RegExp(`^(${bucket.variants.join('|')})\\.(avif|webp)$`),
  )

  const metrics = await page.evaluate(
    () => (window as unknown as { __heroMetrics: HeroMetrics }).__heroMetrics,
  )
  const last = metrics.lcp.at(-1)
  expect(last, 'no hubo entrada de LCP').toBeDefined()
  expect(last?.url ?? '', 'el LCP no es la fotografía del hero').toContain('/images/hero/')
  expect(last?.url ?? '').toContain(chosen)
  expect(last?.size ?? 0).toBeGreaterThan(10_000)

  // El `<img>` va absolute dentro de una sección con alto propio: nada se reacomoda.
  expect(metrics.cls).toBeLessThan(0.001)
})

test('el <picture> ofrece el srcset del bucket que corresponde al viewport', async ({ page }) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  await page.goto('/')
  const bucket = bucketFor(viewport.width, viewport.height)
  const source = page.locator(`source[data-hero-bucket="${bucket.id}"][type="image/avif"]`)

  await expect(source).toHaveCount(1)
  await expect(source).toHaveAttribute('media', bucket.media)
  await expect(source).toHaveAttribute('srcset', heroSrcset(bucket, 'avif'))
})

test('el contenido llega sin GSAP y el scroll está disponible de entrada', async ({ page }) => {
  const animationRequests: string[] = []
  page.on('request', (request) => {
    if (/gsap|scrolltrigger|animation|motion\.(js|min\.js)/i.test(request.url())) {
      animationRequests.push(request.url())
    }
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galimberti, Emilio Andrés')

  expect(animationRequests).toEqual([])
  expect(await page.evaluate(() => 'gsap' in window)).toBe(false)

  // Sin pinning: el hero sube con el documento y el aviso de abajo se alcanza.
  await page.evaluate(() => window.scrollTo(0, 400))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  const moved = await page.locator('.hero-media').boundingBox()
  expect(moved!.y).toBeLessThan(0)
  await expect(page.getByRole('contentinfo')).toBeVisible()
})

test('el hero no usa fixed ni sticky y no bloquea el scroll', async ({ page }) => {
  await page.goto('/')
  const styles = await page.locator('[data-hero]').evaluate((element) => {
    const computed = getComputedStyle(element)
    return { position: computed.position, overflow: element.scrollHeight <= window.innerHeight * 3 }
  })
  expect(['fixed', 'sticky']).not.toContain(styles.position)
  expect(styles.overflow).toBe(true)
})

test('reduced motion conserva la misma composición', async ({ page }) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('el proyecto no define viewport')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const before = await page.evaluate(() => ({
    hero: document.querySelector('[data-hero]')?.getBoundingClientRect().height ?? 0,
    heading: document.querySelector('h1')?.innerText ?? '',
    image: document.querySelector<HTMLImageElement>('.hero-media')?.currentSrc ?? '',
  }))
  expect(before.heading).toContain('Galimberti')
  expect(before.hero).toBeGreaterThanOrEqual(viewport.height - 73)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const after = await page.evaluate(() => ({
    hero: document.querySelector('[data-hero]')?.getBoundingClientRect().height ?? 0,
    heading: document.querySelector('h1')?.innerText ?? '',
    image: document.querySelector<HTMLImageElement>('.hero-media')?.currentSrc ?? '',
  }))
  expect(after).toEqual(before)
})

test('no hay desborde horizontal y la tablet vertical recibe su recorte', async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await settled(page)

    const widths = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(widths.scrollWidth, `${width}x${height} desborda`).toBe(widths.clientWidth)

    const bucket = bucketFor(width, height)
    const src = await page
      .locator('.hero-media')
      .evaluate((element: HTMLImageElement) => element.currentSrc)
    expect(src, `${width}x${height} pidió fuera de bucket`).toMatch(
      new RegExp(`(${bucket.variants.join('|')})\\.(avif|webp|jpg)$`),
    )

    const { face } = await faceOnPage(page)
    const copy = await page.locator('[data-hero-copy]').boundingBox()
    if (!copy) throw new Error('no está el bloque de texto')
    expect(heroCoveredFraction(face, copy), `${width}x${height}: el texto tapa el rostro`).toBe(0)
  }
})
