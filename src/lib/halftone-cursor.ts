/**
 * Seguimiento del puntero para el campo halftone interactivo del hero (F009).
 *
 * Corre fuera del ciclo de render de React: lee eventos de puntero en el
 * contenedor del hero y actualiza únicamente variables CSS inline y el
 * atributo `data-hero-cursor` sobre las capas de semitono, sin `setState`.
 *
 * Modela tres señales físicas en un único bucle `requestAnimationFrame` que se
 * detiene solo al estabilizarse (0 CPU ocioso):
 * 1. Posición e intensidad del foco principal (respuesta ágil al cursor).
 * 2. Estela fluida rezagada que se estira con la velocidad del movimiento.
 * 3. Onda expansiva de semitono al hacer click sobre la escena del hero.
 *
 * Restricciones que impone por construcción:
 * - Solo se activa con `(hover: hover) and (pointer: fine)` y sin
 *   `prefers-reduced-motion: reduce`.
 * - Descarta cualquier evento con `pointerType === 'touch'`, incluso en
 *   equipos híbridos con pantalla táctil y mouse.
 * - Al desmontar o al activarse `prefers-reduced-motion`, cancela el frame,
 *   remueve todos los listeners y devuelve las capas al estado en reposo (D023).
 */

export const HERO_CURSOR_MEDIA =
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export type HeroCursorDynamics = {
  /** Velocidad exponencial de seguimiento de posición (1/s). */
  positionLambda: number
  /** Velocidad exponencial de la estela rezagada (1/s): más lenta para crear cola fluida. */
  trailLambda: number
  /** Velocidad exponencial al entrar el puntero (1/s). */
  enterLambda: number
  /** Velocidad exponencial al salir el puntero (1/s): salida ligeramente más ágil. */
  exitLambda: number
  /** Distancia (px) a la que la estela alcanza intensidad plena al mover rápido. */
  trailStretchPx: number
  /** Duración (s) de la onda expansiva al hacer click. */
  rippleDuration: number
  /** Radio máximo (px) que recorre la onda al hacer click. */
  rippleMaxRadius: number
  /** Ancho radial (px) de la banda de la onda. */
  rippleBandWidth: number
  /** Distancia (px) por debajo de la cual la posición se considera quieta. */
  positionEpsilon: number
  /** Intensidad por debajo de la cual la máscara se considera apagada/estable. */
  strengthEpsilon: number
  /** Tope de paso temporal (s) para evitar saltos tras cambiar de pestaña. */
  maxDt: number
}

export const heroCursorDynamics: HeroCursorDynamics = {
  positionLambda: 20,
  trailLambda: 7.5,
  enterLambda: 16,
  exitLambda: 20,
  trailStretchPx: 70,
  rippleDuration: 0.6,
  rippleMaxRadius: 340,
  rippleBandWidth: 88,
  positionEpsilon: 0.25,
  strengthEpsilon: 0.004,
  maxDt: 0.1,
}

export type HeroCursorState = {
  x: number
  y: number
  targetX: number
  targetY: number
  trailX: number
  trailY: number
  strength: number
  targetStrength: number
  trailStrength: number
  rippleX: number
  rippleY: number
  /** Progreso normalizado de la onda al click (`0..1`; `1` = inactiva). */
  rippleProgress: number
}

/** Estado inicial en reposo, sin foco ni onda activos. */
export function initialHeroCursorState(): HeroCursorState {
  return {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    trailX: 0,
    trailY: 0,
    strength: 0,
    targetStrength: 0,
    trailStrength: 0,
    rippleX: -999,
    rippleY: -999,
    rippleProgress: 1,
  }
}

/** Suavizado exponencial independiente del refresh rate (60/120/144 Hz). */
export function damp(
  current: number,
  target: number,
  lambda: number,
  dtSeconds: number,
  maxDt = heroCursorDynamics.maxDt,
): number {
  const dt = Math.min(Math.max(dtSeconds, 0), maxDt)
  if (dt === 0) return current
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

/** Geometría instantánea de la onda expansiva para un progreso en `[0, 1]`. */
export function heroRippleMetrics(
  progress: number,
  dynamics: HeroCursorDynamics = heroCursorDynamics,
): { outer: number; peak: number; inner: number; strength: number } {
  if (progress >= 1 || progress <= 0) {
    return { outer: 0, peak: 0, inner: 0, strength: 0 }
  }
  // Curva cúbica ease-out para la expansión y decaimiento suave de intensidad.
  const eased = 1 - (1 - progress) ** 3
  const outer = 28 + eased * (dynamics.rippleMaxRadius - 28)
  const inner = Math.max(0, outer - dynamics.rippleBandWidth)
  const peak = inner + (outer - inner) * 0.55
  const strength = Math.sin(progress * Math.PI) ** 0.85 * (1 - progress * 0.35)
  return { outer, peak, inner, strength }
}

/** Avanza un paso del cursor, su estela y la onda de click, e informa si convergió. */
export function stepHeroCursor(
  state: HeroCursorState,
  dtSeconds: number,
  dynamics: HeroCursorDynamics = heroCursorDynamics,
): { next: HeroCursorState; settled: boolean } {
  const dt = Math.min(Math.max(dtSeconds, 0), dynamics.maxDt)
  const lambdaStrength =
    state.targetStrength >= state.strength ? dynamics.enterLambda : dynamics.exitLambda

  let x = damp(state.x, state.targetX, dynamics.positionLambda, dt, dynamics.maxDt)
  let y = damp(state.y, state.targetY, dynamics.positionLambda, dt, dynamics.maxDt)
  let trailX = damp(state.trailX, x, dynamics.trailLambda, dt, dynamics.maxDt)
  let trailY = damp(state.trailY, y, dynamics.trailLambda, dt, dynamics.maxDt)
  let strength = damp(state.strength, state.targetStrength, lambdaStrength, dt, dynamics.maxDt)

  const trailLag = Math.hypot(x - trailX, y - trailY)
  const desiredTrail =
    state.targetStrength > 0 ? Math.min(1, trailLag / dynamics.trailStretchPx) * strength : 0
  let trailStrength = damp(
    state.trailStrength,
    desiredTrail,
    dynamics.exitLambda,
    dt,
    dynamics.maxDt,
  )

  let rippleProgress = state.rippleProgress
  if (rippleProgress < 1) {
    rippleProgress = Math.min(1, rippleProgress + dt / dynamics.rippleDuration)
  }

  const cursorGap = Math.hypot(state.targetX - x, state.targetY - y)
  const trailGap = Math.hypot(x - trailX, y - trailY)
  const strengthGap = Math.abs(state.targetStrength - strength)
  const rippleActive = rippleProgress < 1

  const settled =
    !rippleActive &&
    cursorGap <= dynamics.positionEpsilon &&
    trailGap <= dynamics.positionEpsilon &&
    strengthGap <= dynamics.strengthEpsilon &&
    trailStrength <= dynamics.strengthEpsilon

  if (settled) {
    x = state.targetX
    y = state.targetY
    trailX = x
    trailY = y
    strength = state.targetStrength
    trailStrength = 0
  }

  return {
    next: {
      ...state,
      x,
      y,
      trailX,
      trailY,
      strength,
      trailStrength,
      rippleProgress,
    },
    settled,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

const CURSOR_PROPS = [
  '--hero-cursor-x',
  '--hero-cursor-y',
  '--hero-cursor-strength',
  '--hero-trail-x',
  '--hero-trail-y',
  '--hero-trail-strength',
  '--hero-ripple-x',
  '--hero-ripple-y',
  '--hero-ripple-inner',
  '--hero-ripple-peak',
  '--hero-ripple-outer',
  '--hero-ripple-strength',
] as const

function applyCursorStyles(
  layers: readonly HTMLElement[],
  state: HeroCursorState,
  dynamics: HeroCursorDynamics,
): void {
  const x = `${state.x.toFixed(1)}px`
  const y = `${state.y.toFixed(1)}px`
  const strength = state.strength.toFixed(4)
  const trailX = `${state.trailX.toFixed(1)}px`
  const trailY = `${state.trailY.toFixed(1)}px`
  const trailStrength = state.trailStrength.toFixed(4)
  const ripple = heroRippleMetrics(state.rippleProgress, dynamics)

  for (const layer of layers) {
    if (layer.dataset.heroCursor !== 'active') {
      layer.dataset.heroCursor = 'active'
    }
    layer.style.setProperty('--hero-cursor-x', x)
    layer.style.setProperty('--hero-cursor-y', y)
    layer.style.setProperty('--hero-cursor-strength', strength)
    layer.style.setProperty('--hero-trail-x', trailX)
    layer.style.setProperty('--hero-trail-y', trailY)
    layer.style.setProperty('--hero-trail-strength', trailStrength)
    layer.style.setProperty('--hero-ripple-x', `${state.rippleX.toFixed(1)}px`)
    layer.style.setProperty('--hero-ripple-y', `${state.rippleY.toFixed(1)}px`)
    layer.style.setProperty('--hero-ripple-inner', `${ripple.inner.toFixed(1)}px`)
    layer.style.setProperty('--hero-ripple-peak', `${ripple.peak.toFixed(1)}px`)
    layer.style.setProperty('--hero-ripple-outer', `${ripple.outer.toFixed(1)}px`)
    layer.style.setProperty('--hero-ripple-strength', ripple.strength.toFixed(4))
  }
}

function clearCursorStyles(layers: readonly HTMLElement[]): void {
  for (const layer of layers) {
    delete layer.dataset.heroCursor
    for (const prop of CURSOR_PROPS) {
      layer.style.removeProperty(prop)
    }
  }
}

/**
 * Conecta el campo halftone reactivo sobre un contenedor hero y sus capas.
 * Devuelve una función de limpieza idempotente para `useEffect`.
 */
export function attachHeroCursor(
  container: HTMLElement,
  layers: readonly HTMLElement[],
  dynamics: HeroCursorDynamics = heroCursorDynamics,
): () => void {
  if (
    layers.length === 0 ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return () => {}
  }

  const media = window.matchMedia(HERO_CURSOR_MEDIA)
  let disposed = false
  let attached = false
  let rafId: number | null = null
  let lastTime: number | null = null
  let state = initialHeroCursorState()

  const cancelFrame = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }
    lastTime = null
  }

  const resetVisual = () => {
    cancelFrame()
    state = initialHeroCursorState()
    clearCursorStyles(layers)
  }

  const tick = (now: number) => {
    rafId = null
    if (disposed || !attached) return

    const dtSeconds = lastTime === null ? 1 / 60 : (now - lastTime) / 1000
    lastTime = now

    const { next, settled } = stepHeroCursor(state, dtSeconds, dynamics)
    state = next

    if (settled && state.targetStrength === 0 && state.rippleProgress >= 1) {
      resetVisual()
      return
    }

    applyCursorStyles(layers, state, dynamics)

    if (settled) {
      lastTime = null
      return
    }

    rafId = window.requestAnimationFrame(tick)
  }

  const ensureLoop = () => {
    if (disposed || !attached || rafId !== null) return
    lastTime = null
    rafId = window.requestAnimationFrame(tick)
  }

  const deactivate = () => {
    if (state.targetStrength === 0 && state.strength === 0 && state.rippleProgress >= 1) return
    state = { ...state, targetStrength: 0 }
    ensureLoop()
  }

  const localPoint = (event: PointerEvent): { x: number; y: number } | null => {
    const rect = container.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: clamp(event.clientX - rect.left, 0, rect.width),
      y: clamp(event.clientY - rect.top, 0, rect.height),
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (disposed || !attached) return
    if (event.pointerType === 'touch') {
      deactivate()
      return
    }

    const point = localPoint(event)
    if (!point) return
    const freshEntry = state.strength === 0 && state.targetStrength === 0

    state = {
      ...state,
      x: freshEntry ? point.x : state.x,
      y: freshEntry ? point.y : state.y,
      trailX: freshEntry ? point.x : state.trailX,
      trailY: freshEntry ? point.y : state.trailY,
      targetX: point.x,
      targetY: point.y,
      targetStrength: 1,
    }

    applyCursorStyles(layers, state, dynamics)
    ensureLoop()
  }

  const onPointerDown = (event: PointerEvent) => {
    if (disposed || !attached) return
    if (event.pointerType === 'touch' || event.button !== 0) return
    const target = event.target as HTMLElement | null
    if (target?.closest('a, button, input, textarea, select')) return

    const point = localPoint(event)
    if (!point) return

    state = {
      ...state,
      x: state.strength === 0 ? point.x : state.x,
      y: state.strength === 0 ? point.y : state.y,
      trailX: state.strength === 0 ? point.x : state.trailX,
      trailY: state.strength === 0 ? point.y : state.trailY,
      targetX: point.x,
      targetY: point.y,
      targetStrength: 1,
      rippleX: point.x,
      rippleY: point.y,
      rippleProgress: 0.001,
    }

    applyCursorStyles(layers, state, dynamics)
    ensureLoop()
  }

  const onVisibilityChange = () => {
    if (document.hidden) deactivate()
  }

  const bindListeners = () => {
    if (attached || disposed) return
    attached = true
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerdown', onPointerDown, { passive: true })
    container.addEventListener('pointerleave', deactivate, { passive: true })
    container.addEventListener('pointercancel', deactivate, { passive: true })
    window.addEventListener('blur', deactivate)
    document.addEventListener('visibilitychange', onVisibilityChange)
  }

  const unbindListeners = () => {
    if (!attached) return
    attached = false
    container.removeEventListener('pointermove', onPointerMove)
    container.removeEventListener('pointerdown', onPointerDown)
    container.removeEventListener('pointerleave', deactivate)
    container.removeEventListener('pointercancel', deactivate)
    window.removeEventListener('blur', deactivate)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    resetVisual()
  }

  const onMediaChange = (event: MediaQueryListEvent) => {
    if (disposed) return
    if (event.matches) {
      bindListeners()
    } else {
      unbindListeners()
    }
  }

  media.addEventListener('change', onMediaChange)
  if (media.matches) {
    bindListeners()
  }

  return () => {
    if (disposed) return
    disposed = true
    media.removeEventListener('change', onMediaChange)
    unbindListeners()
    resetVisual()
  }
}
