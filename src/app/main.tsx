import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './router'
import '../styles/index.css'

const container = document.getElementById('root')

if (!container) {
  throw new Error('#root no existe en index.html')
}

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed.length === 0 ? '/' : trimmed
}

const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
)

/**
 * Hidrata únicamente cuando el HTML servido corresponde a la ruta actual
 * (`data-prerender-route` inyectado por `scripts/prerender.mjs`).
 *
 * Si el servidor entregó `404.html` para una URL desconocida o `index.html` por
 * SPA fallback de preview, monta con `createRoot` para evitar advertencias de
 * mismatch de hidratación manteniendo el HTML estático útil sin JavaScript.
 */
const prerenderedRoute = container.dataset.prerenderRoute
const canHydrate =
  container.hasChildNodes() &&
  prerenderedRoute !== undefined &&
  prerenderedRoute === normalizePathname(window.location.pathname)

if (canHydrate) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
