import { Profiler } from 'react'
import { cleanup, render, waitFor } from '@testing-library/react'
import { gsap } from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NarrativeTree } from '../../src/components/tree/NarrativeTree'
import { TreeSvg } from '../../src/components/tree/TreeSvg'
import { ALL_TREE_ARTWORK_PATHS } from '../../src/data/tree-artwork'
import { getTreeNodes } from '../../src/lib/tree'
import {
  attachTreeAnimation,
  buildTreeAnimationTimeline,
  collectTreeAnimationTargets,
  measurePathLength,
  shouldTriggerTreeAnimation,
  TREE_ANIMATION_DESKTOP_MEDIA,
  TREE_ANIMATION_REDUCED_MOTION_MEDIA,
  TREE_ANIMATION_TIMING,
  TREE_ANIMATION_VISIBILITY_THRESHOLD,
  type TreeAnimationState,
} from '../../src/lib/tree-animation'

type MediaChangeHandler = (event: MediaQueryListEvent) => void

function mockMediaQueries(initial: { desktop: boolean; reducedMotion: boolean }) {
  const state: Record<string, boolean> = {
    [TREE_ANIMATION_DESKTOP_MEDIA]: initial.desktop,
    [TREE_ANIMATION_REDUCED_MOTION_MEDIA]: initial.reducedMotion,
  }
  const listenersByQuery = new Map<string, Set<MediaChangeHandler>>()

  const original = Object.getOwnPropertyDescriptor(window, 'matchMedia')

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => {
      let listeners = listenersByQuery.get(query)
      if (!listeners) {
        listeners = new Set<MediaChangeHandler>()
        listenersByQuery.set(query, listeners)
      }
      const queryListeners = listeners
      return {
        media: query,
        get matches() {
          return state[query] ?? false
        },
        onchange: null,
        addEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
          if (type === 'change' && typeof listener === 'function') {
            queryListeners.add(listener)
          }
        }),
        removeEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
          if (type === 'change' && typeof listener === 'function') {
            queryListeners.delete(listener)
          }
        }),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(() => true),
      }
    }),
  })

  return {
    listenerCount(query?: string) {
      if (query) return listenersByQuery.get(query)?.size ?? 0
      let total = 0
      for (const set of listenersByQuery.values()) total += set.size
      return total
    },
    set(query: string, matches: boolean) {
      state[query] = matches
      const event = { matches, media: query } as MediaQueryListEvent
      for (const listener of [...(listenersByQuery.get(query) ?? [])]) {
        listener(event)
      }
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

type MockObserverInstance = {
  readonly callback: IntersectionObserverCallback
  readonly options: IntersectionObserverInit | undefined
  readonly observe: ReturnType<typeof vi.fn<(target: Element) => void>>
  readonly unobserve: ReturnType<typeof vi.fn<(target: Element) => void>>
  readonly disconnect: ReturnType<typeof vi.fn<() => void>>
  readonly observed: Set<Element>
  emit(
    target: Element,
    init: { isIntersecting: boolean; intersectionRatio: number; visibleHeight?: number },
  ): void
}

function mockIntersectionObserver() {
  const instances: MockObserverInstance[] = []
  const original = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver')

  class FakeIntersectionObserver implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = '0px'
    readonly scrollMargin = '0px'
    readonly thresholds: readonly number[]
    private readonly record: MockObserverInstance

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      const thresholdOpt = options?.threshold
      this.thresholds = Array.isArray(thresholdOpt)
        ? thresholdOpt
        : thresholdOpt !== undefined
          ? [thresholdOpt]
          : [0]

      const observed = new Set<Element>()
      const record: MockObserverInstance = {
        callback,
        options,
        observed,
        observe: vi.fn<(target: Element) => void>((el) => {
          observed.add(el)
        }),
        unobserve: vi.fn<(target: Element) => void>((el) => {
          observed.delete(el)
        }),
        disconnect: vi.fn<() => void>(() => {
          observed.clear()
        }),
        emit: (target, init) => {
          if (!observed.has(target)) return
          const height = init.visibleHeight ?? init.intersectionRatio * 800
          const entry = {
            target,
            isIntersecting: init.isIntersecting,
            intersectionRatio: init.intersectionRatio,
            intersectionRect: {
              x: 0,
              y: 0,
              top: 0,
              left: 0,
              right: 1000,
              bottom: height,
              width: 1000,
              height,
              toJSON: () => ({}),
            },
            boundingClientRect: {
              x: 0,
              y: 0,
              top: 0,
              left: 0,
              right: 1000,
              bottom: 800,
              width: 1000,
              height: 800,
              toJSON: () => ({}),
            },
            rootBounds: null,
            time: 0,
          } as unknown as IntersectionObserverEntry
          callback([entry], this)
        },
      }
      this.record = record
      instances.push(record)
    }

    observe(target: Element) {
      this.record.observe(target)
    }

    unobserve(target: Element) {
      this.record.unobserve(target)
    }

    disconnect() {
      this.record.disconnect()
    }

    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }

  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: FakeIntersectionObserver,
  })

  return {
    instances,
    restore() {
      if (original) {
        Object.defineProperty(window, 'IntersectionObserver', original)
      } else {
        Reflect.deleteProperty(window, 'IntersectionObserver')
      }
    },
  }
}

function attachFakeGetTotalLength(svg: SVGSVGElement, length = 240) {
  for (const path of svg.querySelectorAll<SVGPathElement>('path[data-tree-path]')) {
    Object.defineProperty(path, 'getTotalLength', {
      configurable: true,
      value: () => length,
    })
  }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('geometría, tiempos y objetivos de la animación GSAP del árbol (F019)', () => {
  it('mantiene orden narrativo ascendente y duración nominal de 2 a 3 segundos', () => {
    expect(TREE_ANIMATION_VISIBILITY_THRESHOLD).toBe(0.25)
    expect(TREE_ANIMATION_TIMING.strata.start).toBeLessThanOrEqual(
      TREE_ANIMATION_TIMING.raices.tipsStart,
    )
    expect(TREE_ANIMATION_TIMING.raices.tipsStart).toBeLessThan(
      TREE_ANIMATION_TIMING.tronco.columnsStart,
    )
    expect(TREE_ANIMATION_TIMING.tronco.columnsStart).toBeLessThan(
      TREE_ANIMATION_TIMING.ramas.mainStart,
    )
    expect(TREE_ANIMATION_TIMING.ramas.mainStart).toBeLessThan(TREE_ANIMATION_TIMING.frutos.start)
    expect(TREE_ANIMATION_TIMING.frutos.start).toBeLessThan(TREE_ANIMATION_TIMING.nodos.start)
    expect(TREE_ANIMATION_TIMING.nominalDurationSeconds).toBeGreaterThanOrEqual(2)
    expect(TREE_ANIMATION_TIMING.nominalDurationSeconds).toBeLessThanOrEqual(3)
  })

  it('evalúa correctamente el umbral del 25% y el resguardo para viewports muy bajos', () => {
    expect(
      shouldTriggerTreeAnimation(
        { isIntersecting: false, intersectionRatio: 0.5, intersectionRect: { height: 400 } },
        900,
      ),
    ).toBe(false)
    expect(
      shouldTriggerTreeAnimation(
        { isIntersecting: true, intersectionRatio: 0.24, intersectionRect: { height: 210 } },
        900,
      ),
    ).toBe(false)
    expect(
      shouldTriggerTreeAnimation(
        { isIntersecting: true, intersectionRatio: 0.25, intersectionRect: { height: 225 } },
        900,
      ),
    ).toBe(true)
    // Viewport de altura mínima (300px) donde la sección cubre más de la mitad visible
    expect(
      shouldTriggerTreeAnimation(
        { isIntersecting: true, intersectionRatio: 0.18, intersectionRect: { height: 170 } },
        300,
      ),
    ).toBe(true)
  })

  it('recolecta todos los paths estructurales, halos de frutos y anclajes sin omitir ninguno', () => {
    const { container } = render(<NarrativeTree />)
    const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
    const targets = collectTreeAnimationTargets(svg)

    const strataHorizonCount = targets.strataFadeElements.filter(
      (el) => el.tagName.toLowerCase() === 'path',
    ).length
    const totalArtworkPaths =
      targets.strataDrawPaths.length +
      strataHorizonCount +
      targets.rootTipPaths.length +
      targets.rootMainPaths.length +
      targets.rootFeederPaths.length +
      targets.trunkColumnPaths.length +
      targets.trunkSpurPaths.length +
      targets.branchMainPaths.length +
      targets.branchSecondaryPaths.length +
      targets.branchCanopyPaths.length

    expect(totalArtworkPaths).toBe(ALL_TREE_ARTWORK_PATHS.length)
    expect(targets.fruitGroups).toHaveLength(3)
    expect(targets.anchorGroups).toHaveLength(getTreeNodes().length)
  })

  it('construye una timeline GSAP real de ~2–3 s, mide longitudes seguras y limpia estilos al finalizar', () => {
    const { container } = render(<NarrativeTree />)
    const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!

    // En jsdom sin `getTotalLength`, `measurePathLength` devuelve 0 sin lanzar errores.
    const samplePath = svg.querySelector<SVGPathElement>('path[data-tree-path="raiz-primary"]')!
    expect(measurePathLength(samplePath)).toBe(0)

    // Con longitudes reales simuladas, aplica dasharray/dashoffset con buffer de round-cap.
    attachFakeGetTotalLength(svg, 200)
    expect(measurePathLength(samplePath)).toBe(200)

    const onComplete = vi.fn()
    const timeline = buildTreeAnimationTimeline(gsap, svg, onComplete)

    expect(timeline.duration()).toBeGreaterThanOrEqual(2)
    expect(timeline.duration()).toBeLessThanOrEqual(3)

    // Los enlaces `<a>` de los 10 nodos siguen existiendo intactos durante la animación.
    const links = svg.querySelectorAll<SVGAElement>('a[data-tree-node-link]')
    expect(links).toHaveLength(getTreeNodes().length)
    for (const link of links) {
      expect(link.getAttribute('href')).toMatch(/^\/articulos\//)
      expect(link.style.visibility).not.toBe('hidden')
      expect(link.style.pointerEvents).not.toBe('none')
    }

    // Al avanzar al final, `clearProps` deja cero estilos inline sobre el SVG.
    timeline.progress(1)
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(svg.querySelectorAll('[style]')).toHaveLength(0)

    timeline.kill()
  })
})

describe('controlador IntersectionObserver + GSAP y limpieza al desmontar (F019)', () => {
  it('dispara una única timeline al alcanzar 25%, no la repite y no provoca re-renders en React', async () => {
    const media = mockMediaQueries({ desktop: true, reducedMotion: false })
    const io = mockIntersectionObserver()
    const states: TreeAnimationState[] = []
    let capturedTimeline: ReturnType<typeof gsap.timeline> | null = null
    let renders = 0

    try {
      const { container, unmount } = render(
        <Profiler
          id="narrative-tree"
          onRender={() => {
            renders += 1
          }}
        >
          <NarrativeTree />
        </Profiler>,
      )

      const stage = container.querySelector<HTMLElement>('[data-tree-desktop] .tree-stage')!
      const svg = stage.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      attachFakeGetTotalLength(svg, 180)
      await waitFor(() => {
        expect(stage.dataset.treeAnimation).toBe('waiting')
      })
      expect(renders).toBe(1)

      // Montamos un controlador aislado con loader síncrono para inspeccionar transiciones exactas.
      unmount()

      const view = render(<TreeSvg />)
      const standaloneSection = document.createElement('section')
      const standaloneStage = document.createElement('div')
      standaloneSection.appendChild(standaloneStage)
      const standaloneSvg = view.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      attachFakeGetTotalLength(standaloneSvg, 180)

      const wrappedGsap = new Proxy(gsap, {
        get(target, prop, receiver) {
          if (prop === 'timeline') {
            return (...args: Parameters<typeof gsap.timeline>) => {
              capturedTimeline = target.timeline(...args)
              return capturedTimeline
            }
          }
          return Reflect.get(target, prop, receiver) as unknown
        },
      })

      const loadGsap = vi.fn(() => Promise.resolve(wrappedGsap))
      const dispose = attachTreeAnimation({
        section: standaloneSection,
        stage: standaloneStage,
        svg: standaloneSvg,
        loadGsap,
        onStateChange: (next) => states.push(next),
      })

      // Antes de alcanzar el umbral no descarga GSAP para no impactar la carga inicial del hero.
      expect(standaloneStage.dataset.treeAnimation).toBe('waiting')
      expect(standaloneStage.dataset.treeAnimationPlays).toBe('0')
      expect(loadGsap).not.toHaveBeenCalled()
      expect(renders).toBe(1)

      const observer = io.instances[io.instances.length - 1]!
      expect(observer.observe).toHaveBeenCalledWith(standaloneSection)

      // Por debajo de 25% no se activa ni importa GSAP.
      observer.emit(standaloneSection, {
        isIntersecting: true,
        intersectionRatio: 0.15,
        visibleHeight: 120,
      })
      expect(standaloneStage.dataset.treeAnimation).toBe('waiting')
      expect(standaloneStage.dataset.treeAnimationPlays).toBe('0')
      expect(loadGsap).not.toHaveBeenCalled()

      // Al entrar >= 25% importa GSAP, activa la timeline una vez y desconecta el observer.
      observer.emit(standaloneSection, {
        isIntersecting: true,
        intersectionRatio: 0.25,
        visibleHeight: 225,
      })
      expect(observer.disconnect).toHaveBeenCalledTimes(1)
      expect(loadGsap).toHaveBeenCalledTimes(1)

      await waitFor(() => {
        expect(standaloneStage.dataset.treeAnimation).toBe('playing')
      })
      expect(standaloneStage.dataset.treeAnimationPlays).toBe('1')
      expect(capturedTimeline).not.toBeNull()

      // Simular salida y reingreso tras disparar no vuelve a ejecutar nada.
      observer.emit(standaloneSection, {
        isIntersecting: false,
        intersectionRatio: 0,
        visibleHeight: 0,
      })
      observer.emit(standaloneSection, {
        isIntersecting: true,
        intersectionRatio: 0.9,
        visibleHeight: 720,
      })
      expect(standaloneStage.dataset.treeAnimationPlays).toBe('1')

      // Completar la timeline limpia inline styles y pasa a `completed`.
      capturedTimeline!.progress(1)
      expect(standaloneStage.dataset.treeAnimation).toBe('completed')
      expect(standaloneStage.dataset.treeAnimationPlays).toBe('1')
      expect(standaloneSvg.querySelectorAll('[style]')).toHaveLength(0)
      expect(states).toEqual(['waiting', 'playing', 'completed'])

      dispose()
      dispose()
      expect(standaloneStage.dataset.treeAnimation).toBeUndefined()
      expect(standaloneStage.dataset.treeAnimationPlays).toBeUndefined()
    } finally {
      media.restore()
      io.restore()
    }
  })

  it('limpia timeline en curso, observer y media listeners al desmontar sin dejar fugas', async () => {
    const media = mockMediaQueries({ desktop: true, reducedMotion: false })
    const io = mockIntersectionObserver()
    let activeTimeline: ReturnType<typeof gsap.timeline> | null = null

    try {
      const { container } = render(<TreeSvg />)
      const section = document.createElement('section')
      const stage = document.createElement('div')
      section.appendChild(stage)
      const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      attachFakeGetTotalLength(svg, 210)

      const wrappedGsap = new Proxy(gsap, {
        get(target, prop, receiver) {
          if (prop === 'timeline') {
            return (...args: Parameters<typeof gsap.timeline>) => {
              activeTimeline = target.timeline(...args)
              return activeTimeline
            }
          }
          return Reflect.get(target, prop, receiver) as unknown
        },
      })

      const dispose = attachTreeAnimation({
        section,
        stage,
        svg,
        loadGsap: () => Promise.resolve(wrappedGsap),
      })

      await waitFor(() => {
        expect(stage.dataset.treeAnimation).toBe('waiting')
      })

      const observer = io.instances.find((instance) => instance.observed.has(section))
      expect(observer).toBeDefined()
      observer!.emit(section, { isIntersecting: true, intersectionRatio: 0.3, visibleHeight: 260 })
      await waitFor(() => {
        expect(stage.dataset.treeAnimation).toBe('playing')
      })
      expect(activeTimeline).not.toBeNull()

      const killSpy = vi.spyOn(activeTimeline!, 'kill')

      // Desmontar a mitad de la animación revierte estilos, mata la timeline y remueve listeners.
      dispose()

      expect(killSpy).toHaveBeenCalled()
      expect(observer!.disconnect).toHaveBeenCalled()
      expect(stage.dataset.treeAnimation).toBeUndefined()
      expect(stage.dataset.treeAnimationPlays).toBeUndefined()
      expect(svg.querySelectorAll('[style]')).toHaveLength(0)
      expect(media.listenerCount()).toBe(0)
    } finally {
      media.restore()
      io.restore()
    }
  })

  it('respeta prefers-reduced-motion, omite GSAP en mobile y degrada limpiamente si falla la carga', async () => {
    const io = mockIntersectionObserver()

    // 1. Reduced motion: nunca carga GSAP ni oculta el árbol.
    const reducedMedia = mockMediaQueries({ desktop: true, reducedMotion: true })
    try {
      const { container } = render(<TreeSvg />)
      const section = document.createElement('section')
      const stage = document.createElement('div')
      const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const loadGsap = vi.fn(() => Promise.resolve(gsap))

      const dispose = attachTreeAnimation({ section, stage, svg, loadGsap })
      expect(stage.dataset.treeAnimation).toBe('reduced')
      expect(loadGsap).not.toHaveBeenCalled()
      expect(io.instances).toHaveLength(0)
      dispose()
    } finally {
      reducedMedia.restore()
      cleanup()
    }

    // 2. Mobile (< 640px): nunca carga GSAP para el árbol desktop oculto.
    const mobileMedia = mockMediaQueries({ desktop: false, reducedMotion: false })
    try {
      const { container } = render(<TreeSvg />)
      const section = document.createElement('section')
      const stage = document.createElement('div')
      const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const loadGsap = vi.fn(() => Promise.resolve(gsap))

      const dispose = attachTreeAnimation({ section, stage, svg, loadGsap })
      expect(stage.dataset.treeAnimation).toBe('static')
      expect(loadGsap).not.toHaveBeenCalled()
      expect(io.instances).toHaveLength(0)
      dispose()
    } finally {
      mobileMedia.restore()
      cleanup()
    }

    // 3. Fallo en la carga diferida de GSAP: cae a estado estático visible sin errores.
    const desktopMedia = mockMediaQueries({ desktop: true, reducedMotion: false })
    try {
      const { container } = render(<TreeSvg />)
      const section = document.createElement('section')
      const stage = document.createElement('div')
      const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!

      const dispose = attachTreeAnimation({
        section,
        stage,
        svg,
        loadGsap: () => Promise.reject(new Error('network error')),
      })

      expect(stage.dataset.treeAnimation).toBe('waiting')
      const observer = io.instances.find((instance) => instance.observed.has(section))
      expect(observer).toBeDefined()
      observer!.emit(section, { isIntersecting: true, intersectionRatio: 0.3, visibleHeight: 260 })

      await waitFor(() => {
        expect(stage.dataset.treeAnimation).toBe('static')
      })
      dispose()
    } finally {
      desktopMedia.restore()
      io.restore()
    }
  })
})
