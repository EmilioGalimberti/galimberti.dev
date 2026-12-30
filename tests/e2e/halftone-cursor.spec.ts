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
 * Campo halftone interactivo del cursor (F009) contra `dist/`.
 *
 * Los criterios se prueban sobre el navegador real y sobre píxeles:
 * 1. Puntero fino activa puntos variables en zonas oscuras Y revela el cielo; click dispara onda.
 * 2. Al salir del hero/viewport vuelve limpiamente al estado en reposo (D023).
 * 3. Touch nunca simula cursor ni activa el campo reactivo.
 * 4. Reduced motion desactiva el seguimiento desde el inicio y en caliente.
 * 5. Rostro y contraste AA del nombre/rol quedan protegidos incluso con el cursor encima.
 * 6. Navegar fuera y volver no deja listeners, errores de consola ni CLS.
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
    const field = [...document.querySelectorAll<HTMLElement>('[data-hero-cursor-field]')].find(
      (element) => getComputedStyle(element).display !== 'none',
    )
    const chroma = [...document.querySelectorAll<HTMLElement>('[data-hero-cursor-chroma]')].find(
      (element) => getComputedStyle(element).display !== 'none',
    )
    const wide =
      field ??
      document.querySelector<HTMLElement>('[data-hero-cursor-field][data-hero-bucket="wide"]') ??
      document.querySelector<HTMLElement>('[data-hero-cursor-field]')
    if (!wide) return null
    return {
      cursor: wide.dataset.heroCursor ?? null,
      x: wide.style.getPropertyValue('--hero-cursor-x').trim(),
      y: wide.style.getPropertyValue('--hero-cursor-y').trim(),
      strength: Number(wide.style.getPropertyValue('--hero-cursor-strength') || '0'),
      rippleStrength: Number(wide.style.getPropertyValue('--hero-ripple-strength') || '0'),
      fieldVisible: Boolean(field),
      chromaVisible: Boolean(chroma),
    }
  })
}

test('con puntero fino el campo de puntos sigue al cursor en toda la escena, responde al click y vuelve al reposo al salir', async ({
  page,
}) => {
  await page.goto('/')
  await settled(page)

  test.skip(!(await isFinePointer(page)), 'solo aplica a proyectos con puntero fino')

  const heroBox = await page.locator('[data-hero]').boundingBox()
  if (!heroBox) throw new Error('sin caja del hero')

  // Punto A sobre zona oscura (marco/pared izquierda) y Punto B sobre la franja del cielo.
  const pointA = { x: heroBox.x + heroBox.width * 0.24, y: heroBox.y + heroBox.height * 0.42 }
  const pointB = { x: heroBox.x + heroBox.width * 0.54, y: heroBox.y + heroBox.height * 0.24 }
  const clipA = clipFrom({ x: pointA.x - 50, y: pointA.y - 40, width: 100, height: 80 })
  const clipB = clipFrom({ x: pointB.x - 50, y: pointB.y - 40, width: 100, height: 80 })

  const initial = await activeHalftoneState(page)
  expect(initial?.cursor).toBeNull()
  expect(initial?.fieldVisible).toBe(false)

  const restingA = await stablePixels(page, clipA)
  const restingB = await stablePixels(page, clipB)

  // Mover sobre la zona oscura: el campo de puntos azules variables aparece con nitidez.
  await page.mouse.move(pointA.x, pointA.y)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.strength ?? 0)
    .toBeGreaterThan(0.98)

  const atA = await activeHalftoneState(page)
  expect(atA?.cursor).toBe('active')
  expect(atA?.fieldVisible).toBe(true)
  expect(atA?.chromaVisible).toBe(true)

  const activeA = await stablePixels(page, clipA)
  const darkZoneDiff = meanDifference(restingA, activeA)
  expect(
    darkZoneDiff,
    `el campo interactivo no apareció sobre la zona oscura (${darkZoneDiff.toFixed(2)}/255)`,
  ).toBeGreaterThan(3)

  // Mover sobre el cielo: sigue al cursor y combina apertura del semitono + campo dinámico.
  await page.mouse.move(pointB.x, pointB.y, { steps: 8 })
  await expect
    .poll(async () => parseFloat((await activeHalftoneState(page))?.x ?? '0'))
    .toBeGreaterThan(pointA.x - heroBox.x + 200)

  const activeB = await stablePixels(page, clipB)
  const skyZoneDiff = meanDifference(restingB, activeB)
  expect(
    skyZoneDiff,
    `al mover el cursor al cielo no reaccionó (${skyZoneDiff.toFixed(2)}/255)`,
  ).toBeGreaterThan(3)

  // Click sobre la escena dispara onda expansiva que se extingue sola.
  await page.mouse.click(pointA.x, pointA.y)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.rippleStrength ?? 0)
    .toBeGreaterThan(0.1)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.rippleStrength ?? 1, { timeout: 2_000 })
    .toBe(0)

  // Salir del hero (hacia el header): se desvanece y restaura el estado en reposo (D023).
  await page.mouse.move(heroBox.x + 120, Math.max(4, heroBox.y - 24))
  await expect.poll(async () => (await activeHalftoneState(page))?.cursor).toBeNull()

  const restored = await activeHalftoneState(page)
  expect(restored?.fieldVisible).toBe(false)
  expect(restored?.chromaVisible).toBe(false)
  expect(restored?.x).toBe('')

  const afterLeaveA = await stablePixels(page, clipA)
  expect(
    meanDifference(restingA, afterLeaveA),
    'al salir el cursor no volvió al estado en reposo',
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

  await page.mouse.move(face.x + face.width / 2, face.y + face.height / 2)
  await expect
    .poll(async () => (await activeHalftoneState(page))?.strength ?? 0)
    .toBeGreaterThan(0.98)

  const faceWithCursor = await stablePixels(page, faceClip)
  const faceDiff = meanDifference(faceResting, faceWithCursor)
  expect(faceDiff, `el campo del cursor alteró el rostro ${faceDiff.toFixed(2)}/255`).toBeLessThan(
    4,
  )

  const heading = await page.locator('h1').boundingBox()
  const role = await page
    .locator('[data-hero-copy]')
    .getByText('Estudiante de Ingeniería en Sistemas')
    .boundingBox()
  if (!heading || !role) throw new Error('sin cajas de texto')

  await page.mouse.move(role.x + role.width / 2, role.y + role.height / 2)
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
  for (const [label, box, fg] of [
    ['nombre', heading, tokens.ink],
    ['rol', role, tokens.muted],
  ] as const) {
    const bg = await stablePixels(page, clipFrom(box))
    const ratios: number[] = []
    for (let i = 0; i < bg.length; i += 3) {
      const rgb = [bg[i] ?? 0, bg[i + 1] ?? 0, bg[i + 2] ?? 0]
      const hex = `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
      ratios.push(contrastRatio(fg, hex))
    }
    expect(percentile(ratios, 0.05), `${label} por debajo de AA con cursor`).toBeGreaterThanOrEqual(
      4.5,
    )
  }
})

test('en touch nunca simula cursor ni activa el campo reactivo', async ({ page }) => {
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
  expect(state?.fieldVisible).toBe(false)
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
  expect(reduced?.fieldVisible).toBe(false)

  if (await isFinePointer(page)) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect
      .poll(() =>
        page.evaluate(() => window.matchMedia('(prefers-reduced-motion: no-preference)').matches),
      )
      .toBe(true)
    await expect
      .poll(async () => {
        await page.mouse.move(targetX + 40, targetY + 10)
        return (await activeHalftoneState(page))?.cursor
      })
      .toBe('active')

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

  await page.goto('/articulos/fruto-agenda-taller-demo')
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
