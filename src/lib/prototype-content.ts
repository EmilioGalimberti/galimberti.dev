/**
 * Modelo, parser y validación de los fixtures de prototipo (F010).
 *
 * Centraliza la estructura y auditoría del contenido ficticio permitido para el
 * prototipo (`docs/CONTENT.md` y `docs/decisions/D013-demo-content.md`):
 *
 * - Todo contenido ficticio queda marcado con `isPlaceholder: true` y una nota
 *   explícita (`placeholderNote`).
 * - `collectPlaceholders()` inventaría cada pieza marcada para que la auditoría
 *   previa al release detecte todo lo que debe reemplazarse por contenido real.
 * - `validateArticleFixtures()` y `validatePrototypeHomeContent()` detectan
 *   campos inválidos, slugs duplicados, referencias rotas entre `visuals` y
 *   encabezados del cuerpo, y afirmaciones engañosas (métricas, porcentajes o
 *   clientes ficticios verosímiles).
 *
 * Nota de alcance: el loader MDX en Vite, el esquema Zod y `npm run
 * validate:content` pertenecen a F011; acá solo se trabaja sin dependencias
 * nuevas para validar los archivos de prototipo de F010.
 */

export const ARTICLE_SECTIONS = ['raiz', 'tronco', 'fruto'] as const
export type ArticleSection = (typeof ARTICLE_SECTIONS)[number]

export const HOME_SECTION_IDS = ['trayectoria', 'proyectos', 'sobre-mi', 'contacto'] as const
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number]

export type ArticleVisualFixture = {
  sectionId: string
  caption: string
  image?: string
  alt?: string
}

export type ArticleFixtureFrontmatter = {
  title: string
  slug: string
  summary: string
  section: ArticleSection
  date: string
  tags: readonly string[]
  published: boolean
  isPlaceholder: boolean
  placeholderNote: string
  cover?: string
  visuals: readonly ArticleVisualFixture[]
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

export type FixtureIssue = {
  source: string
  field: string
  message: string
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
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

function normalizeComparisonText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Convierte un título Markdown a un `sectionId` estable en kebab-case ASCII. */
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
  for (const line of body.split(/\r?\n/)) {
    const match = /^#{2,3}\s+(.+?)\s*$/.exec(line)
    if (!match) continue
    const rawHeading = match[1]
    if (!rawHeading) continue
    const id = slugifyHeading(rawHeading)
    if (id.length > 0) ids.push(id)
  }
  return ids
}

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

function fileSlugFromPath(sourcePath: string): string {
  const normalized = sourcePath.replace(/\\/g, '/')
  const base = normalized.slice(normalized.lastIndexOf('/') + 1)
  return base.replace(/\.mdx?$/i, '')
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

function isSafeLocalAssetPath(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//') && !value.includes('..')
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
  const seenSlugs = new Set<string>()
  const seenSections = new Set<ArticleSection>()

  if (articles.length === 0) {
    issues.push({
      source: 'src/content/articles',
      field: 'articles',
      message: 'Debe existir al menos un fixture por categoría (raiz, tronco y fruto).',
    })
    return issues
  }

  for (const article of articles) {
    const { frontmatter, sourcePath, fileSlug, body, headingIds } = article

    if (frontmatter.title.trim().length === 0) {
      issues.push({ source: sourcePath, field: 'title', message: 'title no puede estar vacío.' })
    }

    if (!SLUG_RE.test(frontmatter.slug)) {
      issues.push({
        source: sourcePath,
        field: 'slug',
        message: `slug debe usar kebab-case ASCII; recibido "${frontmatter.slug}".`,
      })
    } else if (seenSlugs.has(frontmatter.slug)) {
      issues.push({
        source: sourcePath,
        field: 'slug',
        message: `slug duplicado: "${frontmatter.slug}".`,
      })
    } else {
      seenSlugs.add(frontmatter.slug)
    }

    if (fileSlug !== frontmatter.slug) {
      issues.push({
        source: sourcePath,
        field: 'slug',
        message: `El nombre del archivo ("${fileSlug}") debe coincidir con el slug ("${frontmatter.slug}").`,
      })
    }

    if (!SECTION_SET.has(frontmatter.section)) {
      issues.push({
        source: sourcePath,
        field: 'section',
        message: `section inválida: "${frontmatter.section}".`,
      })
    } else {
      seenSections.add(frontmatter.section)
    }

    if (!ISO_DATE_RE.test(frontmatter.date)) {
      issues.push({
        source: sourcePath,
        field: 'date',
        message: `date debe tener formato YYYY-MM-DD; recibido "${frontmatter.date}".`,
      })
    }

    const summaryTrimmed = frontmatter.summary.trim()
    if (summaryTrimmed.length < 40 || summaryTrimmed.length > 220) {
      issues.push({
        source: sourcePath,
        field: 'summary',
        message: `summary debe tener entre 40 y 220 caracteres para previews legibles (actual: ${summaryTrimmed.length}).`,
      })
    } else if (
      normalizeComparisonText(summaryTrimmed) === normalizeComparisonText(frontmatter.title)
    ) {
      issues.push({
        source: sourcePath,
        field: 'summary',
        message: 'summary no puede repetir únicamente el título.',
      })
    }

    if (frontmatter.tags.length === 0) {
      issues.push({
        source: sourcePath,
        field: 'tags',
        message: 'tags debe incluir al menos una etiqueta.',
      })
    }

    if (requirePlaceholder && !frontmatter.isPlaceholder) {
      issues.push({
        source: sourcePath,
        field: 'isPlaceholder',
        message: 'Todo fixture de prototipo debe declarar isPlaceholder: true.',
      })
    }

    if (frontmatter.isPlaceholder && frontmatter.placeholderNote.trim().length < 20) {
      issues.push({
        source: sourcePath,
        field: 'placeholderNote',
        message: 'Los placeholders deben incluir una placeholderNote clara (mínimo 20 caracteres).',
      })
    }

    if (frontmatter.cover !== undefined && !isSafeLocalAssetPath(frontmatter.cover)) {
      issues.push({
        source: sourcePath,
        field: 'cover',
        message: 'cover debe ser una ruta local absoluta que comience con "/".',
      })
    }

    if (frontmatter.visuals.length === 0) {
      issues.push({
        source: sourcePath,
        field: 'visuals',
        message: 'Debe incluir al menos un visual o frase asociada a una sección del artículo.',
      })
    }

    const headingSet = new Set(headingIds)
    const seenVisualSections = new Set<string>()
    for (let index = 0; index < frontmatter.visuals.length; index += 1) {
      const visual = frontmatter.visuals[index]
      if (!visual) continue
      const fieldPrefix = `visuals[${index}]`

      if (!SLUG_RE.test(visual.sectionId)) {
        issues.push({
          source: sourcePath,
          field: `${fieldPrefix}.sectionId`,
          message: `sectionId inválido: "${visual.sectionId}".`,
        })
      } else if (!headingSet.has(visual.sectionId)) {
        issues.push({
          source: sourcePath,
          field: `${fieldPrefix}.sectionId`,
          message: `sectionId "${visual.sectionId}" no coincide con ningún encabezado ## del artículo (${headingIds.join(', ') || 'ninguno'}).`,
        })
      } else if (seenVisualSections.has(visual.sectionId)) {
        issues.push({
          source: sourcePath,
          field: `${fieldPrefix}.sectionId`,
          message: `sectionId duplicado en visuals: "${visual.sectionId}".`,
        })
      } else {
        seenVisualSections.add(visual.sectionId)
      }

      if (visual.caption.trim().length < 15) {
        issues.push({
          source: sourcePath,
          field: `${fieldPrefix}.caption`,
          message: 'Cada visual debe aportar una frase o reflexión clara (mínimo 15 caracteres).',
        })
      }

      if (visual.image !== undefined) {
        if (!isSafeLocalAssetPath(visual.image)) {
          issues.push({
            source: sourcePath,
            field: `${fieldPrefix}.image`,
            message: 'image debe ser una ruta local absoluta que comience con "/".',
          })
        }
        if (!visual.alt || visual.alt.trim().length === 0) {
          issues.push({
            source: sourcePath,
            field: `${fieldPrefix}.alt`,
            message: 'Toda imagen declarada en visuals requiere texto alternativo (alt).',
          })
        }
      }

      issues.push(
        ...findMisleadingClaimIssues(visual.caption, sourcePath, `${fieldPrefix}.caption`),
      )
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
