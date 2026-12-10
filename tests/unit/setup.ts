import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Registran los matcheros de jest-dom (.toBeVisible(), .toHaveTextContent()).
// Vitest corre sin globals, así que la limpieza del DOM se hace a mano.
afterEach(() => {
  cleanup()
})
