import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Profiler } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Hero } from '../../src/components/Hero'
import { heroCursorFaceMask, heroHalftone } from '../../src/lib/halftone'
import {
  HERO_CURSOR_MEDIA,
  attachHeroCursor,
  damp,
  heroCursorDynamics,
  heroRippleMetrics,
  initialHeroCursorState,
  stepHeroCursor,
} from '../../src/lib/halftone-cursor'
import { heroBuckets } from '../../src/lib/hero'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const css = readFileSync(path.join(root, 'src/styles/hero.css'), 'utf8')

type MediaChangeHandler = (event: MediaQueryListEvent) => void

/** Mock controlable de `matchMedia` para simular puntero fino, touch y reduced motion. */
function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches
  const listeners = new Set<MediaChangeHandler>()

  const mql = {
    media: HERO_CURSOR_MEDIA,
    get matches() {
      return matches
    },
    onchange: null,
    addEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change' && typeof listener === 'function') {
        listeners.add(listener)
      }
    }),
    removeEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change' && typeof listener === 'function') {
        listeners.delete(listener)
      }
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  } as unknown as MediaQueryList

  const original = Object.getOwnPropertyDescriptor(window, 'matchMedia')
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mql),
  })

  return {
    mql,
    listeners,
    setMatches(next: boolean) {
      matches = next
      const event = { matches: next, media: HERO_CURSOR_MEDIA } as MediaQueryListEvent
      for (const listener of [...listeners]) listener(event)
    },
    restore() {
      if (original) {
        Object.defineProperty(window, 'matchMedia', original)
      } else {
        Reflect.deleteProperty(window, 'matchMedia')
      }
    },
  }
}

/** Cola determinista de `requestAnimationFrame` para avanzar frames sin timers reales. */
function mockRaf() {
  let nextId = 1
  const queue = new Map<number, FrameRequestCallback>()
  const cancelled: number[] = []

  const req = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    const id = nextId++
    queue.set(id, cb)
    return id
  })
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    cancelled.push(id)
    queue.delete(id)
  })

  let now = 0
  return {
    pending: () => queue.size,
    cancelled,
    step(ms = 16.67) {
      now += ms
      const callbacks = [...queue.values()]
      queue.clear()
      for (const cb of callbacks) cb(now)
    },
    runUntilIdle(maxFrames = 180, ms = 16.67) {
      let ran = 0
      while (queue.size > 0 && ran < maxFrames) {
        this.step(ms)
        ran += 1
      }
      return ran
    },
    restore() {
      req.mockRestore()
      cancel.mockRestore()
    },
  }
}

function pointerEvent(
  type: string,
  init: { clientX?: number; clientY?: number; pointerType?: string; button?: number } = {},
): Event {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperties(event, {
    clientX: { value: init.clientX ?? 0 },
    clientY: { value: init.clientY ?? 0 },
    pointerType: { value: init.pointerType ?? 'mouse' },
    button: { value: init.button ?? 0 },
  })
  return event
}

function mockBox(element: HTMLElement, rect = { left: 0, top: 72, width: 1440, height: 828 }) {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x: rect.left,
    y: rect.top,
    left: rect.left,
    top: rect.top,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    width: rect.width,
    height: rect.height,
    toJSON: () => rect,
  })
}

describe('geometría y dinámica del campo halftone interactivo (F009)', () => {
  it('el campo interactivo define pitch y radio crecientes por bucket y máscara de rostro válida', () => {
    for (const bucket of heroBuckets) {
      const { fieldPitch, cursorRadius } = heroHalftone[bucket.id]
      expect(fieldPitch, bucket.id).toBeGreaterThanOrEqual(8)
      expect(cursorRadius, bucket.id).toBeGreaterThanOrEqual(120)
      const faceMask = heroCursorFaceMask(bucket)
      expect(faceMask).toContain('data:image/svg+xml,')
      expect(faceMask.match(/#/g)).toBeNull()
    }
    expect(heroHalftone.phone.fieldPitch).toBeLessThan(heroHalftone.tall.fieldPitch)
    expect(heroHalftone.tall.fieldPitch).toBeLessThan(heroHalftone.wide.fieldPitch)
    expect(heroHalftone.phone.cursorRadius).toBeLessThan(heroHalftone.tall.cursorRadius)
    expect(heroHalftone.tall.cursorRadius).toBeLessThan(heroHalftone.wide.cursorRadius)
  })

  it('damp es independiente de la tasa de refresco y acota dt tras pausas largas', () => {
    const oneStep = damp(0, 100, 20, 1 / 30)
    const twoHalfSteps = damp(damp(0, 100, 20, 1 / 60), 100, 20, 1 / 60)
    expect(twoHalfSteps).toBeCloseTo(oneStep, 10)
    expect(damp(10, 100, 20, 0)).toBe(10)
    expect(damp(10, 100, 20, -1)).toBe(10)
    expect(damp(0, 100, 20, 5)).toBeCloseTo(damp(0, 100, 20, heroCursorDynamics.maxDt), 10)
  })

  it('stepHeroCursor genera estela rezagada en movimiento, expande onda al click y converge a reposo', () => {
    expect(heroCursorDynamics.exitLambda).toBeGreaterThan(heroCursorDynamics.enterLambda)
    expect(heroCursorDynamics.trailLambda).toBeLessThan(heroCursorDynamics.positionLambda)

    let state = {
      ...initialHeroCursorState(),
      x: 100,
      y: 100,
      trailX: 100,
      trailY: 100,
      targetX: 460,
      targetY: 240,
      targetStrength: 1,
      rippleX: 200,
      rippleY: 160,
      rippleProgress: 0.01,
    }

    let maxTrailStrength = 0
    let maxRippleStrength = 0
    let settled = false
    let frames = 0
    while (!settled && frames < 180) {
      const step = stepHeroCursor(state, 1 / 60)
      state = step.next
      settled = step.settled
      maxTrailStrength = Math.max(maxTrailStrength, state.trailStrength)
      maxRippleStrength = Math.max(
        maxRippleStrength,
        heroRippleMetrics(state.rippleProgress).strength,
      )
      frames += 1
    }

    expect(maxTrailStrength).toBeGreaterThan(0.5)
    expect(maxRippleStrength).toBeGreaterThan(0.6)
    expect(settled).toBe(true)
    expect(state.x).toBe(460)
    expect(state.y).toBe(240)
    expect(state.trailX).toBe(460)
    expect(state.trailStrength).toBe(0)
    expect(state.rippleProgress).toBe(1)
  })

  it('hero.css acota el efecto al media query correcto, usa tokens y cero literales hex', () => {
    expect(css).toContain(`@media ${HERO_CURSOR_MEDIA}`)
    expect(css).toContain('filter: contrast(')
    expect(css).toContain('var(--color-brand)')
    expect(css).toContain('var(--color-brand-hover)')
    expect(css).toContain('var(--hero-trail-x')
    expect(css).toContain('var(--hero-ripple-outer')
    expect(css).toContain('.hero-cursor-chroma')
    expect(css).toContain('.hero-cursor-glow')
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })
})

describe('controlador interactivo y ciclo de vida en Hero (F009)', () => {
  let raf: ReturnType<typeof mockRaf>
  let media: ReturnType<typeof mockMatchMedia>

  beforeEach(() => {
    raf = mockRaf()
    media = mockMatchMedia(true)
  })

  afterEach(() => {
    cleanup()
    raf.restore()
    media.restore()
    vi.restoreAllMocks()
  })

  it('sigue el puntero y dispara onda al click sin ejecutar setState de React y detiene el rAF al estabilizar', () => {
    let renders = 0
    const { container } = render(
      <Profiler
        id="hero"
        onRender={() => {
          renders += 1
        }}
      >
        <Hero />
      </Profiler>,
    )

    const hero = container.querySelector<HTMLElement>('[data-hero]')!
    const field = container.querySelector<HTMLElement>(
      '[data-hero-cursor-field][data-hero-bucket="wide"]',
    )!
    mockBox(hero)

    expect(renders).toBe(1)
    expect(field.dataset.heroCursor).toBeUndefined()
    expect(raf.pending()).toBe(0)

    // Primer movimiento: arranca exactamente donde entró el puntero, sin volar desde (0, 0).
    hero.dispatchEvent(pointerEvent('pointermove', { clientX: 500, clientY: 272 }))
    expect(field.dataset.heroCursor).toBe('active')
    expect(field.style.getPropertyValue('--hero-cursor-x')).toBe('500.0px')
    expect(field.style.getPropertyValue('--hero-cursor-y')).toBe('200.0px')

    // 40 movimientos seguidos + click no pueden provocar ni un solo re-render de React.
    for (let i = 1; i <= 40; i += 1) {
      hero.dispatchEvent(
        pointerEvent('pointermove', { clientX: 500 + i * 5, clientY: 272 + i * 2 }),
      )
      raf.step()
    }
    hero.dispatchEvent(pointerEvent('pointerdown', { clientX: 650, clientY: 340, button: 0 }))
    raf.step(100)
    expect(parseFloat(field.style.getPropertyValue('--hero-ripple-strength'))).toBeGreaterThan(0.2)
    expect(renders).toBe(1)

    raf.runUntilIdle()
    expect(raf.pending()).toBe(0)
    expect(field.style.getPropertyValue('--hero-cursor-strength')).toBe('1.0000')
    expect(field.style.getPropertyValue('--hero-ripple-strength')).toBe('0.0000')

    // Al salir, atenúa suavemente y limpia atributos y variables inline.
    hero.dispatchEvent(pointerEvent('pointerleave'))
    expect(raf.pending()).toBeGreaterThan(0)
    raf.runUntilIdle()
    expect(raf.pending()).toBe(0)
    expect(field.dataset.heroCursor).toBeUndefined()
    expect(field.style.getPropertyValue('--hero-cursor-strength')).toBe('')
    expect(renders).toBe(1)
  })

  it('descarta eventos touch incluso en dispositivos híbridos y no simula cursor en pantallas táctiles', () => {
    const { container } = render(<Hero />)
    const hero = container.querySelector<HTMLElement>('[data-hero]')!
    const field = container.querySelector<HTMLElement>(
      '[data-hero-cursor-field][data-hero-bucket="wide"]',
    )!
    mockBox(hero)

    hero.dispatchEvent(
      pointerEvent('pointermove', { clientX: 400, clientY: 200, pointerType: 'touch' }),
    )
    hero.dispatchEvent(
      pointerEvent('pointerdown', { clientX: 400, clientY: 200, pointerType: 'touch' }),
    )
    expect(field.dataset.heroCursor).toBeUndefined()
    expect(raf.pending()).toBe(0)

    hero.dispatchEvent(
      pointerEvent('pointermove', { clientX: 400, clientY: 200, pointerType: 'mouse' }),
    )
    raf.runUntilIdle()
    expect(field.dataset.heroCursor).toBe('active')

    hero.dispatchEvent(
      pointerEvent('pointermove', { clientX: 410, clientY: 200, pointerType: 'touch' }),
    )
    raf.runUntilIdle()
    expect(field.dataset.heroCursor).toBeUndefined()
  })

  it('reduced motion (o puntero grueso) desactiva el seguimiento desde el inicio y también en caliente', () => {
    media.restore()
    media = mockMatchMedia(false)

    const { container, unmount } = render(<Hero />)
    const hero = container.querySelector<HTMLElement>('[data-hero]')!
    const field = container.querySelector<HTMLElement>(
      '[data-hero-cursor-field][data-hero-bucket="wide"]',
    )!
    mockBox(hero)

    hero.dispatchEvent(pointerEvent('pointermove', { clientX: 420, clientY: 220 }))
    expect(field.dataset.heroCursor).toBeUndefined()
    expect(raf.pending()).toBe(0)

    media.setMatches(true)
    hero.dispatchEvent(pointerEvent('pointermove', { clientX: 420, clientY: 220 }))
    raf.step()
    expect(field.dataset.heroCursor).toBe('active')

    media.setMatches(false)
    expect(field.dataset.heroCursor).toBeUndefined()
    expect(field.style.getPropertyValue('--hero-cursor-strength')).toBe('')
    expect(raf.pending()).toBe(0)

    unmount()
  })

  it('limpia listeners, media query y requestAnimationFrame pendiente al desmontar', () => {
    const hero = document.createElement('section')
    const layer = document.createElement('div')
    mockBox(hero)

    const addHero = vi.spyOn(hero, 'addEventListener')
    const removeHero = vi.spyOn(hero, 'removeEventListener')
    const addWin = vi.spyOn(window, 'addEventListener')
    const removeWin = vi.spyOn(window, 'removeEventListener')
    const addDoc = vi.spyOn(document, 'addEventListener')
    const removeDoc = vi.spyOn(document, 'removeEventListener')

    const dispose = attachHeroCursor(hero, [layer])

    hero.dispatchEvent(pointerEvent('pointermove', { clientX: 300, clientY: 200 }))
    expect(raf.pending()).toBe(1)
    expect(layer.dataset.heroCursor).toBe('active')

    dispose()
    dispose()

    expect(raf.pending()).toBe(0)
    expect(raf.cancelled.length).toBeGreaterThan(0)
    expect(layer.dataset.heroCursor).toBeUndefined()
    expect(layer.style.getPropertyValue('--hero-cursor-x')).toBe('')

    expect(removeHero.mock.calls.length).toBe(addHero.mock.calls.length)
    expect(removeWin.mock.calls.length).toBe(addWin.mock.calls.length)
    expect(removeDoc.mock.calls.length).toBe(addDoc.mock.calls.length)
    expect(media.listeners.size).toBe(0)

    hero.dispatchEvent(pointerEvent('pointermove', { clientX: 350, clientY: 220 }))
    expect(layer.dataset.heroCursor).toBeUndefined()
    expect(raf.pending()).toBe(0)
  })
})
