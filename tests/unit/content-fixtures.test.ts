import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { prototypeHomeContent } from '../../src/data/prototype-home'
import {
  ARTICLE_SECTIONS,
  collectPlaceholders,
  parseArticleFixtureMdx,
  slugifyHeading,
  validateArticleFixtures,
  validatePrototypeHomeContent,
  type ArticleFixture,
} from '../../src/lib/prototype-content'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const ARTICLES_DIR = path.join(ROOT_DIR, 'src/content/articles')

function loadAllArticleFixtures(): {
  files: string[]
  fixtures: ArticleFixture[]
  parseIssues: { source: string; field: string; message: string }[]
} {
  const files = readdirSync(ARTICLES_DIR)
    .filter((entry) => entry.endsWith('.mdx'))
    .sort()

  const fixtures: ArticleFixture[] = []
  const parseIssues: { source: string; field: string; message: string }[] = []

  for (const file of files) {
    const absolutePath = path.join(ARTICLES_DIR, file)
    const relativePath = `src/content/articles/${file}`
    const raw = readFileSync(absolutePath, 'utf8')
    const parsed = parseArticleFixtureMdx(raw, relativePath)
    parseIssues.push(...parsed.issues)
    if (parsed.fixture) fixtures.push(parsed.fixture)
  }

  return { files, fixtures, parseIssues }
}

function collectSourceFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath))
    } else if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) {
      results.push(fullPath)
    }
  }
  return results
}

describe('fixtures de contenido para prototipo (F010)', () => {
  it('parsea y valida todos los artículos MDX del repositorio sin errores', () => {
    const { files, fixtures, parseIssues } = loadAllArticleFixtures()

    expect(parseIssues).toEqual([])
    expect(files.length).toBeGreaterThanOrEqual(3)
    expect(fixtures).toHaveLength(files.length)

    const issues = validateArticleFixtures(fixtures)
    expect(issues).toEqual([])
  })

  it('cubre raíces, tronco y frutos respetando la densidad inicial documentada', () => {
    const { fixtures } = loadAllArticleFixtures()
    const counts = {
      raiz: fixtures.filter((item) => item.frontmatter.section === 'raiz').length,
      tronco: fixtures.filter((item) => item.frontmatter.section === 'tronco').length,
      fruto: fixtures.filter((item) => item.frontmatter.section === 'fruto').length,
    }

    expect(counts.raiz).toBeGreaterThanOrEqual(3)
    expect(counts.tronco).toBeGreaterThanOrEqual(4)
    expect(counts.fruto).toBeGreaterThanOrEqual(3)
    for (const section of ARTICLE_SECTIONS) {
      expect(counts[section]).toBeGreaterThan(0)
    }
  })

  it('valida los fixtures editoriales de la home sin errores', () => {
    const issues = validatePrototypeHomeContent(prototypeHomeContent)
    expect(issues).toEqual([])
  })

  it('identifica absolutamente todos los placeholders entre home y artículos', () => {
    const { fixtures } = loadAllArticleFixtures()
    const placeholders = collectPlaceholders(fixtures, prototypeHomeContent)

    const expectedTotal =
      1 + // placeholderBanner
      prototypeHomeContent.bands.length +
      prototypeHomeContent.sections.length +
      fixtures.length

    expect(placeholders).toHaveLength(expectedTotal)
    expect(placeholders.every((record) => record.isPlaceholder === true)).toBe(true)
    expect(placeholders.every((record) => record.placeholderNote.trim().length >= 20)).toBe(true)

    const articleIds = placeholders
      .filter((record) => record.kind === 'article')
      .map((record) => record.id)
      .sort()
    expect(articleIds).toEqual(fixtures.map((item) => item.frontmatter.slug).sort())
  })

  it('mantiene el seguimiento interno en frontmatter sin filtrar avisos de prototipo al texto visible ni rutas rotas (D024)', () => {
    const { fixtures } = loadAllArticleFixtures()

    for (const article of fixtures) {
      expect(article.frontmatter.isPlaceholder).toBe(true)
      expect(article.frontmatter.title).not.toMatch(/\b(?:prototipo|proyecto demo|mvp)\b/i)
      expect(article.frontmatter.summary).not.toMatch(
        /\b(?:prototipo|ejemplo ficticio|texto de muestra|fixture|mvp)\b/i,
      )
      expect(article.body).not.toMatch(/\b(?:prototipo|proyecto demo|fixture|mvp)\b/i)
      expect(article.frontmatter.tags).not.toContain('prototipo')
      expect(article.frontmatter.tags).not.toContain('proyecto-demo')
      expect(article.frontmatter.cover).toBeUndefined()
      for (const visual of article.frontmatter.visuals) {
        expect(visual.image).toBeUndefined()
      }
    }
  })

  it('mantiene el contenido desacoplado de los componentes visuales', () => {
    const { fixtures } = loadAllArticleFixtures()
    const slugs = fixtures.map((item) => item.frontmatter.slug)
    const uiFiles = [
      ...collectSourceFiles(path.join(ROOT_DIR, 'src/components')),
      ...collectSourceFiles(path.join(ROOT_DIR, 'src/pages')),
    ]

    for (const filePath of uiFiles) {
      const source = readFileSync(filePath, 'utf8')
      for (const slug of slugs) {
        expect(source, `${filePath} no debe hardcodear el slug fixture "${slug}"`).not.toContain(
          slug,
        )
      }
    }
  })

  it('rechaza placeholders faltantes, duplicados, referencias visuales rotas y afirmaciones engañosas', () => {
    const { fixtures } = loadAllArticleFixtures()
    const sample = fixtures[0]
    expect(sample).toBeDefined()
    if (!sample) return

    // 1. Falta isPlaceholder: true
    const nonPlaceholder: ArticleFixture = {
      ...sample,
      frontmatter: { ...sample.frontmatter, isPlaceholder: false },
    }
    const missingFlagIssues = validateArticleFixtures([nonPlaceholder, ...fixtures.slice(1)])
    expect(missingFlagIssues.some((issue) => issue.field === 'isPlaceholder')).toBe(true)

    // 2. Slug duplicado
    const duplicateIssues = validateArticleFixtures([sample, sample, ...fixtures.slice(1)])
    expect(
      duplicateIssues.some(
        (issue) => issue.field === 'slug' && issue.message.includes('duplicado'),
      ),
    ).toBe(true)

    // 3. Summary idéntico al título
    const repeatedSummary: ArticleFixture = {
      ...sample,
      frontmatter: {
        ...sample.frontmatter,
        title: 'Título suficientemente largo para superar el mínimo de caracteres',
        summary: 'Título suficientemente largo para superar el mínimo de caracteres',
      },
    }
    const summaryIssues = validateArticleFixtures([repeatedSummary, ...fixtures.slice(1)])
    expect(
      summaryIssues.some((issue) => issue.field === 'summary' && issue.message.includes('repetir')),
    ).toBe(true)

    // 4. Visual apuntando a una sección inexistente
    const brokenVisual: ArticleFixture = {
      ...sample,
      frontmatter: {
        ...sample.frontmatter,
        visuals: [{ sectionId: 'seccion-que-no-existe', caption: 'Reflexión de prueba válida.' }],
      },
    }
    const visualIssues = validateArticleFixtures([brokenVisual, ...fixtures.slice(1)])
    expect(visualIssues.some((issue) => issue.field === 'visuals[0].sectionId')).toBe(true)

    // 5. Métricas o clientes ficticios verosímiles y Lorem Ipsum
    const misleading: ArticleFixture = {
      ...sample,
      body: `${sample.body}\n\nLorem ipsum: redujo errores en 45% para 500 usuarios y ahorró USD 2000 con 3x velocidad.`,
    }
    const misleadingIssues = validateArticleFixtures([misleading, ...fixtures.slice(1)])
    expect(misleadingIssues.length).toBeGreaterThanOrEqual(4)
  })

  it('normaliza encabezados con tildes al mismo sectionId esperado', () => {
    expect(slugifyHeading('Reflexión')).toBe('reflexion')
    expect(slugifyHeading('Contexto y problema')).toBe('contexto-y-problema')
    expect(slugifyHeading('Decisiones y criterios')).toBe('decisiones-y-criterios')
  })

  it('rechaza contenido de home sin isPlaceholder o con categorías faltantes', () => {
    const brokenHome = {
      ...prototypeHomeContent,
      bands: prototypeHomeContent.bands.filter((band) => band.section !== 'fruto'),
      sections: prototypeHomeContent.sections.map((section, index) =>
        index === 0 ? { ...section, isPlaceholder: false } : section,
      ),
    }

    const issues = validatePrototypeHomeContent(brokenHome)
    expect(issues.some((issue) => issue.field === 'bands')).toBe(true)
    expect(issues.some((issue) => issue.field === 'sections.trayectoria.isPlaceholder')).toBe(true)
  })
})
