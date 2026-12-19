import type { ArticleSection, ArticleVisual } from './content-schema.ts'
import type { ArticleHeading } from './rehype-heading-ids.ts'

/**
 * Helpers editoriales puros para el layout responsive de artículos (F013).
 *
 * Mantienen formato determinista entre SSR/prerender y navegador (UTC explícito
 * en `Intl.DateTimeFormat`), correspondencia sección ↔ visual y etiquetas
 * legibles separadas de los componentes de presentación.
 */

export const ARTICLE_SECTION_LABELS: Record<ArticleSection, string> = {
  raiz: 'Raíces',
  tronco: 'Tronco',
  fruto: 'Frutos',
}

const articleDateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Formatea una fecha calendario ISO (`YYYY-MM-DD`) de forma estable en SSR y cliente. */
export function formatArticleDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return articleDateFormatter.format(date)
}

/** Mapa `sectionId -> ArticleVisual` para vincular visuales con su encabezado MDX. */
export function buildArticleVisualMap(
  visuals: readonly ArticleVisual[],
): ReadonlyMap<string, ArticleVisual> {
  return new Map(visuals.map((visual) => [visual.sectionId, visual]))
}

/**
 * Resuelve el título legible de la sección asociada a un visual usando los
 * encabezados compilados del artículo, con fallback humanizado desde `sectionId`.
 */
export function resolveVisualSectionTitle(
  visual: ArticleVisual,
  headings: readonly ArticleHeading[],
): string {
  const match = headings.find((heading) => heading.id === visual.sectionId)
  if (match) return match.text

  const words = visual.sectionId.split('-').filter(Boolean)
  if (words.length === 0) return visual.sectionId
  const [first = '', ...rest] = words
  return [first.charAt(0).toUpperCase() + first.slice(1), ...rest].join(' ')
}

/** Devuelve el visual inicial por defecto para el panel lateral sin JavaScript. */
export function getInitialArticleVisual(
  visuals: readonly ArticleVisual[],
  activeSectionId?: string,
): ArticleVisual | undefined {
  if (activeSectionId) {
    const matched = visuals.find((visual) => visual.sectionId === activeSectionId)
    if (matched) return matched
  }
  return visuals[0]
}
