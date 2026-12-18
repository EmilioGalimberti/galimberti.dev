import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import {
  bucketFor,
  clampToViewport,
  faceOnPage,
  meanDifference,
  percentile,
  settled,
  stablePixels,
  type Rect,
} from './hero-pixels'
import { contrastRatio } from '../../src/lib/contrast'

/**
 * Máscara halftone reactiva al cursor (F009) contra `dist/`.
 *
 * Los criterios se prueban sobre el navegador real y sobre píxeles:
 * 1. Puntero fino abre la máscara radial y revela fotografía limpia; touch no simula cursor.
 * 2. Al salir del hero/viewport vuelve limpiamente al estado estático F008.
 * 3. Reduced motion desactiva el seguimiento (al iniciar y al activarse en caliente).
 * 4. El rostro y el contraste AA del nombre/rol se conservan con el cursor encima.
 * 5. Navegar fuera y volver no deja listeners, errores de consola ni recursos huérfanos.
 */

function clipFrom(rect: Rect): Rect {
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  }
}

async function isFinePointer(page: Page): Promise<boolean> {
  return page.evaluate(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)
}

async function activeHalftoneState(page: Page) {
  return page.evaluate(() => {
    const visible = [...document.querySelectorAll<HTMLElement>('[data-hero-halftone]')].find(
      (element) => getComputedStyle(element).display !== 'none',
    )
    const ring = [...document.querySelectorAll<HTMLElement>('[data-hero-halftone-ring]')].find(
      (element) => getComputedStyle(element).display !== 'none',
    )
    if (!visible) return null
    return {
      cursor: visible.dataset.heroCursor ?? null,
      x: visible.style.getPropertyValue('--hero-cursor-x').trim(),
      y: visible.style.getPropertyValue('--hero-cursor-y').trim(),
      strength: Number(visible.style.getPropertyValue('--hero-cursor-strength') || '0'),
      ringVisible: Boolean(ring),
      maskComposite: getComputedStyle(visible).maskComposite,
    }
  })
}

test('con puntero fino la máscara sigue al cursor, revela la foto y al salir vuelve al estado estático', async ({
  page,
}) => {
  await page.goto('/')
  await settled(page)

  test.skip(!(await isFinePointer(page)), 'solo aplica a proyectos con puntero fino')

  const heroBox = await page.locator('[data-hero]').boundingBox()
  if (!heroBox) throw new Error('sin caja del hero')

  // Punto A sobre la franja aclarada (cielo/ciudad) donde el halftone F008 es fuerte.
  const pointA = { x: heroBox.x + heroBox.width * 0.36, y: heroBox.y + heroBox.height * 0.24 }
  const pointB = { x: heroBox.x + heroBox.width * 0.56, y: heroBox.y + heroBox.height * 0.24 }
  const clipA = clipFrom({ x: pointA.x - 45, y: pointA.y - 30, width: 90, height: 60 })
  const clipB = clipFrom({ x: pointB.x - 45, y: pointB.y - 30, width: 90, height: 60 })

  // Estado inicial en reposo: idéntico a F008.
  const initial = await activeHalftoneState(page)
  expect(initial?.cursor).toBeNull()
  expect(initial?.ringVisible).toBe(false)

  const restingA = await stablePixels(page, clipA)
  const restingB = await stablePixels(page, clipB)

  // Mover el cursor al punto A: activa la máscara radial y aclara la región al retirar puntos.
  await page.mouse.move(pointA.x, pointA.y)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.strength ?? 0)
    .toBeGreaterThan(0.98)

  const atA = await activeHalftoneState(page)
  expect(atA?.cursor).toBe('active')
  expect(atA?.ringVisible).toBe(true)
  expect(atA?.maskComposite).toContain('intersect')

  const activeA = await stablePixels(page, clipA)
  const revealDiffA = meanDifference(restingA, activeA)
  expect(
    revealDiffA,
    `el cursor sobre el cielo no modificó el semitono (${revealDiffA.toFixed(2)}/255)`,
  ).toBeGreaterThan(3)

  // Mover al punto B: la apertura sigue al puntero y revela el punto B.
  await page.mouse.move(pointB.x, pointB.y, { steps: 8 })
  await expect
    .poll(async () => {
      const state = await activeHalftoneState(page)
      return parseFloat(state?.x ?? '0')
    })
    .toBeGreaterThan(pointA.x - heroBox.x + 120)

  const activeB = await stablePixels(page, clipB)
  const revealDiffB = meanDifference(restingB, activeB)
  expect(
    revealDiffB,
    `al mover el cursor a B no se desplazó la revelación (${revealDiffB.toFixed(2)}/255)`,
  ).toBeGreaterThan(3)

  // Salir del hero (hacia el header): el halo se desvanece y limpia el DOM por completo.
  await page.mouse.move(heroBox.x + 120, Math.max(4, heroBox.y - 24))
  await expect.poll(async () => (await activeHalftoneState(page))?.cursor).toBeNull()

  const restored = await activeHalftoneState(page)
  expect(restored?.ringVisible).toBe(false)
  expect(restored?.x).toBe('')

  const afterLeaveA = await stablePixels(page, clipA)
  expect(
    meanDifference(restingA, afterLeaveA),
    'al salir el cursor no volvió al semitono estático',
  ).toBeLessThan(1)
})

test('con el cursor sobre el rostro o el texto se mantienen visibilidad y contraste AA', async ({
  page,
}) => {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('sin viewport')
  await page.goto('/')
  await settled(page)

  test.skip(!(await isFinePointer(page)), 'solo aplica a proyectos con puntero fino')

  const { face } = await faceOnPage(page)
  const faceClip = clipFrom(clampToViewport(face, viewport.width, viewport.height))
  const faceResting = await stablePixels(page, faceClip)

  // Cursor justo sobre la cara: el hueco SVG sigue protegiéndola (también del aro).
  await page.mouse.move(face.x + face.width / 2, face.y + face.height / 2)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.strength ?? 0)
    .toBeGreaterThan(0.98)

  const faceWithCursor = await stablePixels(page, faceClip)
  const faceDiff = meanDifference(faceResting, faceWithCursor)
  expect(faceDiff, `el cursor alteró el rostro ${faceDiff.toFixed(2)}/255`).toBeLessThan(3)

  // Cursor sobre el bloque de nombre y rol: el contraste AA no se degrada.
  const heading = await page.locator('h1').boundingBox()
  const role = await page.getByText('Estudiante de Ingeniería en Sistemas').boundingBox()
  if (!heading || !role) throw new Error('sin cajas de texto')

  await page.mouse.move(heading.x + heading.width / 2, heading.y + heading.height / 2)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.strength ?? 0)
    .toBeGreaterThan(0.98)

  const tokens = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement)
    return {
      ink: styles.getPropertyValue('--color-ink').trim(),
      muted: styles.getPropertyValue('--color-ink-muted').trim(),
    }
  })

  await page.addStyleTag({ content: '[data-hero-copy] { visibility: hidden !important }' })
  const bg = await stablePixels(page, clipFrom(heading))
  const ratios: number[] = []
  for (let i = 0; i < bg.length; i += 3) {
    const rgb = [bg[i] ?? 0, bg[i + 1] ?? 0, bg[i + 2] ?? 0]
    const hex = `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
    ratios.push(contrastRatio(tokens.ink, hex))
  }
  expect(percentile(ratios, 0.05)).toBeGreaterThanOrEqual(4.5)
})

test('en touch nunca simula cursor ni activa la máscara reactiva', async ({ page }) => {
  await page.goto('/')
  await settled(page)

  test.skip(await isFinePointer(page), 'solo aplica a proyectos touch / puntero grueso')

  const heroBox = await page.locator('[data-hero]').boundingBox()
  if (!heroBox) throw new Error('sin caja del hero')

  const targetX = heroBox.x + heroBox.width * 0.4
  const targetY = heroBox.y + heroBox.height * 0.25
  const clip = clipFrom({ x: targetX - 30, y: targetY - 25, width: 60, height: 50 })

  const before = await stablePixels(page, clip)
  await page.touchscreen.tap(targetX, targetY)
  await page.mouse.move(targetX, targetY)
  await page.waitForTimeout(150)

  const state = await activeHalftoneState(page)
  expect(state?.cursor).toBeNull()
  expect(state?.ringVisible).toBe(false)
  expect(state?.strength).toBe(0)

  const after = await stablePixels(page, clip)
  expect(meanDifference(before, after)).toBe(0)
})

test('prefers-reduced-motion desactiva el seguimiento desde el inicio y en caliente', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await settled(page)

  const heroBox = await page.locator('[data-hero]').boundingBox()
  if (!heroBox) throw new Error('sin caja del hero')

  const targetX = heroBox.x + heroBox.width * 0.4
  const targetY = heroBox.y + heroBox.height * 0.25
  await page.mouse.move(targetX, targetY)
  await page.waitForTimeout(150)

  const reduced = await activeHalftoneState(page)
  expect(reduced?.cursor).toBeNull()
  expect(reduced?.ringVisible).toBe(false)

  // En puntero fino, habilitar movimiento permite el seguimiento y volver a reduce lo apaga al instante.
  if (await isFinePointer(page)) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.mouse.move(targetX + 40, targetY + 10)
    await expect.poll(async () => (await activeHalftoneState(page))?.cursor).toBe('active')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(async () => (await activeHalftoneState(page))?.cursor).toBeNull()
  }
})

test('navegar fuera de home y volver limpia recursos sin errores de consola ni CLS', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))

  await page.addInitScript(() => {
    const store = { cls: 0 }
    Object.defineProperty(window, '__cursorCls', { value: store, configurable: true })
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

  const viewport = page.viewportSize()
  if (!viewport) throw new Error('sin viewport')
  const bucket = bucketFor(viewport.width, viewport.height)
  const heroBox = await page.locator('[data-hero]').boundingBox()
  if (!heroBox) throw new Error('sin caja del hero')

  if (await isFinePointer(page)) {
    await page.mouse.move(heroBox.x + heroBox.width * 0.4, heroBox.y + heroBox.height * 0.25)
    await expect.poll(async () => (await activeHalftoneState(page))?.cursor).toBe('active')
  }

  // Navegación client-side hacia una ruta distinta (desmonta Hero) y regreso a home por la marca.
  await page.goto('/articulos/prueba')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.getByRole('link', { name: 'galimberti.dev' }).click()
  await settled(page)

  if (await isFinePointer(page)) {
    await page.mouse.move(heroBox.x + heroBox.width * 0.45, heroBox.y + heroBox.height * 0.3)
    await expect.poll(async () => (await activeHalftoneState(page))?.cursor).toBe('active')
  }

  expect(errors, `errores en bucket ${bucket.id}: ${errors.join('; ')}`).toEqual([])

  const cls = await page.evaluate(
    () => (window as unknown as { __cursorCls: { cls: number } }).__cursorCls.cls,
  )
  expect(cls).toBeLessThan(0.001)
})
