/**
 * Seguimiento del puntero para la máscara radial del semitono (F009).
 *
 * Corre fuera del ciclo de render de React: lee eventos de puntero en el
 * contenedor del hero y actualiza únicamente variables CSS inline y el
 * atributo `data-hero-cursor` sobre las capas de semitono (elementos hoja sin
 * hijos, para no propagar recálculo de estilos al resto del DOM).
 *
 * Restricciones que impone por construcción:
 * - Solo se activa con `(hover: hover) and (pointer: fine)` y sin
 *   `prefers-reduced-motion: reduce`.
 * - Descarta cualquier evento con `pointerType === 'touch'`, incluso en
 *   equipos híbridos con pantalla táctil y mouse.
 * - La interpolación es independiente de la tasa de refresco y detiene su
 *   `requestAnimationFrame` en cuanto converge: 0 CPU ocioso.
 * - Al desmontar o al activarse `prefers-reduced-motion`, cancela el frame,
 *   remueve todos los listeners y devuelve las capas al estado estático F008.
 */

export const HERO_CURSOR_MEDIA =
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export type HeroCursorDynamics = {
  /** Velocidad exponencial de seguimiento de posición (1/s). */
  positionLambda: number
  /** Velocidad exponencial al entrar el puntero (1/s). */
  enterLambda: number
  /** Velocidad exponencial al salir el puntero (1/s): salida ligeramente más ágil. */
  exitLambda: number
  /** Distancia (px) por debajo de la cual la posición se considera quieta. */
  positionEpsilon: number
  /** Intensidad por debajo de la cual la máscara se considera apagada/estable. */
  strengthEpsilon: number
  /** Tope de paso temporal (s) para evitar saltos tras cambiar de pestaña. */
  maxDt: number
}

export const heroCursorDynamics: HeroCursorDynamics = {
  positionLambda: 18,
  enterLambda: 14,
  exitLambda: 20,
  positionEpsilon: 0.25,
  strengthEpsilon: 0.004,
  maxDt: 0.1,
}

export type HeroCursorState = {
  x: number
  y: number
  targetX: number
  targetY: number
  strength: number
  targetStrength: number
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

/** Avanza un paso de la máscara radial e informa si ya convergió al destino. */
export function stepHeroCursor(
  state: HeroCursorState,
  dtSeconds: number,
  dynamics: HeroCursorDynamics = heroCursorDynamics,
): { next: HeroCursorState; settled: boolean } {
  const lambdaStrength =
    state.targetStrength >= state.strength ? dynamics.enterLambda : dynamics.exitLambda

  let x = damp(state.x, state.targetX, dynamics.positionLambda, dtSeconds, dynamics.maxDt)
  let y = damp(state.y, state.targetY, dynamics.positionLambda, dtSeconds, dynamics.maxDt)
  let strength = damp(
    state.strength,
    state.targetStrength,
    lambdaStrength,
    dtSeconds,
    dynamics.maxDt,
  )

  const distance = Math.hypot(state.targetX - x, state.targetY - y)
  const strengthGap = Math.abs(state.targetStrength - strength)
  const settled = distance <= dynamics.positionEpsilon && strengthGap <= dynamics.strengthEpsilon

  if (settled) {
    x = state.targetX
    y = state.targetY
    strength = state.targetStrength
  }

  return {
    next: {
      ...state,
      x,
      y,
      strength,
    },
    settled,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function applyCursorStyles(layers: readonly HTMLElement[], state: HeroCursorState): void {
  const x = `${state.x.toFixed(1)}px`
  const y = `${state.y.toFixed(1)}px`
  const strength = state.strength.toFixed(4)

  for (const layer of layers) {
    if (layer.dataset.heroCursor !== 'active') {
      layer.dataset.heroCursor = 'active'
    }
    layer.style.setProperty('--hero-cursor-x', x)
    layer.style.setProperty('--hero-cursor-y', y)
    layer.style.setProperty('--hero-cursor-strength', strength)
  }
}

function clearCursorStyles(layers: readonly HTMLElement[]): void {
  for (const layer of layers) {
    delete layer.dataset.heroCursor
    layer.style.removeProperty('--hero-cursor-x')
    layer.style.removeProperty('--hero-cursor-y')
    layer.style.removeProperty('--hero-cursor-strength')
  }
}

/**
 * Conecta la máscara radial reactiva sobre un contenedor hero y sus capas de
 * semitono. Devuelve una función de limpieza idempotente para `useEffect`.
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

  let state: HeroCursorState = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    strength: 0,
    targetStrength: 0,
  }

  const cancelFrame = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }
    lastTime = null
  }

  const resetVisual = () => {
    cancelFrame()
    state = { x: 0, y: 0, targetX: 0, targetY: 0, strength: 0, targetStrength: 0 }
    clearCursorStyles(layers)
  }

  const tick = (now: number) => {
    rafId = null
    if (disposed || !attached) return

    const dtSeconds = lastTime === null ? 1 / 60 : (now - lastTime) / 1000
    lastTime = now

    const { next, settled } = stepHeroCursor(state, dtSeconds, dynamics)
    state = next

    if (settled && state.targetStrength === 0) {
      resetVisual()
      return
    }

    applyCursorStyles(layers, state)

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
    if (state.targetStrength === 0 && state.strength === 0) return
    state = { ...state, targetStrength: 0 }
    ensureLoop()
  }

  const onPointerMove = (event: PointerEvent) => {
    if (disposed || !attached) return
    if (event.pointerType === 'touch') {
      deactivate()
      return
    }

    const rect = container.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const targetX = clamp(event.clientX - rect.left, 0, rect.width)
    const targetY = clamp(event.clientY - rect.top, 0, rect.height)
    const freshEntry = state.strength === 0 && state.targetStrength === 0

    state = {
      x: freshEntry ? targetX : state.x,
      y: freshEntry ? targetY : state.y,
      targetX,
      targetY,
      strength: state.strength,
      targetStrength: 1,
    }

    applyCursorStyles(layers, state)
    ensureLoop()
  }

  const onVisibilityChange = () => {
    if (document.hidden) deactivate()
  }

  const bindListeners = () => {
    if (attached || disposed) return
    attached = true
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerleave', deactivate, { passive: true })
    container.addEventListener('pointercancel', deactivate, { passive: true })
    window.addEventListener('blur', deactivate)
    document.addEventListener('visibilitychange', onVisibilityChange)
  }

  const unbindListeners = () => {
    if (!attached) return
    attached = false
    container.removeEventListener('pointermove', onPointerMove)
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
