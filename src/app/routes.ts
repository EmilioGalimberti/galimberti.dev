import type { RouteObject } from 'react-router'
import { RootLayout } from '../components/layout/RootLayout'
import { Article } from '../pages/Article'
import { Home } from '../pages/Home'
import { NotFound } from '../pages/NotFound'

/**
 * Tabla de rutas (F004), la que describe docs/ARCHITECTURE.md:
 * home, `/articulos/:slug` y un splat que resuelve el fallback 404.
 *
 * Se exporta como `RouteObject[]` y no como JSX: F012 necesita este mismo array
 * para prerenderizar (`createStaticHandler` + `StaticRouter`) sin duplicar la
 * definición de rutas.
 */
export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    children: [
      { index: true, Component: Home },
      { path: 'articulos/:slug', Component: Article },
      { path: '*', Component: NotFound },
    ],
  },
]
