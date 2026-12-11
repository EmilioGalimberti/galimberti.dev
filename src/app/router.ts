import { createBrowserRouter } from 'react-router'
import { routes } from './routes'

/**
 * Router de la aplicación (F004) en data mode de React Router v8.
 *
 * Data mode y no modo framework: mantiene Vite como único plugin de build y deja
 * que F012 elija la librería de prerender. Sin `basename`: el sitio se sirve en
 * la raíz del dominio (docs/CLOUDFLARE.md).
 */
export const router = createBrowserRouter(routes)
