import { defaultValueVisual, type ValueVisualAsset } from '../data/value-visuals.ts'
import type { ArticleSection, ArticleVisual } from './content-schema.ts'
import type { ArticleHeading } from './rehype-heading-ids.ts'

/**
 * Helpers editoriales puros para el layout responsive de artículos (F013).
 *
 * Mantienen formato determinista entre SSR/prerender y navegador (UTC explícito
 * en `Intl.DateTimeFormat`), correspondencia sección ↔ visual y resolución del
 * asset visual de valores separada de los componentes de presentación.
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
 * Resuelve el asset de imagen de un visual de artículo.
 *
 * Si el frontmatter declara `visual.image`, respeta esa ruta verificada y su
 * `alt`; si todavía no declara una imagen propia, usa la pieza de valores por
 * defecto (`defaultValueVisual`) con dimensiones declaradas para evitar CLS.
 */
export function resolveArticleVisualAsset(visual: ArticleVisual): ValueVisualAsset {
  if (visual.image) {
    return {
      src: visual.image,
      width: defaultValueVisual.width,
      height: defaultValueVisual.height,
      alt: visual.alt ?? '',
    }
  }

  return defaultValueVisual
}

/**
 * Selecciona los visuales inline a renderizar en mobile/tablet (`< lg`).
 *
 * Evita repetir la misma imagen varias veces a lo largo de un artículo cuando
 * distintas secciones comparten todavía el visual por defecto; cuando cada
 * sección aporta una imagen distinta, cada una se integra junto a su heading.
 */
export function selectInlineMobileVisuals(
  visuals: readonly ArticleVisual[],
): ReadonlyMap<string, ArticleVisual> {
  const selected = new Map<string, ArticleVisual>()
  const seenSources = new Set<string>()

  for (const visual of visuals) {
    const asset = resolveArticleVisualAsset(visual)
    if (seenSources.has(asset.src)) continue
    seenSources.add(asset.src)
    selected.set(visual.sectionId, visual)
  }

  return selected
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
