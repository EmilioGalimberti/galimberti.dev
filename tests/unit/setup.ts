import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'

// jsdom no implementa `window.scrollTo`: el `<ScrollRestoration />` del shell lo
// llama en cada navegación y solo ensucia stderr. El scroll real se verifica con
// Playwright sobre el build (tests/e2e/shell.spec.ts). El guard deja afuera a los
// archivos con `@vitest-environment node`, donde no existe `window`.
if (typeof window !== 'undefined') {
  window.scrollTo = vi.fn()
}

// Registran los matcheros de jest-dom (.toBeVisible(), .toHaveTextContent()).
// Vitest corre sin globals, así que la limpieza del DOM se hace a mano.
afterEach(() => {
  cleanup()
})
