import { data, type LoaderFunctionArgs, type RouteObject } from 'react-router'
import { RootLayout, RouteHydrateFallback } from '../components/layout/RootLayout'
import { getArticleBySlug } from '../lib/articles'
import { Article } from '../pages/Article'
import { Home } from '../pages/Home'
import { NotFound } from '../pages/NotFound'

export type ArticleLoaderData = {
  slug: string | null
}

/**
 * Loader de `/articulos/:slug` (F012): resuelve únicamente artículos publicados
 * del manifiesto MDX validado y responde HTTP 404 para slugs inexistentes o
 * borradores (`published: false`).
 *
 * Devuelve solo datos serializables (`slug`) mediante `data()` de React Router
 * v8 para que `StaticRouterProvider` y `createBrowserRouter` puedan hidratar
 * sin intentar serializar el componente MDX.
 */
export function articleLoader({ params }: LoaderFunctionArgs) {
  const slug = params.slug
  const article = slug ? getArticleBySlug(slug) : undefined

  if (!article) {
    return data<ArticleLoaderData>({ slug: null }, { status: 404 })
  }

  return { slug: article.slug } satisfies ArticleLoaderData
}

/**
 * Tabla de rutas (F004 + F012): home, `/articulos/:slug` y fallback 404.
 *
 * Se exporta como `RouteObject[]` para compartir la misma definición entre
 * `createBrowserRouter` (cliente) y `createStaticHandler` + `StaticRouterProvider`
 * (prerender estático en `src/app/entry-server.tsx`).
 */
export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    HydrateFallback: RouteHydrateFallback,
    children: [
      { index: true, Component: Home },
      {
        path: 'articulos/:slug',
        loader: articleLoader,
        Component: Article,
      },
      { path: '*', Component: NotFound },
    ],
  },
]
