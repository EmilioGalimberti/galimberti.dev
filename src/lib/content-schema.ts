import { z } from 'zod'

/**
 * Esquema único de contenido para artículos MDX y sus visuales (F011).
 *
 * Fuente de verdad compartida entre:
 * - El validador CLI (`npm run validate:content`).
 * - El plugin de build de Vite (`vite.config.ts`), que frena el build ante
 *   errores o duplicados.
 * - El loader de artículos en tiempo de ejecución (`src/lib/articles.ts`).
 * - La auditoría de fixtures de prototipo (`src/lib/prototype-content.ts`).
 *
 * No importa APIs de Node (`node:*`) para seguir siendo utilizable tanto en
 * navegador/bundle como en scripts de Node 22.
 */

export const ARTICLE_SECTIONS = ['raiz', 'tronco', 'fruto'] as const
export type ArticleSection = (typeof ARTICLE_SECTIONS)[number]

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const SAFE_LOCAL_ASSET_RE = /^\/(?!\/)(?!.*\.\.).+$/

function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false

  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

/** Normaliza texto para comparar duplicación exacta ignorando tildes, puntuación y mayúsculas. */
export function normalizeComparisonText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Convierte un encabezado Markdown/HTML a un `sectionId` estable en kebab-case ASCII. */
export function slugifyHeading(heading: string): string {
  return heading
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
}

/** Extrae los IDs de todos los encabezados `##` y `###` del cuerpo MDX. */
export function extractHeadingIds(body: string): string[] {
  const ids: string[] = []
  let inCodeFence = false

  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence
      continue
    }
    if (inCodeFence) continue

    const match = /^#{2,3}\s+(.+?)\s*$/.exec(line)
    if (!match) continue
    const rawHeading = match[1]
    if (!rawHeading) continue
    const id = slugifyHeading(rawHeading)
    if (id.length > 0) ids.push(id)
  }

  return ids
}

/** Extrae el nombre base sin extensión `.mdx`/`.md` a partir de una ruta. */
export function fileSlugFromPath(sourcePath: string): string {
  const normalized = sourcePath.replace(/\\/g, '/')
  const base = normalized.slice(normalized.lastIndexOf('/') + 1)
  return base.replace(/\.mdx?$/i, '')
}

export const articleSectionSchema = z.enum(ARTICLE_SECTIONS, {
  error: `section debe ser uno de: ${ARTICLE_SECTIONS.join(', ')}.`,
})

export const articleVisualSchema = z
  .object({
    sectionId: z.string({ error: 'sectionId debe ser un texto.' }).trim().regex(SLUG_RE, {
      error: 'sectionId debe usar kebab-case ASCII (por ejemplo "contexto-y-problema").',
    }),
    caption: z.string({ error: 'caption debe ser un texto.' }).trim().min(15, {
      error: 'Cada visual debe aportar una frase o reflexión clara (mínimo 15 caracteres).',
    }),
    image: z
      .string({ error: 'image debe ser una ruta de texto.' })
      .trim()
      .regex(SAFE_LOCAL_ASSET_RE, {
        error: 'image debe ser una ruta local absoluta que comience con "/" y sin "..".',
      })
      .optional(),
    alt: z.string({ error: 'alt debe ser un texto.' }).trim().optional(),
  })
  .strict()
  .superRefine((visual, ctx) => {
    if (visual.image !== undefined && (!visual.alt || visual.alt.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['alt'],
        message: 'Toda imagen declarada en visuals requiere texto alternativo (alt).',
      })
    }
  })

export const articleFrontmatterSchema = z
  .object({
    title: z
      .string({ error: 'title es obligatorio y debe ser un texto.' })
      .trim()
      .min(1, { error: 'title no puede estar vacío.' }),
    slug: z.string({ error: 'slug es obligatorio y debe ser un texto.' }).trim().regex(SLUG_RE, {
      error: 'slug debe usar kebab-case ASCII (minúsculas, números y guiones).',
    }),
    summary: z
      .string({ error: 'summary es obligatorio y debe ser un texto.' })
      .trim()
      .min(40, {
        error: 'summary debe tener al menos 40 caracteres para previews legibles.',
      })
      .max(220, {
        error: 'summary no debe superar los 220 caracteres para previews legibles.',
      }),
    section: articleSectionSchema,
    date: z
      .string({ error: 'date es obligatorio y debe ser un texto YYYY-MM-DD.' })
      .trim()
      .refine(isValidIsoCalendarDate, {
        error: 'date debe ser una fecha calendario válida con formato YYYY-MM-DD.',
      }),
    tags: z
      .array(
        z
          .string({ error: 'Cada tag debe ser un texto.' })
          .trim()
          .min(1, { error: 'tags no puede contener etiquetas vacías.' }),
        { error: 'tags debe ser un array de strings.' },
      )
      .min(1, { error: 'tags debe incluir al menos una etiqueta.' })
      .superRefine((tags, ctx) => {
        const seenTags = new Set<string>()
        tags.forEach((tag, index) => {
          const normalizedTag = tag.toLowerCase()
          if (seenTags.has(normalizedTag)) {
            ctx.addIssue({
              code: 'custom',
              path: [index],
              message: `Etiqueta duplicada en tags: "${tag}".`,
            })
          } else {
            seenTags.add(normalizedTag)
          }
        })
      }),
    published: z.boolean({ error: 'published es obligatorio y debe ser booleano (true/false).' }),
    isPlaceholder: z.boolean({
      error: 'isPlaceholder es obligatorio y debe ser booleano (true/false).',
    }),
    placeholderNote: z.string({ error: 'placeholderNote debe ser un texto.' }).trim().optional(),
    cover: z
      .string({ error: 'cover debe ser una ruta de texto.' })
      .trim()
      .regex(SAFE_LOCAL_ASSET_RE, {
        error: 'cover debe ser una ruta local absoluta que comience con "/" y sin "..".',
      })
      .optional(),
    visuals: z
      .array(articleVisualSchema, { error: 'visuals debe ser una lista de visuales.' })
      .min(1, {
        error: 'Debe incluir al menos un visual o frase asociada a una sección del artículo.',
      })
      .superRefine((visuals, ctx) => {
        const seenVisualSections = new Set<string>()
        visuals.forEach((visual, index) => {
          if (seenVisualSections.has(visual.sectionId)) {
            ctx.addIssue({
              code: 'custom',
              path: [index, 'sectionId'],
              message: `sectionId duplicado en visuals: "${visual.sectionId}".`,
            })
          } else {
            seenVisualSections.add(visual.sectionId)
          }
        })
      }),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (normalizeComparisonText(data.summary) === normalizeComparisonText(data.title)) {
      ctx.addIssue({
        code: 'custom',
        path: ['summary'],
        message: 'summary no puede repetir únicamente el título.',
      })
    }

    if (data.isPlaceholder && (!data.placeholderNote || data.placeholderNote.length < 20)) {
      ctx.addIssue({
        code: 'custom',
        path: ['placeholderNote'],
        message: 'Los placeholders deben incluir una placeholderNote clara (mínimo 20 caracteres).',
      })
    }
  })

export type ArticleVisual = z.infer<typeof articleVisualSchema>
export type ArticleFrontmatter = z.infer<typeof articleFrontmatterSchema>

export type ContentValidationIssue = {
  source: string
  field: string
  message: string
}

export class ContentValidationError extends Error {
  readonly issues: readonly ContentValidationIssue[]

  constructor(issues: readonly ContentValidationIssue[]) {
    super(formatContentIssues(issues))
    this.name = 'ContentValidationError'
    this.issues = issues
  }
}

function formatZodPath(path: readonly PropertyKey[]): string {
  if (path.length === 0) return 'frontmatter'
  let result = ''
  for (const segment of path) {
    if (typeof segment === 'number') {
      result += `[${segment}]`
    } else {
      const key = String(segment)
      result += result.length === 0 ? key : `.${key}`
    }
  }
  return result
}

function zodErrorToIssues(source: string, error: z.ZodError): ContentValidationIssue[] {
  return error.issues.map((issue) => ({
    source,
    field: formatZodPath(issue.path),
    message: issue.message,
  }))
}

/** Valida el frontmatter de un único artículo con el esquema Zod canónico. */
export function parseArticleFrontmatter(
  rawFrontmatter: unknown,
  source: string,
):
  | { ok: true; data: ArticleFrontmatter; issues: [] }
  | { ok: false; data: null; issues: ContentValidationIssue[] } {
  const parsed = articleFrontmatterSchema.safeParse(rawFrontmatter)
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      issues: zodErrorToIssues(source, parsed.error),
    }
  }

  return { ok: true, data: parsed.data, issues: [] }
}

export type ArticleValidationInput = {
  sourcePath: string
  frontmatter: unknown
  /** Si se pasa el cuerpo MDX, se valida que cada `visuals[].sectionId` exista como encabezado. */
  body?: string
  /** Si ya se extrajeron los IDs de encabezados, pueden pasarse directamente. */
  headingIds?: readonly string[]
}

export type ValidateArticleCollectionOptions = {
  /** Exige que el nombre del archivo coincida con `frontmatter.slug` (por defecto `true`). */
  requireFilenameMatchSlug?: boolean
  /** Verifica que existan rutas locales de `cover` y `visuals[].image` cuando se provee. */
  assetExists?: (assetPublicPath: string) => boolean
}

export type ValidatedArticleEntry = {
  sourcePath: string
  fileSlug: string
  frontmatter: ArticleFrontmatter
  headingIds: readonly string[]
}

/**
 * Valida una colección completa de artículos MDX:
 * esquema de frontmatter y visuales, coincidencia archivo ↔ slug, unicidad de
 * slugs, correspondencia entre `visuals[].sectionId` y encabezados del cuerpo, y
 * existencia opcional de assets locales.
 */
export function validateArticleCollection(
  entries: readonly ArticleValidationInput[],
  options: ValidateArticleCollectionOptions = {},
): { articles: ValidatedArticleEntry[]; issues: ContentValidationIssue[] } {
  const { requireFilenameMatchSlug = true, assetExists } = options
  const issues: ContentValidationIssue[] = []
  const articles: ValidatedArticleEntry[] = []
  const slugOwners = new Map<string, string>()

  for (const entry of entries) {
    const fileSlug = fileSlugFromPath(entry.sourcePath)
    const parsed = parseArticleFrontmatter(entry.frontmatter, entry.sourcePath)
    if (!parsed.ok) {
      issues.push(...parsed.issues)
      continue
    }

    const frontmatter = parsed.data
    const headingIds =
      entry.headingIds !== undefined
        ? entry.headingIds
        : entry.body !== undefined
          ? extractHeadingIds(entry.body)
          : []

    if (requireFilenameMatchSlug && fileSlug !== frontmatter.slug) {
      issues.push({
        source: entry.sourcePath,
        field: 'slug',
        message: `El nombre del archivo ("${fileSlug}") debe coincidir con el slug ("${frontmatter.slug}").`,
      })
    }

    const previousOwner = slugOwners.get(frontmatter.slug)
    if (previousOwner !== undefined) {
      issues.push({
        source: entry.sourcePath,
        field: 'slug',
        message: `slug duplicado "${frontmatter.slug}" (ya declarado en ${previousOwner}).`,
      })
    } else {
      slugOwners.set(frontmatter.slug, entry.sourcePath)
    }

    if (entry.body !== undefined || entry.headingIds !== undefined) {
      const headingSet = new Set(headingIds)
      frontmatter.visuals.forEach((visual, index) => {
        if (!headingSet.has(visual.sectionId)) {
          issues.push({
            source: entry.sourcePath,
            field: `visuals[${index}].sectionId`,
            message: `sectionId "${visual.sectionId}" no coincide con ningún encabezado ##/### del artículo (${headingIds.join(', ') || 'ninguno'}).`,
          })
        }
      })
    }

    if (assetExists) {
      if (frontmatter.cover !== undefined && !assetExists(frontmatter.cover)) {
        issues.push({
          source: entry.sourcePath,
          field: 'cover',
          message: `El archivo de portada "${frontmatter.cover}" no existe en public/.`,
        })
      }
      frontmatter.visuals.forEach((visual, index) => {
        if (visual.image !== undefined && !assetExists(visual.image)) {
          issues.push({
            source: entry.sourcePath,
            field: `visuals[${index}].image`,
            message: `La imagen visual "${visual.image}" no existe en public/.`,
          })
        }
      })
    }

    articles.push({
      sourcePath: entry.sourcePath,
      fileSlug,
      frontmatter,
      headingIds,
    })
  }

  return { articles, issues }
}

/** Formatea una lista de errores de contenido en un mensaje legible para terminal y build. */
export function formatContentIssues(issues: readonly ContentValidationIssue[]): string {
  const lines = [`Validación de contenido falló (${issues.length} error/es):`]
  for (const issue of issues) {
    lines.push(`- ${issue.source} [${issue.field}]: ${issue.message}`)
  }
  return lines.join('\n')
}
