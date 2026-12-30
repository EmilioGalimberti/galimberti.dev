import type { gsap as GsapType } from 'gsap'

/**
 * Controlador de la animación GSAP automática de una sola vez del árbol narrativo
 * (F019 + F020, D004, `docs/TREE.md`, `docs/ACCESSIBILITY.md`).
 *
 * Responsabilidades estrictamente separadas del contenido editorial y del arte SVG:
 * - Solo se activa en desktop/tablet (`>= 640px`), cuando no hay
 *   `prefers-reduced-motion: reduce` y `IntersectionObserver` está disponible.
 * - Carga el núcleo de `gsap` de forma diferida (`import('gsap')`) con tiempo
 *   límite acotado para no bloquear el Hero/LCP ni dejar el árbol oculto si el
 *   chunk falla o se cuelga en red.
 * - Observa la sección del árbol (~25% visible) y dispara una única timeline de
 *   ~2,58 s en orden narrativo: raíces → tronco → ramas → frutos → nodos.
 * - No usa ScrollTrigger, scrub ni pinning: el scroll permanece 100% libre y la
 *   secuencia no se repite al subir o bajar.
 * - Al completar, activar reduced motion en vivo, fallar GSAP o desmontar,
 *   desconecta el observer, cancela temporizadores, remueve listeners y limpia
 *   estilos inline residuales sin lanzar errores ni dejar fugas.
 */

export type GsapInstance = typeof GsapType
export type GsapTimeline = ReturnType<GsapInstance['timeline']>
export type GsapContext = ReturnType<GsapInstance['context']>

export const TREE_ANIMATION_DESKTOP_MEDIA = '(min-width: 640px)'
export const TREE_ANIMATION_REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)'
export const TREE_ANIMATION_VISIBILITY_THRESHOLD = 0.25
export const TREE_ANIMATION_OBSERVER_THRESHOLDS = [0, 0.1, 0.25, 0.5] as const
export const TREE_ANIMATION_LOAD_TIMEOUT_MS = 4_000

export type TreeAnimationState = 'waiting' | 'playing' | 'completed' | 'reduced' | 'static'

export const TREE_ANIMATION_TIMING = {
  strata: {
    start: 0.0,
    drawDuration: 0.36,
    drawStagger: 0.03,
    fadeStart: 0.02,
    fadeDuration: 0.42,
    fadeStagger: 0.03,
  },
  raices: {
    tipsStart: 0.08,
    tipsDuration: 0.3,
    tipsStagger: 0.03,
    mainStart: 0.24,
    mainDuration: 0.46,
    mainStagger: 0.04,
    feedersStart: 0.32,
    feedersDuration: 0.36,
    feedersStagger: 0.05,
  },
  tronco: {
    columnsStart: 0.64,
    columnsDuration: 0.64,
    columnsStagger: 0.03,
    spursStart: 0.78,
    spursDuration: 0.28,
    spursStagger: 0.1,
  },
  ramas: {
    mainStart: 1.24,
    mainDuration: 0.46,
    mainStagger: 0.05,
    secondaryStart: 1.46,
    secondaryDuration: 0.34,
    secondaryStagger: 0.03,
    canopyStart: 1.46,
    canopyDuration: 0.44,
  },
  frutos: {
    start: 1.72,
    stagger: 0.07,
    bodyDuration: 0.36,
    orbitDuration: 0.4,
    calyxOffset: 0.08,
    calyxDuration: 0.24,
  },
  nodos: {
    start: 1.98,
    stagger: 0.035,
    markerDuration: 0.28,
    captionOffset: 0.04,
    captionDuration: 0.24,
  },
  /** Duración de referencia de la secuencia completa para 10 nodos (~2,58 s). */
  nominalDurationSeconds: 2.58,
} as const

export type TreeAnimationTargets = {
  readonly strataDrawPaths: readonly SVGPathElement[]
  readonly strataFadeElements: readonly SVGElement[]
  readonly rootTipPaths: readonly SVGPathElement[]
  readonly rootMainPaths: readonly SVGPathElement[]
  readonly rootFeederPaths: readonly SVGPathElement[]
  readonly trunkColumnPaths: readonly SVGPathElement[]
  readonly trunkSpurPaths: readonly SVGPathElement[]
  readonly branchMainPaths: readonly SVGPathElement[]
  readonly branchSecondaryPaths: readonly SVGPathElement[]
  readonly branchCanopyPaths: readonly SVGPathElement[]
  readonly fruitGroups: readonly SVGGElement[]
  readonly anchorGroups: readonly SVGGElement[]
}

export type IntersectionTriggerSample = {
  readonly isIntersecting: boolean
  readonly intersectionRatio: number
  readonly intersectionRect: { readonly height: number }
}

export type AttachTreeAnimationOptions = {
  readonly section: HTMLElement
  readonly stage: HTMLElement
  readonly svg: SVGSVGElement
  readonly threshold?: number
  readonly loadTimeoutMs?: number
  readonly loadGsap?: () => Promise<GsapInstance>
  readonly onStateChange?: (state: TreeAnimationState) => void
}

/**
 * Mide la longitud total de un `<path>` SVG de forma segura.
 * Devuelve `0` en entornos sin motor geométrico SVG (p. ej. jsdom).
 */
export function measurePathLength(path: SVGPathElement): number {
  if (typeof path.getTotalLength !== 'function') {
    return 0
  }
  try {
    const length = path.getTotalLength()
    return Number.isFinite(length) && length > 0 ? Math.ceil(length) : 0
  } catch {
    return 0
  }
}

/**
 * Decide si una entrada de `IntersectionObserver` cumple el umbral (~25%) para
 * disparar la secuencia. Incluye un resguardo para viewports muy bajos donde el
 * 25% de la sección podría exceder la mitad de la altura visible.
 */
export function shouldTriggerTreeAnimation(
  entry: IntersectionTriggerSample,
  viewportHeight: number,
  threshold: number = TREE_ANIMATION_VISIBILITY_THRESHOLD,
): boolean {
  if (!entry.isIntersecting) return false
  if (entry.intersectionRatio >= threshold) return true
  return viewportHeight > 0 && entry.intersectionRect.height >= viewportHeight * 0.5
}

/**
 * Calcula si la sección ya supera el umbral de visibilidad en el momento actual
 * (por ejemplo al restaurar scroll o en monitores muy altos).
 */
export function isSectionAlreadyInTriggerRange(
  section: HTMLElement,
  viewportHeight: number,
  threshold: number = TREE_ANIMATION_VISIBILITY_THRESHOLD,
): boolean {
  if (viewportHeight <= 0) return false
  const rect = section.getBoundingClientRect()
  if (rect.height <= 0 || rect.width <= 0) return false
  const visibleHeight = Math.max(0, Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0))
  if (visibleHeight <= 0) return false
  const ratio = visibleHeight / rect.height
  return ratio >= threshold || visibleHeight >= viewportHeight * 0.5
}

/**
 * Recolecta las capas del árbol SVG respetando los contratos `data-tree-layer`
 * y `data-tree-path` de F016, sin tocar enlaces `<a>` ni áreas táctiles.
 */
export function collectTreeAnimationTargets(svg: SVGSVGElement): TreeAnimationTargets {
  const queryPaths = (selector: string): SVGPathElement[] =>
    Array.from(svg.querySelectorAll<SVGPathElement>(selector))

  return {
    strataDrawPaths: queryPaths(
      '[data-tree-layer="strata"] path[data-tree-path="strata-guide"], [data-tree-layer="strata"] path[data-tree-path="strata-axis"]',
    ),
    strataFadeElements: Array.from(
      svg.querySelectorAll<SVGElement>(
        '[data-tree-layer="strata"] path[data-tree-path="strata-horizon"], [data-tree-layer="strata"] .tree-diagram-label',
      ),
    ),
    rootTipPaths: queryPaths(
      '[data-tree-layer="raices"] path[data-tree-path="raiz-secondary"][data-tree-node-id]',
    ),
    rootMainPaths: queryPaths(
      '[data-tree-layer="raices"] path[data-tree-path="raiz-primary"], [data-tree-layer="raices"] path[data-tree-path="raiz-spine"]',
    ),
    rootFeederPaths: queryPaths(
      '[data-tree-layer="raices"] path[data-tree-path="raiz-secondary"]:not([data-tree-node-id])',
    ),
    trunkColumnPaths: queryPaths(
      '[data-tree-layer="tronco"] path[data-tree-path="tronco-contour"], [data-tree-layer="tronco"] path[data-tree-path="tronco-spine"]',
    ),
    trunkSpurPaths: queryPaths('[data-tree-layer="tronco"] path[data-tree-path="tronco-spur"]'),
    branchMainPaths: queryPaths(
      '[data-tree-layer="ramas"] path[data-tree-path="rama-primary"], [data-tree-layer="ramas"] path[data-tree-path="rama-spine"]',
    ),
    branchSecondaryPaths: queryPaths(
      '[data-tree-layer="ramas"] path[data-tree-path="rama-secondary"]',
    ),
    branchCanopyPaths: queryPaths('[data-tree-layer="ramas"] path[data-tree-path="rama-canopy"]'),
    fruitGroups: Array.from(
      svg.querySelectorAll<SVGGElement>('[data-tree-layer="frutos"] [data-tree-fruit]'),
    ),
    anchorGroups: Array.from(
      svg.querySelectorAll<SVGGElement>('[data-tree-layer="anclajes"] [data-tree-anchor]'),
    ),
  }
}

type StrokeRevealConfig = {
  readonly start: number
  readonly duration: number
  readonly stagger: number
  readonly ease: string
}

function addStrokeReveal(
  gsapInstance: GsapInstance,
  timeline: GsapTimeline,
  paths: readonly SVGPathElement[],
  config: StrokeRevealConfig,
): void {
  paths.forEach((path, index) => {
    const startAt = config.start + index * config.stagger
    const length = measurePathLength(path)

    if (length > 0) {
      // Buffer +4 / gap +8 evita el punto residual de `stroke-linecap: round` antes del trazo.
      const dash = length + 4
      const gap = length + 8
      gsapInstance.set(path, {
        strokeDasharray: `${dash} ${gap}`,
        strokeDashoffset: dash,
        opacity: 0,
      })

      timeline.to(
        path,
        {
          opacity: 1,
          duration: 0.04,
          ease: 'none',
        },
        startAt,
      )
      timeline.to(
        path,
        {
          strokeDashoffset: 0,
          duration: config.duration,
          ease: config.ease,
          clearProps: 'all',
        },
        startAt,
      )
      return
    }

    timeline.fromTo(
      path,
      { opacity: 0 },
      {
        opacity: 1,
        duration: config.duration,
        ease: config.ease,
        clearProps: 'all',
      },
      startAt,
    )
  })
}

function clearAnimatedSvgInlineStyles(
  svg: SVGSVGElement,
  targets: TreeAnimationTargets = collectTreeAnimationTargets(svg),
): void {
  const animatedElements: SVGElement[] = [
    ...targets.strataDrawPaths,
    ...targets.strataFadeElements,
    ...targets.rootTipPaths,
    ...targets.rootMainPaths,
    ...targets.rootFeederPaths,
    ...targets.trunkColumnPaths,
    ...targets.trunkSpurPaths,
    ...targets.branchMainPaths,
    ...targets.branchSecondaryPaths,
    ...targets.branchCanopyPaths,
  ]

  for (const group of targets.fruitGroups) {
    animatedElements.push(...group.querySelectorAll<SVGElement>('*'))
  }

  for (const anchor of targets.anchorGroups) {
    const marker = anchor.querySelector<SVGElement>('.tree-node-marker')
    const caption = anchor.querySelector<SVGElement>('.tree-node-caption')
    if (marker) animatedElements.push(marker)
    if (caption) animatedElements.push(caption)
  }

  for (const element of animatedElements) {
    element.removeAttribute('style')
    element.removeAttribute('data-svg-origin')
    element.removeAttribute('transform')
  }
}

/**
 * Construye la timeline única de crecimiento ascendente del árbol:
 * estratos → raíces → tronco → ramas → frutos → nodos (~2,58 s).
 */
export function buildTreeAnimationTimeline(
  gsapInstance: GsapInstance,
  svg: SVGSVGElement,
  onComplete?: () => void,
): GsapTimeline {
  const targets = collectTreeAnimationTargets(svg)
  const timeline = gsapInstance.timeline({
    defaults: { overwrite: 'auto' },
    onComplete: () => {
      clearAnimatedSvgInlineStyles(svg, targets)
      onComplete?.()
    },
  })

  // 0. Guías discretas de plano arquitectónico (preserva `stroke-dasharray` en el horizonte)
  addStrokeReveal(gsapInstance, timeline, targets.strataDrawPaths, {
    start: TREE_ANIMATION_TIMING.strata.start,
    duration: TREE_ANIMATION_TIMING.strata.drawDuration,
    stagger: TREE_ANIMATION_TIMING.strata.drawStagger,
    ease: 'power2.out',
  })

  if (targets.strataFadeElements.length > 0) {
    timeline.fromTo(
      targets.strataFadeElements,
      { opacity: 0 },
      {
        opacity: 1,
        duration: TREE_ANIMATION_TIMING.strata.fadeDuration,
        stagger: TREE_ANIMATION_TIMING.strata.fadeStagger,
        ease: 'power2.out',
        clearProps: 'all',
      },
      TREE_ANIMATION_TIMING.strata.fadeStart,
    )
  }

  // 1. Raíces: desde las puntas exteriores hacia el cuello del tronco
  addStrokeReveal(gsapInstance, timeline, targets.rootTipPaths, {
    start: TREE_ANIMATION_TIMING.raices.tipsStart,
    duration: TREE_ANIMATION_TIMING.raices.tipsDuration,
    stagger: TREE_ANIMATION_TIMING.raices.tipsStagger,
    ease: 'power2.out',
  })
  addStrokeReveal(gsapInstance, timeline, targets.rootMainPaths, {
    start: TREE_ANIMATION_TIMING.raices.mainStart,
    duration: TREE_ANIMATION_TIMING.raices.mainDuration,
    stagger: TREE_ANIMATION_TIMING.raices.mainStagger,
    ease: 'power2.out',
  })
  addStrokeReveal(gsapInstance, timeline, targets.rootFeederPaths, {
    start: TREE_ANIMATION_TIMING.raices.feedersStart,
    duration: TREE_ANIMATION_TIMING.raices.feedersDuration,
    stagger: TREE_ANIMATION_TIMING.raices.feedersStagger,
    ease: 'power2.out',
  })

  // 2. Tronco: fibras continuas ascendentes y brotes sincronizados por altura
  addStrokeReveal(gsapInstance, timeline, targets.trunkColumnPaths, {
    start: TREE_ANIMATION_TIMING.tronco.columnsStart,
    duration: TREE_ANIMATION_TIMING.tronco.columnsDuration,
    stagger: TREE_ANIMATION_TIMING.tronco.columnsStagger,
    ease: 'power2.inOut',
  })
  addStrokeReveal(gsapInstance, timeline, targets.trunkSpurPaths, {
    start: TREE_ANIMATION_TIMING.tronco.spursStart,
    duration: TREE_ANIMATION_TIMING.tronco.spursDuration,
    stagger: TREE_ANIMATION_TIMING.tronco.spursStagger,
    ease: 'power2.out',
  })

  // 3. Ramas: expansión hacia la copa y arco punteado sutil
  addStrokeReveal(gsapInstance, timeline, targets.branchMainPaths, {
    start: TREE_ANIMATION_TIMING.ramas.mainStart,
    duration: TREE_ANIMATION_TIMING.ramas.mainDuration,
    stagger: TREE_ANIMATION_TIMING.ramas.mainStagger,
    ease: 'power2.out',
  })
  addStrokeReveal(gsapInstance, timeline, targets.branchSecondaryPaths, {
    start: TREE_ANIMATION_TIMING.ramas.secondaryStart,
    duration: TREE_ANIMATION_TIMING.ramas.secondaryDuration,
    stagger: TREE_ANIMATION_TIMING.ramas.secondaryStagger,
    ease: 'power2.out',
  })
  if (targets.branchCanopyPaths.length > 0) {
    timeline.fromTo(
      targets.branchCanopyPaths,
      { opacity: 0 },
      {
        opacity: 1,
        duration: TREE_ANIMATION_TIMING.ramas.canopyDuration,
        ease: 'power2.out',
        clearProps: 'all',
      },
      TREE_ANIMATION_TIMING.ramas.canopyStart,
    )
  }

  // 4. Frutos: halos centrados localmente en (0, 0) sin alterar el `translate(x y)` del grupo
  targets.fruitGroups.forEach((group, index) => {
    const startAt =
      TREE_ANIMATION_TIMING.frutos.start + index * TREE_ANIMATION_TIMING.frutos.stagger
    const bodyParts = group.querySelectorAll<SVGElement>('.tree-fruit-disc, .tree-fruit-ring')
    const orbit = group.querySelector<SVGElement>('.tree-fruit-orbit')
    const calyx = group.querySelector<SVGElement>('.tree-fruit-calyx')

    if (bodyParts.length > 0) {
      timeline.fromTo(
        bodyParts,
        { opacity: 0, scale: 0.86, transformOrigin: '50% 50%' },
        {
          opacity: 1,
          scale: 1,
          duration: TREE_ANIMATION_TIMING.frutos.bodyDuration,
          ease: 'power3.out',
          clearProps: 'all',
        },
        startAt,
      )
    }

    if (orbit) {
      timeline.fromTo(
        orbit,
        { opacity: 0, scale: 0.92, rotation: -12, transformOrigin: '50% 50%' },
        {
          opacity: 1,
          scale: 1,
          rotation: 0,
          duration: TREE_ANIMATION_TIMING.frutos.orbitDuration,
          ease: 'power2.out',
          clearProps: 'all',
        },
        startAt + 0.03,
      )
    }

    if (calyx) {
      timeline.fromTo(
        calyx,
        { opacity: 0 },
        {
          opacity: 1,
          duration: TREE_ANIMATION_TIMING.frutos.calyxDuration,
          ease: 'power2.out',
          clearProps: 'all',
        },
        startAt + TREE_ANIMATION_TIMING.frutos.calyxOffset,
      )
    }
  })

  // 5. Nodos: entrada en orden narrativo (raíces → tronco → frutos) sin deshabilitar enlaces
  targets.anchorGroups.forEach((anchor, index) => {
    const startAt = TREE_ANIMATION_TIMING.nodos.start + index * TREE_ANIMATION_TIMING.nodos.stagger
    const marker = anchor.querySelector<SVGElement>('.tree-node-marker')
    const caption = anchor.querySelector<SVGElement>('.tree-node-caption')

    if (marker) {
      timeline.fromTo(
        marker,
        { opacity: 0, scale: 0.86, transformOrigin: '50% 50%' },
        {
          opacity: 1,
          scale: 1,
          duration: TREE_ANIMATION_TIMING.nodos.markerDuration,
          ease: 'power3.out',
          clearProps: 'all',
        },
        startAt,
      )
    }

    if (caption) {
      timeline.fromTo(
        caption,
        { opacity: 0 },
        {
          opacity: 1,
          duration: TREE_ANIMATION_TIMING.nodos.captionDuration,
          ease: 'power2.out',
          clearProps: 'all',
        },
        startAt + TREE_ANIMATION_TIMING.nodos.captionOffset,
      )
    }
  })

  return timeline
}

const defaultLoadGsap = (): Promise<GsapInstance> => import('gsap').then((module) => module.gsap)

type MediaChangeListener = (event: MediaQueryListEvent) => void

function isValidGsapInstance(candidate: unknown): candidate is GsapInstance {
  if (!candidate || typeof candidate !== 'object') return false
  const maybe = candidate as Partial<GsapInstance>
  return (
    typeof maybe.timeline === 'function' &&
    typeof maybe.context === 'function' &&
    typeof maybe.set === 'function'
  )
}

function addMediaQueryListener(media: MediaQueryList, listener: MediaChangeListener): void {
  try {
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', listener)
    } else if (typeof media.addListener === 'function') {
      media.addListener(listener)
    }
  } catch {
    // Entornos con polyfills parciales siguen funcionando con el valor inicial de `matches`.
  }
}

function removeMediaQueryListener(media: MediaQueryList, listener: MediaChangeListener): void {
  try {
    if (typeof media.removeEventListener === 'function') {
      media.removeEventListener('change', listener)
    } else if (typeof media.removeListener === 'function') {
      media.removeListener(listener)
    }
  } catch {
    // Ignorar errores de limpieza en entornos con polyfills parciales.
  }
}

/**
 * Conecta la observación por `IntersectionObserver` y la timeline GSAP de una
 * sola ejecución sobre el árbol narrativo. Devuelve una función de limpieza
 * idempotente para `useEffect`.
 */
export function attachTreeAnimation({
  section,
  stage,
  svg,
  threshold = TREE_ANIMATION_VISIBILITY_THRESHOLD,
  loadTimeoutMs = TREE_ANIMATION_LOAD_TIMEOUT_MS,
  loadGsap = defaultLoadGsap,
  onStateChange,
}: AttachTreeAnimationOptions): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    stage.dataset.treeAnimation = 'static'
    onStateChange?.('static')
    return () => {
      delete stage.dataset.treeAnimation
      delete stage.dataset.treeAnimationPlays
    }
  }

  let reducedMotionMedia: MediaQueryList
  let desktopMedia: MediaQueryList
  try {
    reducedMotionMedia = window.matchMedia(TREE_ANIMATION_REDUCED_MOTION_MEDIA)
    desktopMedia = window.matchMedia(TREE_ANIMATION_DESKTOP_MEDIA)
  } catch {
    stage.dataset.treeAnimation = 'static'
    onStateChange?.('static')
    return () => {
      delete stage.dataset.treeAnimation
      delete stage.dataset.treeAnimationPlays
    }
  }

  let disposed = false
  let hasPlayed = false
  let hasMutatedSvg = false
  let playCount = 0
  let observer: IntersectionObserver | null = null
  let gsapContext: GsapContext | null = null
  let activeTimeline: GsapTimeline | null = null
  let loadedGsap: GsapInstance | null = null
  let loadingPromise: Promise<GsapInstance | null> | null = null
  let loadTimer: number | null = null

  const clearLoadTimeout = () => {
    if (loadTimer !== null) {
      window.clearTimeout(loadTimer)
      loadTimer = null
    }
  }

  const setState = (next: TreeAnimationState) => {
    if (disposed) return
    stage.dataset.treeAnimation = next
    onStateChange?.(next)
  }

  const disconnectObserver = () => {
    if (observer) {
      try {
        observer.disconnect()
      } catch {
        // Ignorar errores de limpieza de observer al desmontar.
      }
      observer = null
    }
  }

  const killAnimation = (revert: boolean) => {
    const timeline = activeTimeline
    const context = gsapContext
    const shouldClearStyles = revert && (hasMutatedSvg || timeline !== null || context !== null)

    activeTimeline = null
    gsapContext = null

    if (timeline) {
      try {
        timeline.kill()
      } catch {
        // Ignorar errores al detener timeline durante desmontaje o recuperación.
      }
    }
    if (context) {
      try {
        if (revert) {
          context.revert()
        } else {
          context.kill()
        }
      } catch {
        // Ignorar errores al revertir contexto; limpiamos estilos inline a continuación.
      }
    }
    if (shouldClearStyles) {
      hasMutatedSvg = false
      clearAnimatedSvgInlineStyles(svg)
    }
  }

  const settleStatic = (state: 'completed' | 'reduced' | 'static') => {
    clearLoadTimeout()
    disconnectObserver()
    killAnimation(true)
    setState(state)
  }

  const ensureGsap = (): Promise<GsapInstance | null> => {
    if (loadedGsap) return Promise.resolve(loadedGsap)
    if (!loadingPromise) {
      loadingPromise = new Promise<GsapInstance | null>((resolve) => {
        let settled = false
        const finish = (instance: GsapInstance | null) => {
          if (settled) return
          settled = true
          clearLoadTimeout()
          if (instance) {
            loadedGsap = instance
          }
          resolve(instance)
        }

        if (Number.isFinite(loadTimeoutMs) && loadTimeoutMs > 0) {
          loadTimer = window.setTimeout(() => {
            finish(null)
          }, loadTimeoutMs)
        }

        try {
          Promise.resolve(loadGsap()).then(
            (instance) => finish(isValidGsapInstance(instance) ? instance : null),
            () => finish(null),
          )
        } catch {
          finish(null)
        }
      })
    }
    return loadingPromise
  }

  const triggerOnce = () => {
    if (disposed || hasPlayed) return
    hasPlayed = true
    disconnectObserver()

    void ensureGsap().then((gsapInstance) => {
      if (disposed) return

      if (reducedMotionMedia.matches) {
        settleStatic('reduced')
        return
      }

      if (!desktopMedia.matches) {
        settleStatic('completed')
        return
      }

      if (!gsapInstance) {
        settleStatic('static')
        return
      }

      let completedSync = false
      let createdTimeline: GsapTimeline | null = null
      hasMutatedSvg = true

      try {
        gsapContext = gsapInstance.context(() => {
          createdTimeline = buildTreeAnimationTimeline(gsapInstance, svg, () => {
            completedSync = true
            if (disposed) return
            activeTimeline = null
            hasMutatedSvg = false
            if (gsapContext) {
              // Cada tween ya limpió sus estilos inline con `clearProps`; `kill()` libera
              // referencias sin rebobinar la timeline al estado inicial.
              try {
                gsapContext.kill()
              } catch {
                // Ignorar errores al liberar referencias tras completar.
              }
              gsapContext = null
            }
            setState('completed')
          })
        }, stage)

        if (!createdTimeline) {
          settleStatic('static')
          return
        }

        playCount += 1
        stage.dataset.treeAnimationPlays = String(playCount)

        if (completedSync) {
          activeTimeline = null
          hasMutatedSvg = false
          if (gsapContext) {
            try {
              gsapContext.kill()
            } catch {
              // Ignorar errores al liberar referencias tras completar.
            }
            gsapContext = null
          }
          setState('completed')
          return
        }

        activeTimeline = createdTimeline
        setState('playing')
      } catch {
        settleStatic('static')
      }
    })
  }

  const armDesktopObserver = () => {
    if (disposed || hasPlayed) return

    if (reducedMotionMedia.matches) {
      settleStatic('reduced')
      return
    }

    if (!desktopMedia.matches) {
      settleStatic('static')
      return
    }

    if (typeof window.IntersectionObserver !== 'function') {
      settleStatic('static')
      return
    }

    stage.dataset.treeAnimationPlays = String(playCount)
    setState('waiting')

    if (isSectionAlreadyInTriggerRange(section, window.innerHeight, threshold)) {
      triggerOnce()
      return
    }

    const thresholds = Array.from(new Set([...TREE_ANIMATION_OBSERVER_THRESHOLDS, threshold])).sort(
      (a, b) => a - b,
    )

    try {
      observer = new window.IntersectionObserver(
        (entries) => {
          if (disposed || hasPlayed) return
          const match = entries.find((entry) => entry.target === section) ?? entries[0]
          if (!match) return
          if (shouldTriggerTreeAnimation(match, window.innerHeight, threshold)) {
            triggerOnce()
          }
        },
        { threshold: thresholds },
      )
      observer.observe(section)
    } catch {
      settleStatic('static')
    }
  }

  const onReducedMotionChange = (event: MediaQueryListEvent) => {
    if (disposed) return
    if (event.matches) {
      hasPlayed = true
      settleStatic('reduced')
    } else if (!hasPlayed && desktopMedia.matches) {
      armDesktopObserver()
    }
  }

  const onDesktopChange = (event: MediaQueryListEvent) => {
    if (disposed) return
    if (!event.matches) {
      if (activeTimeline) {
        hasPlayed = true
        settleStatic('completed')
      } else {
        settleStatic('static')
      }
      return
    }

    if (reducedMotionMedia.matches) {
      settleStatic('reduced')
    } else if (hasPlayed) {
      setState('completed')
    } else {
      armDesktopObserver()
    }
  }

  addMediaQueryListener(reducedMotionMedia, onReducedMotionChange)
  addMediaQueryListener(desktopMedia, onDesktopChange)

  armDesktopObserver()

  return () => {
    if (disposed) return
    disposed = true
    clearLoadTimeout()
    removeMediaQueryListener(reducedMotionMedia, onReducedMotionChange)
    removeMediaQueryListener(desktopMedia, onDesktopChange)
    disconnectObserver()
    killAnimation(true)
    delete stage.dataset.treeAnimation
    delete stage.dataset.treeAnimationPlays
  }
}
