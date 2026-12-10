/**
 * Rutas del sitio (F004): única fuente de los destinos internos.
 *
 * Nada arma paths con plantillas sueltas; así el shell y los tests pueden
 * comprobar que cada `href` apunta a una ruta declarada en `routes.ts`
 * (criterio "no anchors muertos"). F022 agregará los anchors de la home y
 * F012 los slugs reales, con datos en `src/data/`.
 */
export const articlesPath = '/articulos'

export const paths = {
  home: '/',
  articles: articlesPath,
  article: (slug: string) => `${articlesPath}/${encodeURIComponent(slug)}`,
} as const

/** Path de la ruta de artículo a partir de `useParams()`, sin inventar slugs. */
export function articlePathFromParams(slug: string | undefined): string {
  return slug ? paths.article(slug) : paths.home
}
