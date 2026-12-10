import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Pruebas unitarias/de integración con jsdom. Los E2E pertenecen a Playwright.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/unit/setup.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
})
