import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'
import { getArticleBySlug, getPublishedArticleSlugs } from '../lib/articles'
import { siteTitle } from '../lib/use-document-title'
import { paths } from './paths'
import { routes } from './routes'

/**
 * Entrada SSR para el prerender estático en tiempo de build (F012, D021).
 *
 * Compilada temporalmente por `scripts/prerender.mjs` vía `vite build --ssr` y
 * eliminada al terminar el build: el sitio en `dist/` es 100% estático.
 */

const SITE_ORIGIN = 'https://galimberti.dev'
const HOME_DESCRIPTION =
  'Portafolio de Emilio Andrés Galimberti, estudiante de Ingeniería en Sistemas.'
const NOT_FOUND_DESCRIPTION = 'La página solicitada no existe en galimberti.dev.'

export type PrerenderResult = {
  url: string
  html: string
  status: number
  title: string
  description: string
  hydrationData: {
    loaderData: Record<string, unknown>
    actionData: Record<string, unknown> | null
    errors: Record<string, unknown> | null
  } | null
}

/** Rutas publicables que generan HTML estático en `dist/` (excluye borradores). */
export function getPrerenderRoutes(): readonly string[] {
  return [paths.home, ...getPublishedArticleSlugs().map((slug) => paths.article(slug))]
}

function normalizeRoutePath(url: string): string {
  const pathname = new URL(url, SITE_ORIGIN).pathname
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed.length === 0 ? '/' : trimmed
}

function metadataForRoute(
  pathname: string,
  status: number,
): { title: string; description: string } {
  if (status === 404) {
    return {
      title: siteTitle('Página no encontrada'),
      description: NOT_FOUND_DESCRIPTION,
    }
  }

  if (pathname === '/') {
    return {
      title: siteTitle(),
      description: HOME_DESCRIPTION,
    }
  }

  if (pathname.startsWith(`${paths.articles}/`)) {
    const rawSlug = pathname.slice(paths.articles.length + 1)
    const slug = decodeURIComponent(rawSlug)
    const article = getArticleBySlug(slug)
    if (article) {
      return {
        title: siteTitle(article.frontmatter.title),
        description: article.frontmatter.summary,
      }
    }
  }

  return {
    title: siteTitle('Página no encontrada'),
    description: NOT_FOUND_DESCRIPTION,
  }
}

/**
 * Renderiza una ruta del `routes` compartido a HTML estático usando
 * `createStaticHandler` + `StaticRouterProvider` de React Router v8 y
 * `renderToString` de React 19.
 */
export async function renderRoute(url: string): Promise<PrerenderResult> {
  const normalizedPath = normalizeRoutePath(url)
  const handler = createStaticHandler(routes)
  const request = new Request(new URL(normalizedPath, SITE_ORIGIN))
  const context = await handler.query(request)

  if (context instanceof Response) {
    throw new Error(
      `La ruta "${normalizedPath}" devolvió una Response directa (${context.status}) durante el prerender.`,
    )
  }

  const isWildcard404 = context.matches.at(-1)?.route.path === '*'
  const status = isWildcard404 ? 404 : context.statusCode

  const router = createStaticRouter(handler.dataRoutes, context)
  const html = renderToString(
    <StrictMode>
      <StaticRouterProvider router={router} context={context} hydrate={false} />
    </StrictMode>,
  )

  const { title, description } = metadataForRoute(normalizedPath, status)
  const hydrationData =
    status < 400
      ? {
          loaderData: context.loaderData,
          actionData: context.actionData,
          errors: null,
        }
      : null

  return {
    url: normalizedPath,
    html,
    status,
    title,
    description,
    hydrationData,
  }
}
