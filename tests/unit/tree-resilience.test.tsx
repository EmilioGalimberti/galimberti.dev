import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { gsap } from 'gsap'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { NarrativeTree } from '../../src/components/tree/NarrativeTree'
import { TreeSvg } from '../../src/components/tree/TreeSvg'
import { getTree, getTreeNodes } from '../../src/lib/tree'
import {
  attachTreeAnimation,
  TREE_ANIMATION_DESKTOP_MEDIA,
  TREE_ANIMATION_REDUCED_MOTION_MEDIA,
  type GsapInstance,
  type TreeAnimationState,
} from '../../src/lib/tree-animation'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

type MediaChangeHandler = (event: MediaQueryListEvent) => void

function mockMediaQueries(
  initial: { desktop: boolean; reducedMotion: boolean },
  options?: { legacyOnly?: boolean },
) {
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

      if (options?.legacyOnly) {
        return {
          media: query,
          get matches() {
            return state[query] ?? false
          },
          onchange: null,
          addListener: vi.fn((listener: MediaChangeHandler | null) => {
            if (typeof listener === 'function') queryListeners.add(listener)
          }),
          removeListener: vi.fn((listener: MediaChangeHandler | null) => {
            if (typeof listener === 'function') queryListeners.delete(listener)
          }),
          dispatchEvent: vi.fn(() => true),
        }
      }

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
  readonly observe: ReturnType<typeof vi.fn<(target: Element) => void>>
  readonly disconnect: ReturnType<typeof vi.fn<() => void>>
  readonly observed: Set<Element>
  emit(
    target: Element,
    init: { isIntersecting: boolean; intersectionRatio: number; visibleHeight?: number },
  ): void
}

function mockIntersectionObserver(options?: { throwOnConstruct?: boolean }) {
  const instances: MockObserverInstance[] = []
  const original = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver')

  class FakeIntersectionObserver implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = '0px'
    readonly scrollMargin = '0px'
    readonly thresholds: readonly number[]
    private readonly record: MockObserverInstance

    constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) {
      if (options?.throwOnConstruct) {
        throw new Error('IntersectionObserver unavailable')
      }
      const thresholdOpt = init?.threshold
      this.thresholds = Array.isArray(thresholdOpt)
        ? thresholdOpt
        : thresholdOpt !== undefined
          ? [thresholdOpt]
          : [0]

      const observed = new Set<Element>()
      const record: MockObserverInstance = {
        observed,
        observe: vi.fn<(target: Element) => void>((el) => {
          observed.add(el)
        }),
        disconnect: vi.fn<() => void>(() => {
          observed.clear()
        }),
        emit: (target, sample) => {
          if (!observed.has(target)) return
          const height = sample.visibleHeight ?? sample.intersectionRatio * 800
          const entry = {
            target,
            isIntersecting: sample.isIntersecting,
            intersectionRatio: sample.intersectionRatio,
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
      this.record.observed.delete(target)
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
    activeObservedCount() {
      return instances.reduce((total, item) => total + item.observed.size, 0)
    },
    restore() {
      if (original) {
        Object.defineProperty(window, 'IntersectionObserver', original)
      } else {
        Reflect.deleteProperty(window, 'IntersectionObserver')
      }
    },
  }
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

function attachFakeGetTotalLength(svg: SVGSVGElement, length = 220) {
  for (const pathEl of svg.querySelectorAll<SVGPathElement>('path[data-tree-path]')) {
    Object.defineProperty(pathEl, 'getTotalLength', {
      configurable: true,
      value: () => length,
    })
  }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('resiliencia y reduced motion del árbol (F020)', () => {
  it('maneja cambios dinámicos a prefers-reduced-motion en espera, durante la carga y a mitad de la timeline', async () => {
    const media = mockMediaQueries({ desktop: true, reducedMotion: false })
    const io = mockIntersectionObserver()

    try {
      // Caso 1: activar reduced motion mientras todavía está esperando el 25%.
      const view1 = render(<TreeSvg />)
      const section1 = document.createElement('section')
      const stage1 = document.createElement('div')
      section1.appendChild(stage1)
      const svg1 = view1.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const loadGsap1 = vi.fn(() => Promise.resolve(gsap))

      const dispose1 = attachTreeAnimation({
        section: section1,
        stage: stage1,
        svg: svg1,
        loadGsap: loadGsap1,
      })

      expect(stage1.dataset.treeAnimation).toBe('waiting')
      expect(io.activeObservedCount()).toBe(1)

      media.set(TREE_ANIMATION_REDUCED_MOTION_MEDIA, true)
      expect(stage1.dataset.treeAnimation).toBe('reduced')
      expect(loadGsap1).not.toHaveBeenCalled()
      expect(io.activeObservedCount()).toBe(0)
      dispose1()
      view1.unmount()

      // Caso 2: activar reduced motion en plena reproducción GSAP.
      media.set(TREE_ANIMATION_REDUCED_MOTION_MEDIA, false)
      const view2 = render(<TreeSvg />)
      const section2 = document.createElement('section')
      const stage2 = document.createElement('div')
      section2.appendChild(stage2)
      const svg2 = view2.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      attachFakeGetTotalLength(svg2, 200)

      let createdTimeline: ReturnType<typeof gsap.timeline> | null = null
      const wrappedGsap = new Proxy(gsap, {
        get(target, prop, receiver) {
          if (prop === 'timeline') {
            return (...args: Parameters<typeof gsap.timeline>) => {
              createdTimeline = target.timeline(...args)
              return createdTimeline
            }
          }
          return Reflect.get(target, prop, receiver) as unknown
        },
      })

      const dispose2 = attachTreeAnimation({
        section: section2,
        stage: stage2,
        svg: svg2,
        loadGsap: () => Promise.resolve(wrappedGsap),
      })

      const observer2 = io.instances.find((item) => item.observed.has(section2))
      expect(observer2).toBeDefined()
      observer2!.emit(section2, {
        isIntersecting: true,
        intersectionRatio: 0.3,
        visibleHeight: 260,
      })

      await waitFor(() => {
        expect(stage2.dataset.treeAnimation).toBe('playing')
      })
      expect(createdTimeline).not.toBeNull()
      const killSpy = vi.spyOn(createdTimeline!, 'kill')

      media.set(TREE_ANIMATION_REDUCED_MOTION_MEDIA, true)
      expect(stage2.dataset.treeAnimation).toBe('reduced')
      expect(killSpy).toHaveBeenCalled()
      expect(svg2.querySelectorAll('[style]')).toHaveLength(0)

      // Desactivar reduced motion después de asentarse NO reinicia la secuencia.
      media.set(TREE_ANIMATION_REDUCED_MOTION_MEDIA, false)
      expect(stage2.dataset.treeAnimation).toBe('reduced')

      dispose2()
      expect(media.listenerCount()).toBe(0)
    } finally {
      media.restore()
      io.restore()
    }
  })

  it('degrada a árbol estático visible ante fallos síncronos, módulos inválidos, timeouts y errores de GSAP/Observer', async () => {
    const media = mockMediaQueries({ desktop: true, reducedMotion: false })
    const io = mockIntersectionObserver()

    try {
      // 1. Excepción síncrona dentro de loadGsap
      const v1 = render(<TreeSvg />)
      const s1 = document.createElement('section')
      const st1 = document.createElement('div')
      const svg1 = v1.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const d1 = attachTreeAnimation({
        section: s1,
        stage: st1,
        svg: svg1,
        loadGsap: () => {
          throw new Error('sync loader crash')
        },
      })
      io.instances
        .find((i) => i.observed.has(s1))
        ?.emit(s1, { isIntersecting: true, intersectionRatio: 0.35 })
      await waitFor(() => {
        expect(st1.dataset.treeAnimation).toBe('static')
      })
      expect(st1.dataset.treeAnimationPlays).toBe('0')
      d1()
      v1.unmount()

      // 2. Módulo GSAP malformado sin timeline/context
      const v2 = render(<TreeSvg />)
      const s2 = document.createElement('section')
      const st2 = document.createElement('div')
      const svg2 = v2.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const d2 = attachTreeAnimation({
        section: s2,
        stage: st2,
        svg: svg2,
        loadGsap: () => Promise.resolve({} as GsapInstance),
      })
      io.instances
        .find((i) => i.observed.has(s2))
        ?.emit(s2, { isIntersecting: true, intersectionRatio: 0.35 })
      await waitFor(() => {
        expect(st2.dataset.treeAnimation).toBe('static')
      })
      expect(st2.dataset.treeAnimationPlays).toBe('0')
      d2()
      v2.unmount()

      // 3. Carga colgada supera `loadTimeoutMs`: revela el árbol e ignora resolución tardía
      const lateGsap = createDeferred<GsapInstance>()
      const v3 = render(<TreeSvg />)
      const s3 = document.createElement('section')
      const st3 = document.createElement('div')
      const svg3 = v3.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const states3: TreeAnimationState[] = []
      const d3 = attachTreeAnimation({
        section: s3,
        stage: st3,
        svg: svg3,
        loadTimeoutMs: 30,
        loadGsap: () => lateGsap.promise,
        onStateChange: (next) => states3.push(next),
      })
      io.instances
        .find((i) => i.observed.has(s3))
        ?.emit(s3, { isIntersecting: true, intersectionRatio: 0.35 })
      await waitFor(() => {
        expect(st3.dataset.treeAnimation).toBe('static')
      })
      expect(st3.dataset.treeAnimationPlays).toBe('0')

      // Resolver tarde no debe reiniciar ni ocultar el árbol ya visible
      lateGsap.resolve(gsap)
      await new Promise((resolve) => setTimeout(resolve, 25))
      expect(st3.dataset.treeAnimation).toBe('static')
      expect(states3).toEqual(['waiting', 'static'])
      d3()
      v3.unmount()

      // 4. Error dentro de gsap.context después de mutar estilos parciales en un path
      const v4 = render(<TreeSvg />)
      const s4 = document.createElement('section')
      const st4 = document.createElement('div')
      const svg4 = v4.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const failingGsap = new Proxy(gsap, {
        get(target, prop, receiver) {
          if (prop === 'context') {
            return () => {
              const firstPath = svg4.querySelector<SVGPathElement>('path[data-tree-path]')
              if (firstPath) firstPath.style.opacity = '0'
              throw new Error('gsap context failure')
            }
          }
          return Reflect.get(target, prop, receiver) as unknown
        },
      })
      const d4 = attachTreeAnimation({
        section: s4,
        stage: st4,
        svg: svg4,
        loadGsap: () => Promise.resolve(failingGsap),
      })
      io.instances
        .find((i) => i.observed.has(s4))
        ?.emit(s4, { isIntersecting: true, intersectionRatio: 0.35 })
      await waitFor(() => {
        expect(st4.dataset.treeAnimation).toBe('static')
      })
      expect(st4.dataset.treeAnimationPlays).toBe('0')
      expect(svg4.querySelectorAll('[style]')).toHaveLength(0)
      d4()
      v4.unmount()

      // 5. Desmontaje mientras loadGsap todavía está pendiente ignora la resolución posterior
      const lateAfterUnmount = createDeferred<GsapInstance>()
      const v5 = render(<TreeSvg />)
      const s5 = document.createElement('section')
      const st5 = document.createElement('div')
      const svg5 = v5.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const timelineSpy = vi.spyOn(gsap, 'timeline')
      const d5 = attachTreeAnimation({
        section: s5,
        stage: st5,
        svg: svg5,
        loadGsap: () => lateAfterUnmount.promise,
      })
      io.instances
        .find((i) => i.observed.has(s5))
        ?.emit(s5, { isIntersecting: true, intersectionRatio: 0.35 })
      d5()
      lateAfterUnmount.resolve(gsap)
      await new Promise((resolve) => setTimeout(resolve, 25))
      expect(timelineSpy).not.toHaveBeenCalled()
      expect(st5.dataset.treeAnimation).toBeUndefined()
      v5.unmount()

      // 6. Error al desmontar (`timeline.kill()` / `context.revert()` lanzan) no impide limpiar estilos ni listeners
      const vTeardown = render(<TreeSvg />)
      const sTeardown = document.createElement('section')
      const stTeardown = document.createElement('div')
      const svgTeardown = vTeardown.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      attachFakeGetTotalLength(svgTeardown, 180)
      const throwingTeardownGsap = new Proxy(gsap, {
        get(target, prop, receiver) {
          if (prop === 'context') {
            return (fn: () => void, scope?: Element) => {
              const ctx = target.context(fn, scope)
              return Object.assign(ctx, {
                revert: () => {
                  throw new Error('revert error')
                },
              })
            }
          }
          return Reflect.get(target, prop, receiver) as unknown
        },
      })
      const dTeardown = attachTreeAnimation({
        section: sTeardown,
        stage: stTeardown,
        svg: svgTeardown,
        loadGsap: () => Promise.resolve(throwingTeardownGsap),
      })
      io.instances
        .find((i) => i.observed.has(sTeardown))
        ?.emit(sTeardown, { isIntersecting: true, intersectionRatio: 0.35 })
      await waitFor(() => {
        expect(stTeardown.dataset.treeAnimation).toBe('playing')
      })
      expect(() => dTeardown()).not.toThrow()
      expect(stTeardown.dataset.treeAnimation).toBeUndefined()
      expect(svgTeardown.querySelectorAll('[style]')).toHaveLength(0)
      expect(media.listenerCount()).toBe(0)
      vTeardown.unmount()
    } finally {
      media.restore()
      io.restore()
    }

    // 6. IntersectionObserver que falla al construirse degrada inmediatamente a static
    const media2 = mockMediaQueries({ desktop: true, reducedMotion: false })
    const brokenIo = mockIntersectionObserver({ throwOnConstruct: true })
    try {
      const v6 = render(<TreeSvg />)
      const s6 = document.createElement('section')
      const st6 = document.createElement('div')
      const svg6 = v6.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const d6 = attachTreeAnimation({ section: s6, stage: st6, svg: svg6 })
      expect(st6.dataset.treeAnimation).toBe('static')
      d6()
      expect(media2.listenerCount()).toBe(0)
    } finally {
      media2.restore()
      brokenIo.restore()
    }

    // 7. MediaQueryList legacy (`addListener` / `removeListener`) se suscribe y limpia sin errores
    const legacyMedia = mockMediaQueries(
      { desktop: true, reducedMotion: true },
      { legacyOnly: true },
    )
    try {
      const v7 = render(<TreeSvg />)
      const s7 = document.createElement('section')
      const st7 = document.createElement('div')
      const svg7 = v7.container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!
      const d7 = attachTreeAnimation({ section: s7, stage: st7, svg: svg7 })
      expect(st7.dataset.treeAnimation).toBe('reduced')
      expect(legacyMedia.listenerCount()).toBe(2)
      d7()
      expect(legacyMedia.listenerCount()).toBe(0)
    } finally {
      legacyMedia.restore()
    }
  })

  it('mantiene enlaces operativos antes y durante la navegación repetida sin dejar observers ni listeners activos', async () => {
    const media = mockMediaQueries({ desktop: true, reducedMotion: false })
    const io = mockIntersectionObserver()

    try {
      const router = createMemoryRouter(routes, { initialEntries: [paths.home] })
      const { container, unmount } = render(<RouterProvider router={router} />)

      const [firstNode, secondNode] = getTreeNodes()
      expect(firstNode).toBeDefined()
      expect(secondNode).toBeDefined()
      if (!firstNode || !secondNode) return

      // Ciclo 1: antes de alcanzar el 25% (`waiting`), los 10 enlaces ya existen y navegan.
      const stage1 = container.querySelector<HTMLElement>('[data-tree-desktop] .tree-stage')!
      await waitFor(() => {
        expect(stage1.dataset.treeAnimation).toBe('waiting')
      })
      expect(io.activeObservedCount()).toBe(1)
      expect(container.querySelectorAll('a[data-tree-node-link]')).toHaveLength(
        getTreeNodes().length,
      )

      const firstLink = container.querySelector<SVGAElement>(
        `a[data-tree-node-link="${firstNode.id}"]`,
      )!
      fireEvent.click(firstLink, { button: 0 })

      await waitFor(() => {
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(firstNode.title)
      })
      // Al salir de home no quedan observers ni listeners de media del árbol.
      expect(io.activeObservedCount()).toBe(0)
      expect(media.listenerCount(TREE_ANIMATION_DESKTOP_MEDIA)).toBe(0)

      // Ciclo 2: volver a home, disparar la secuencia y salir a otro artículo.
      fireEvent.click(screen.getByRole('link', { name: 'Volver a la home' }))
      await waitFor(() => {
        expect(container.querySelector('[data-tree-desktop] .tree-stage')).not.toBeNull()
      })

      const section2 = container.querySelector<HTMLElement>('section[data-narrative-tree]')!
      const observer2 = io.instances.find((item) => item.observed.has(section2))
      expect(observer2).toBeDefined()
      observer2!.emit(section2, { isIntersecting: true, intersectionRatio: 0.35 })

      const secondLink = container.querySelector<SVGAElement>(
        `a[data-tree-node-link="${secondNode.id}"]`,
      )!
      fireEvent.click(secondLink, { button: 0 })

      await waitFor(() => {
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(secondNode.title)
      })
      expect(io.activeObservedCount()).toBe(0)
      expect(media.listenerCount(TREE_ANIMATION_DESKTOP_MEDIA)).toBe(0)

      unmount()
      expect(media.listenerCount()).toBe(0)
    } finally {
      media.restore()
      io.restore()
    }
  })

  it('comunica raíces, tronco y frutos mediante grupos semánticos, formas geométricas distintas y etiquetas sin depender del color', () => {
    const tree = getTree()
    const { container } = render(<NarrativeTree tree={tree} />)
    const svg = container.querySelector<SVGSVGElement>('svg[data-tree-svg]')!

    // 1. Tres grupos semánticos explícitos dentro de la capa de anclajes.
    const groups = Array.from(svg.querySelectorAll<SVGGElement>('[data-tree-anchor-group]'))
    expect(groups.map((g) => g.getAttribute('data-tree-anchor-group'))).toEqual([
      'raiz',
      'tronco',
      'fruto',
    ])
    for (const section of tree.sections) {
      const group = svg.querySelector<SVGGElement>(`[data-tree-anchor-group="${section.section}"]`)
      expect(group).not.toBeNull()
      expect(group?.getAttribute('role')).toBe('group')
      expect(group?.getAttribute('aria-label')).toContain(section.label)
      expect(group?.getAttribute('aria-label')).toContain(section.headline)
    }

    // 2. Tres geometrías distintas por sección (rombo en raíces, doble anillo en tronco, halo orbital en frutos).
    const raizAnchor = svg.querySelector('[data-tree-anchor][data-tree-section="raiz"]')!
    const troncoAnchor = svg.querySelector('[data-tree-anchor][data-tree-section="tronco"]')!
    const frutoAnchor = svg.querySelector('[data-tree-anchor][data-tree-section="fruto"]')!

    expect(raizAnchor.querySelector('path.tree-anchor-raiz-frame')).not.toBeNull()
    expect(troncoAnchor.querySelector('circle.tree-anchor-tronco-outer')).not.toBeNull()
    expect(troncoAnchor.querySelector('circle.tree-anchor-tronco-inner')).not.toBeNull()
    expect(frutoAnchor.querySelector('circle.tree-anchor-fruto-outer')).not.toBeNull()
    expect(svg.querySelectorAll('[data-tree-fruit] .tree-fruit-orbit')).toHaveLength(3)

    // 3. El preview flotante incluye también el glifo geométrico junto al nombre de la sección.
    const firstFruitLink = svg.querySelector<SVGAElement>('a[data-tree-node-link="fruto-agenda"]')!
    fireEvent.focus(firstFruitLink)
    const preview = screen.getByRole('tooltip')
    expect(preview.querySelector('.tree-preview__section svg')).not.toBeNull()
    expect(preview).toHaveTextContent('Frutos')

    // 4. CSS de reduced motion y forced-colors completo sin literales de color.
    const css = readFileSync(path.join(ROOT_DIR, 'src/styles/tree.css'), 'utf8')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('.tree-node-link:hover .tree-node-marker')
    expect(css).toContain('@media (forced-colors: active)')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/\brgba?\s*\(/)
  })
})
