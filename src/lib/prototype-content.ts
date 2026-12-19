import {
  ARTICLE_SECTIONS,
  extractHeadingIds,
  fileSlugFromPath,
  slugifyHeading,
  validateArticleCollection,
  type ArticleFrontmatter,
  type ArticleSection,
  type ArticleVisual,
  type ContentValidationIssue,
} from './content-schema.ts'

/**
 * Auditoría e inventario de los fixtures de prototipo (F010).
 *
 * Delega la validación estructural de frontmatter, visuales y slugs únicos al
 * esquema único de `src/lib/content-schema.ts` (F011) y agrega las reglas
 * editoriales específicas de prototipo (`docs/decisions/D013-demo-content.md`):
 *
 * - Todo contenido ficticio queda marcado con `isPlaceholder: true` y su
 *   `placeholderNote`.
 * - `collectPlaceholders()` inventaría cada pieza marcada para la auditoría
 *   previa al release.
 * - Detecta patrones prohibidos en prototipo (Lorem Ipsum, métricas, montos o
 *   clientes ficticios presentados como reales).
 */

export { ARTICLE_SECTIONS, extractHeadingIds, slugifyHeading }
export type { ArticleSection }

export const HOME_SECTION_IDS = ['trayectoria', 'proyectos', 'sobre-mi', 'contacto'] as const
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number]

export type ArticleVisualFixture = ArticleVisual

export type ArticleFixtureFrontmatter = ArticleFrontmatter & {
  placeholderNote: string
}

export type ArticleFixture = {
  sourcePath: string
  fileSlug: string
  frontmatter: ArticleFixtureFrontmatter
  body: string
  headingIds: readonly string[]
}

export type SectionBandFixture = {
  section: ArticleSection
  label: string
  headline: string
  summary: string
  isPlaceholder: boolean
  placeholderNote: string
}

export type HomeSectionFixture = {
  id: HomeSectionId
  eyebrow: string
  title: string
  summary: string
  paragraphs: readonly string[]
  isPlaceholder: boolean
  placeholderNote: string
}

export type PrototypeHomeContent = {
  placeholderBanner: {
    label: string
    message: string
    isPlaceholder: boolean
    placeholderNote: string
  }
  bands: readonly SectionBandFixture[]
  sections: readonly HomeSectionFixture[]
}

export type PlaceholderRecord = {
  kind: 'article' | 'home-banner' | 'home-band' | 'home-section'
  id: string
  title: string
  section?: ArticleSection
  source: string
  isPlaceholder: true
  placeholderNote: string
}

export type FixtureIssue = ContentValidationIssue

const SECTION_SET = new Set<string>(ARTICLE_SECTIONS)
const HOME_SECTION_SET = new Set<string>(HOME_SECTION_IDS)

/**
 * Patrones prohibidos en fixtures de prototipo (D013 y regla 6 de AGENTS.md):
 * evita texto de relleno sin sentido y métricas/clientes ficticios que puedan
 * leerse como resultados reales.
 */
const FORBIDDEN_PATTERNS: readonly { regex: RegExp; reason: string }[] = [
  {
    regex: /\blorem\s+ipsum\b|\bdolor\s+sit\s+amet\b/i,
    reason: 'contiene texto de relleno tipo Lorem Ipsum en lugar de español claro para RR. HH.',
  },
  {
    regex: /\b\d+(?:[.,]\d+)?\s*%/,
    reason: 'contiene porcentajes numéricos que pueden leerse como métricas reales inventadas',
  },
  {
    regex: /\b\d+(?:[.,]\d+)?x\b/i,
    reason: 'contiene multiplicadores de impacto (ej. 2x/3x) no respaldados por hechos reales',
  },
  {
    regex: /(?:USD|US\$|ARS|\$)\s*\d/i,
    reason: 'contiene montos monetarios ficticios',
  },
  {
    regex:
      /\b\d+(?:[.,]\d+)?\s*(?:mil|k|\+)?\s*(?:usuarios|clientes|empresas|descargas|visitas|empleados)\b/i,
    reason: 'contiene cifras de usuarios, clientes o alcance que pueden parecer logros reales',
  },
  {
    regex:
      /\b(?:para\s+un\s+cliente\s+real|para\s+la\s+empresa\s+[A-Z]|desarroll[eé]\s+para\s+un\s+cliente|reduj(?:o|imos)\s+los\s+tiempos\s+en\s+\d)/i,
    reason: 'presenta un fixture de prototipo como experiencia comercial o métrica real',
  },
]

function unquoteYamlString(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\\\/g, '\\')
  }
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'")
  }
  return trimmed
}

function parseYamlBoolean(raw: string): boolean | null {
  const trimmed = raw.trim()
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  return null
}

function parseInlineStringArray(raw: string): string[] | null {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return null
  const inner = trimmed.slice(1, -1).trim()
  if (inner.length === 0) return []

  const items: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null
  let escaped = false

  for (const ch of inner) {
    if (escaped) {
      current += ch
      escaped = false
      continue
    }
    if (ch === '\\' && quote === '"') {
      current += ch
      escaped = true
      continue
    }
    if (quote !== null) {
      current += ch
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      current += ch
      continue
    }
    if (ch === ',') {
      items.push(unquoteYamlString(current))
      current = ''
      continue
    }
    current += ch
  }

  if (quote !== null) return null
  items.push(unquoteYamlString(current))
  return items.filter((item) => item.length > 0)
}

/**
 * Parsea el subconjunto de YAML usado en el frontmatter de los fixtures MDX
 * (`docs/CONTENT.md`) y devuelve el objeto tipado o los errores encontrados.
 */
export function parseArticleFixtureMdx(
  raw: string,
  sourcePath: string,
): { fixture: ArticleFixture | null; issues: FixtureIssue[] } {
  const issues: FixtureIssue[] = []
  const normalized = raw.replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(normalized)

  if (!match) {
    issues.push({
      source: sourcePath,
      field: 'frontmatter',
      message: 'Falta un bloque frontmatter YAML delimitado por --- al inicio del archivo.',
    })
    return { fixture: null, issues }
  }

  const frontmatterBlock = match[1] ?? ''
  const body = (match[2] ?? '').trim()
  const scalars = new Map<string, string>()
  let tags: string[] | null = null
  const visuals: Record<string, string>[] = []

  const lines = frontmatterBlock.split('\n')
  let activeList: 'tags' | 'visuals' | null = null
  let currentVisual: Record<string, string> | null = null

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (line.trim().length === 0 || line.trim().startsWith('#')) continue

    if (activeList === 'visuals') {
      const itemStart = /^\s*-\s+([a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(line)
      if (itemStart) {
        currentVisual = {}
        visuals.push(currentVisual)
        const key = itemStart[1]
        const value = itemStart[2] ?? ''
        if (key) currentVisual[key] = unquoteYamlString(value)
        continue
      }
      const itemProp = /^\s{2,}([a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(line)
      if (itemProp && currentVisual) {
        const key = itemProp[1]
        const value = itemProp[2] ?? ''
        if (key) currentVisual[key] = unquoteYamlString(value)
        continue
      }
      if (!line.startsWith(' ')) {
        activeList = null
        currentVisual = null
      }
    }

    if (activeList === 'tags') {
      const tagItem = /^\s*-\s+(.+)$/.exec(line)
      if (tagItem && tagItem[1]) {
        tags = tags ?? []
        tags.push(unquoteYamlString(tagItem[1]))
        continue
      }
      if (!line.startsWith(' ')) {
        activeList = null
      }
    }

    const fieldMatch = /^([a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(line)
    if (!fieldMatch || !fieldMatch[1]) {
      issues.push({
        source: sourcePath,
        field: `frontmatter:line-${index + 2}`,
        message: `Línea de frontmatter no reconocida: "${line.trim()}".`,
      })
      continue
    }

    const key = fieldMatch[1]
    const rawValue = (fieldMatch[2] ?? '').trim()

    if (key === 'tags') {
      if (rawValue.length === 0) {
        activeList = 'tags'
        tags = []
      } else {
        const parsedTags = parseInlineStringArray(rawValue)
        if (parsedTags === null) {
          issues.push({
            source: sourcePath,
            field: 'tags',
            message: 'tags debe ser un array YAML válido de strings.',
          })
        } else {
          tags = parsedTags
        }
      }
      continue
    }

    if (key === 'visuals') {
      if (rawValue === '[]') {
        activeList = null
      } else if (rawValue.length === 0) {
        activeList = 'visuals'
      } else {
        issues.push({
          source: sourcePath,
          field: 'visuals',
          message: 'visuals debe declararse como lista YAML en bloque o [].',
        })
      }
      continue
    }

    scalars.set(key, rawValue)
  }

  const getString = (key: string): string => unquoteYamlString(scalars.get(key) ?? '')
  const sectionRaw = getString('section')
  const published = parseYamlBoolean(scalars.get('published') ?? '')
  const isPlaceholder = parseYamlBoolean(scalars.get('isPlaceholder') ?? '')

  if (!SECTION_SET.has(sectionRaw)) {
    issues.push({
      source: sourcePath,
      field: 'section',
      message: `section debe ser uno de ${ARTICLE_SECTIONS.join(', ')}; recibido "${sectionRaw}".`,
    })
  }
  if (published === null) {
    issues.push({
      source: sourcePath,
      field: 'published',
      message: 'published debe ser un booleano (true o false).',
    })
  }
  if (isPlaceholder === null) {
    issues.push({
      source: sourcePath,
      field: 'isPlaceholder',
      message: 'isPlaceholder es obligatorio y debe ser un booleano (true o false).',
    })
  }
  if (tags === null) {
    issues.push({
      source: sourcePath,
      field: 'tags',
      message: 'tags es obligatorio.',
    })
  }

  const parsedVisuals: ArticleVisualFixture[] = visuals.map((entry) => {
    const visual: ArticleVisualFixture = {
      sectionId: entry.sectionId ?? '',
      caption: entry.caption ?? '',
    }
    if (entry.image !== undefined && entry.image.length > 0) visual.image = entry.image
    if (entry.alt !== undefined && entry.alt.length > 0) visual.alt = entry.alt
    return visual
  })

  if (issues.length > 0) {
    return { fixture: null, issues }
  }

  const cover = scalars.has('cover') ? getString('cover') : undefined
  const frontmatter: ArticleFixtureFrontmatter = {
    title: getString('title'),
    slug: getString('slug'),
    summary: getString('summary'),
    section: sectionRaw as ArticleSection,
    date: getString('date'),
    tags: tags ?? [],
    published: published as boolean,
    isPlaceholder: isPlaceholder as boolean,
    placeholderNote: getString('placeholderNote'),
    ...(cover ? { cover } : {}),
    visuals: parsedVisuals,
  }

  return {
    fixture: {
      sourcePath,
      fileSlug: fileSlugFromPath(sourcePath),
      frontmatter,
      body,
      headingIds: extractHeadingIds(body),
    },
    issues: [],
  }
}

function findMisleadingClaimIssues(text: string, source: string, field: string): FixtureIssue[] {
  const issues: FixtureIssue[] = []
  for (const rule of FORBIDDEN_PATTERNS) {
    const match = rule.regex.exec(text)
    if (match) {
      issues.push({
        source,
        field,
        message: `Texto prohibido en prototipo ("${match[0]}"): ${rule.reason}.`,
      })
    }
  }
  return issues
}

export type ValidateArticleFixturesOptions = {
  /** En F010 todo fixture de prototipo debe llevar `isPlaceholder: true`. */
  requirePlaceholder?: boolean
}

export function validateArticleFixtures(
  articles: readonly ArticleFixture[],
  options: ValidateArticleFixturesOptions = {},
): FixtureIssue[] {
  const { requirePlaceholder = true } = options
  const issues: FixtureIssue[] = []

  if (articles.length === 0) {
    issues.push({
      source: 'src/content/articles',
      field: 'articles',
      message: 'Debe existir al menos un fixture por categoría (raiz, tronco y fruto).',
    })
    return issues
  }

  // Esquema canónico único de F011: frontmatter, visuales, slug único y match con encabezados.
  const collectionResult = validateArticleCollection(
    articles.map((article) => ({
      sourcePath: article.sourcePath,
      frontmatter: article.frontmatter,
      headingIds: article.headingIds,
    })),
  )
  issues.push(...collectionResult.issues)

  const seenSections = new Set<ArticleSection>()

  for (const article of articles) {
    const { frontmatter, sourcePath, body, headingIds } = article
    if (SECTION_SET.has(frontmatter.section)) {
      seenSections.add(frontmatter.section)
    }

    if (requirePlaceholder && !frontmatter.isPlaceholder) {
      issues.push({
        source: sourcePath,
        field: 'isPlaceholder',
        message: 'Todo fixture de prototipo debe declarar isPlaceholder: true.',
      })
    }

    if (body.length < 250) {
      issues.push({
        source: sourcePath,
        field: 'body',
        message:
          'El cuerpo del artículo debe tener contenido suficiente para previsualizar lectura.',
      })
    }

    if (headingIds.length < 3) {
      issues.push({
        source: sourcePath,
        field: 'body',
        message:
          'El artículo debe tener al menos 3 secciones con encabezados ## para pruebas de lectura.',
      })
    }

    for (let index = 0; index < frontmatter.visuals.length; index += 1) {
      const visual = frontmatter.visuals[index]
      if (!visual) continue
      issues.push(
        ...findMisleadingClaimIssues(visual.caption, sourcePath, `visuals[${index}].caption`),
      )
    }

    issues.push(...findMisleadingClaimIssues(frontmatter.title, sourcePath, 'title'))
    issues.push(...findMisleadingClaimIssues(frontmatter.summary, sourcePath, 'summary'))
    issues.push(...findMisleadingClaimIssues(body, sourcePath, 'body'))
  }

  for (const requiredSection of ARTICLE_SECTIONS) {
    if (!seenSections.has(requiredSection)) {
      issues.push({
        source: 'src/content/articles',
        field: 'section',
        message: `Falta al menos un fixture publicado para la categoría "${requiredSection}".`,
      })
    }
  }

  return issues
}

export function validatePrototypeHomeContent(
  content: PrototypeHomeContent,
  sourcePath = 'src/data/prototype-home.ts',
): FixtureIssue[] {
  const issues: FixtureIssue[] = []

  if (!content.placeholderBanner.isPlaceholder) {
    issues.push({
      source: sourcePath,
      field: 'placeholderBanner.isPlaceholder',
      message: 'placeholderBanner debe declarar isPlaceholder: true.',
    })
  }
  if (content.placeholderBanner.label.trim().length === 0) {
    issues.push({
      source: sourcePath,
      field: 'placeholderBanner.label',
      message: 'placeholderBanner.label es obligatorio.',
    })
  }
  if (content.placeholderBanner.message.trim().length < 20) {
    issues.push({
      source: sourcePath,
      field: 'placeholderBanner.message',
      message: 'placeholderBanner.message debe explicar claramente que es un prototipo.',
    })
  }
  if (content.placeholderBanner.placeholderNote.trim().length < 20) {
    issues.push({
      source: sourcePath,
      field: 'placeholderBanner.placeholderNote',
      message: 'placeholderBanner.placeholderNote es obligatorio.',
    })
  }

  const seenBands = new Set<ArticleSection>()
  for (const band of content.bands) {
    const fieldPrefix = `bands.${band.section}`
    if (!SECTION_SET.has(band.section)) {
      issues.push({
        source: sourcePath,
        field: fieldPrefix,
        message: `Categoría de árbol inválida: "${band.section}".`,
      })
    } else if (seenBands.has(band.section)) {
      issues.push({
        source: sourcePath,
        field: fieldPrefix,
        message: `Categoría de árbol duplicada: "${band.section}".`,
      })
    } else {
      seenBands.add(band.section)
    }

    if (!band.isPlaceholder) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.isPlaceholder`,
        message: 'Cada descripción de banda del prototipo debe declarar isPlaceholder: true.',
      })
    }
    if (band.placeholderNote.trim().length < 20) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.placeholderNote`,
        message: 'Cada banda placeholder debe incluir placeholderNote.',
      })
    }
    if (band.label.trim().length === 0 || band.headline.trim().length === 0) {
      issues.push({
        source: sourcePath,
        field: fieldPrefix,
        message: 'label y headline de cada banda son obligatorios.',
      })
    }
    if (band.summary.trim().length < 40) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.summary`,
        message: 'summary de cada banda debe ofrecer contexto claro para RR. HH.',
      })
    }

    issues.push(...findMisleadingClaimIssues(band.headline, sourcePath, `${fieldPrefix}.headline`))
    issues.push(...findMisleadingClaimIssues(band.summary, sourcePath, `${fieldPrefix}.summary`))
  }

  for (const section of ARTICLE_SECTIONS) {
    if (!seenBands.has(section)) {
      issues.push({
        source: sourcePath,
        field: 'bands',
        message: `Falta la descripción de la categoría "${section}" en prototypeHomeContent.bands.`,
      })
    }
  }

  const seenHomeSections = new Set<HomeSectionId>()
  for (const section of content.sections) {
    const fieldPrefix = `sections.${section.id}`
    if (!HOME_SECTION_SET.has(section.id)) {
      issues.push({
        source: sourcePath,
        field: fieldPrefix,
        message: `Sección de home desconocida: "${section.id}".`,
      })
    } else if (seenHomeSections.has(section.id)) {
      issues.push({
        source: sourcePath,
        field: fieldPrefix,
        message: `Sección de home duplicada: "${section.id}".`,
      })
    } else {
      seenHomeSections.add(section.id)
    }

    if (!section.isPlaceholder) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.isPlaceholder`,
        message: 'Cada sección fixture de la home debe declarar isPlaceholder: true.',
      })
    }
    if (section.placeholderNote.trim().length < 20) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.placeholderNote`,
        message: 'Cada sección placeholder debe incluir placeholderNote.',
      })
    }
    if (section.title.trim().length === 0 || section.eyebrow.trim().length === 0) {
      issues.push({
        source: sourcePath,
        field: fieldPrefix,
        message: 'title y eyebrow son obligatorios.',
      })
    }
    if (section.summary.trim().length < 40) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.summary`,
        message: 'summary debe explicar la sección con claridad.',
      })
    }
    if (section.paragraphs.length === 0 || section.paragraphs.some((p) => p.trim().length < 30)) {
      issues.push({
        source: sourcePath,
        field: `${fieldPrefix}.paragraphs`,
        message: 'paragraphs debe contener al menos un párrafo legible.',
      })
    }

    issues.push(...findMisleadingClaimIssues(section.title, sourcePath, `${fieldPrefix}.title`))
    issues.push(...findMisleadingClaimIssues(section.summary, sourcePath, `${fieldPrefix}.summary`))
    for (const [index, paragraph] of section.paragraphs.entries()) {
      issues.push(
        ...findMisleadingClaimIssues(paragraph, sourcePath, `${fieldPrefix}.paragraphs[${index}]`),
      )
    }
  }

  for (const requiredId of HOME_SECTION_IDS) {
    if (!seenHomeSections.has(requiredId)) {
      issues.push({
        source: sourcePath,
        field: 'sections',
        message: `Falta el fixture de la sección de home "${requiredId}".`,
      })
    }
  }

  return issues
}

/**
 * Devuelve el inventario completo de todos los elementos marcados como
 * `isPlaceholder: true` en artículos y secciones de la home.
 */
export function collectPlaceholders(
  articles: readonly ArticleFixture[],
  home: PrototypeHomeContent,
  homeSource = 'src/data/prototype-home.ts',
): PlaceholderRecord[] {
  const records: PlaceholderRecord[] = []

  if (home.placeholderBanner.isPlaceholder) {
    records.push({
      kind: 'home-banner',
      id: 'home-banner',
      title: home.placeholderBanner.label,
      source: homeSource,
      isPlaceholder: true,
      placeholderNote: home.placeholderBanner.placeholderNote,
    })
  }

  for (const band of home.bands) {
    if (!band.isPlaceholder) continue
    records.push({
      kind: 'home-band',
      id: `band-${band.section}`,
      title: band.label,
      section: band.section,
      source: homeSource,
      isPlaceholder: true,
      placeholderNote: band.placeholderNote,
    })
  }

  for (const section of home.sections) {
    if (!section.isPlaceholder) continue
    records.push({
      kind: 'home-section',
      id: section.id,
      title: section.title,
      source: homeSource,
      isPlaceholder: true,
      placeholderNote: section.placeholderNote,
    })
  }

  for (const article of articles) {
    if (!article.frontmatter.isPlaceholder) continue
    records.push({
      kind: 'article',
      id: article.frontmatter.slug,
      title: article.frontmatter.title,
      section: article.frontmatter.section,
      source: article.sourcePath,
      isPlaceholder: true,
      placeholderNote: article.frontmatter.placeholderNote,
    })
  }

  return records
}
