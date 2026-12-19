import { defaultValueVisual, type ValueVisualAsset } from '../data/value-visuals.ts'
import type { ArticleSection, ArticleVisual } from './content-schema.ts'
import type { ArticleHeading } from './rehype-heading-ids.ts'

/**
 * Helpers editoriales puros para el layout de artículos en dos bloques (F013, D022).
 *
 * Mantienen formato determinista entre SSR/prerender y navegador (UTC explícito
 * en `Intl.DateTimeFormat`), numeración del índice, correspondencia sección ↔
 * visual y resolución del asset de valores separada de los componentes UI.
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

/** Formatea la posición del índice numerado en dos dígitos (`01`, `02`, …). */
export function formatTocIndex(index: number): string {
  return String(index + 1).padStart(2, '0')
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
export function resolveArticleVisualAsset(visual?: ArticleVisual): ValueVisualAsset {
  if (visual?.image) {
    return {
      src: visual.image,
      width: defaultValueVisual.width,
      height: defaultValueVisual.height,
      alt: visual.alt ?? '',
    }
  }

  return defaultValueVisual
}

export type SelectInlineMobileVisualsOptions = {
  /** Ruta ya mostrada en la portada para evitar duplicarla justo debajo en mobile. */
  excludeSource?: string
}

/**
 * Selecciona los visuales inline adicionales a integrar junto a secciones en
 * mobile/tablet (`< lg`).
 *
 * Deduplica por ruta resuelta y puede excluir el asset ya presentado en la
 * portada (`ArticleHero`) para no repetir dos veces la misma imagen; cuando un
 * artículo declara imágenes propias distintas por sección, cada una se integra
 * junto a su encabezado.
 */
export function selectInlineMobileVisuals(
  visuals: readonly ArticleVisual[],
  options: SelectInlineMobileVisualsOptions = {},
): ReadonlyMap<string, ArticleVisual> {
  const selected = new Map<string, ArticleVisual>()
  const seenSources = new Set<string>()
  if (options.excludeSource) {
    seenSources.add(options.excludeSource)
  }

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

/** Devuelve el visual activo (o el primero por defecto sin JavaScript). */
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
