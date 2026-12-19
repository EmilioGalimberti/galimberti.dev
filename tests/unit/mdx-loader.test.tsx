import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  getAllArticles,
  getArticleBySlug,
  getArticlesBySection,
  getPublishedArticles,
  getPublishedArticleSlugs,
  loadArticlesFromModules,
  type MdxArticleModule,
} from '../../src/lib/articles'
import {
  ContentValidationError,
  parseArticleFrontmatter,
  validateArticleCollection,
} from '../../src/lib/content-schema'

const VALID_FRONTMATTER = {
  title: 'Artículo de prueba válido',
  slug: 'articulo-prueba-valido',
  summary:
    'Resumen suficientemente largo para probar el esquema canónico de frontmatter y visuales.',
  section: 'raiz',
  date: '2026-12-18',
  tags: ['prueba', 'esquema'],
  published: true,
  isPlaceholder: false,
  visuals: [
    {
      sectionId: 'contexto',
      caption: 'Frase de acompañamiento clara y válida para el panel lateral.',
    },
  ],
} as const

function DummyMdxContent() {
  return <p>Contenido MDX de prueba</p>
}

describe('loader MDX y esquema único de contenido (F011)', () => {
  it('carga todos los artículos MDX reales compilados por Vite + @mdx-js/rollup', () => {
    const all = getAllArticles({ includeUnpublished: true })
    const published = getPublishedArticles()
    const slugs = getPublishedArticleSlugs()

    expect(all.length).toBe(10)
    expect(published.length).toBe(10)
    expect(slugs).toHaveLength(10)
    expect(new Set(slugs).size).toBe(10)

    expect(getArticlesBySection('raiz')).toHaveLength(3)
    expect(getArticlesBySection('tronco')).toHaveLength(4)
    expect(getArticlesBySection('fruto')).toHaveLength(3)

    // Orden estable por sección: raiz → tronco → fruto
    const sectionsOrder = published.map((article) => article.frontmatter.section)
    const firstTronco = sectionsOrder.indexOf('tronco')
    const firstFruto = sectionsOrder.indexOf('fruto')
    expect(firstTronco).toBeGreaterThan(0)
    expect(firstFruto).toBeGreaterThan(firstTronco)
  })

  it('renderiza un artículo MDX real con React 19 sin exponer el frontmatter y con IDs de sección sincronizados', () => {
    const article = getArticleBySlug('fruto-agenda-taller-demo')
    expect(article).toBeDefined()
    if (!article) return

    const { container } = render(<article.Content />)

    // El frontmatter YAML no se renderiza como texto en el DOM
    expect(container.textContent).not.toContain('placeholderNote:')
    expect(container.textContent).not.toContain('isPlaceholder:')
    expect(container.textContent).toContain('Contexto y problema')

    // Cada sectionId declarado en visuals corresponde a un encabezado real con el mismo id
    for (const visual of article.frontmatter.visuals) {
      const heading = container.querySelector(`#${visual.sectionId}`)
      expect(heading, `debe existir #${visual.sectionId} en el MDX renderizado`).not.toBeNull()
    }
  })

  it('renderiza encabezados con tildes usando IDs ASCII consistentes (ej. Reflexión → #reflexion)', () => {
    const article = getArticleBySlug('raiz-curiosidad-por-los-sistemas')
    expect(article).toBeDefined()
    if (!article) return

    const { container } = render(<article.Content />)
    const heading = container.querySelector('#reflexion')
    expect(heading).not.toBeNull()
    expect(heading?.textContent).toBe('Reflexión')
  })

  it('filtra borradores (published: false) por defecto y permite incluirlos explícitamente', () => {
    const modules: Record<string, MdxArticleModule> = {
      '../content/articles/articulo-prueba-valido.mdx': {
        default: DummyMdxContent,
        frontmatter: VALID_FRONTMATTER,
      },
      '../content/articles/borrador-oculto.mdx': {
        default: DummyMdxContent,
        frontmatter: {
          ...VALID_FRONTMATTER,
          title: 'Borrador todavía no publicado',
          slug: 'borrador-oculto',
          published: false,
        },
      },
    }

    const loaded = loadArticlesFromModules(modules)
    expect(loaded).toHaveLength(2)
    expect(loaded.filter((item) => item.frontmatter.published)).toHaveLength(1)
  })

  it('rechaza campos inválidos, propiedades desconocidas, fechas imposibles y visuales incompletos', () => {
    const badFrontmatter = {
      ...VALID_FRONTMATTER,
      slug: 'Slug Con Espacios',
      section: 'hoja',
      date: '2026-02-30',
      summary: 'Demasiado corto',
      tags: ['repetido', 'REPETIDO'],
      campoDesconocido: 'no permitido',
      visuals: [
        {
          sectionId: 'contexto',
          caption: 'Frase de acompañamiento válida para prueba.',
          image: '/images/test.webp',
        },
        {
          sectionId: 'contexto',
          caption: 'Segunda frase con sectionId duplicado para probar error.',
        },
      ],
    }

    const result = parseArticleFrontmatter(badFrontmatter, 'src/content/articles/invalido.mdx')
    expect(result.ok).toBe(false)
    if (result.ok) return

    const fields = result.issues.map((issue) => issue.field)
    expect(fields).toContain('slug')
    expect(fields).toContain('section')
    expect(fields).toContain('date')
    expect(fields).toContain('summary')
    expect(fields).toContain('tags[1]')
    expect(fields).toContain('visuals[0].alt')
    expect(result.issues.some((issue) => issue.message.includes('campoDesconocido'))).toBe(true)

    // Reglas cruzadas del objeto (se evalúan cuando los campos base tienen tipos válidos)
    const crossFieldBroken = {
      ...VALID_FRONTMATTER,
      title: 'Título suficientemente extenso para superar los cuarenta caracteres exigidos',
      summary: 'Título suficientemente extenso para superar los cuarenta caracteres exigidos',
      isPlaceholder: true,
      placeholderNote: 'Corta',
      visuals: [
        {
          sectionId: 'contexto',
          caption: 'Primera frase válida asociada a contexto.',
        },
        {
          sectionId: 'contexto',
          caption: 'Segunda frase con sectionId duplicado en visuals.',
        },
      ],
    }
    const crossResult = parseArticleFrontmatter(
      crossFieldBroken,
      'src/content/articles/cruzado.mdx',
    )
    expect(crossResult.ok).toBe(false)
    if (crossResult.ok) return

    const crossFields = crossResult.issues.map((issue) => issue.field)
    expect(crossFields).toContain('summary')
    expect(crossFields).toContain('placeholderNote')
    expect(crossFields).toContain('visuals[1].sectionId')
  })

  it('falla al cargar módulos con slugs duplicados o desalineados del nombre de archivo', () => {
    const duplicateModules: Record<string, MdxArticleModule> = {
      '../content/articles/articulo-prueba-valido.mdx': {
        default: DummyMdxContent,
        frontmatter: VALID_FRONTMATTER,
      },
      '../content/articles/copia-duplicada.mdx': {
        default: DummyMdxContent,
        frontmatter: VALID_FRONTMATTER,
      },
    }

    expect(() => loadArticlesFromModules(duplicateModules)).toThrowError(ContentValidationError)

    try {
      loadArticlesFromModules(duplicateModules)
    } catch (error) {
      expect(error).toBeInstanceOf(ContentValidationError)
      if (error instanceof ContentValidationError) {
        expect(error.message).toContain('slug duplicado')
        expect(error.message).toContain('coincidir con el slug')
      }
    }
  })

  it('valida la existencia de assets locales cuando se provee assetExists', () => {
    const { issues } = validateArticleCollection(
      [
        {
          sourcePath: 'src/content/articles/articulo-prueba-valido.mdx',
          frontmatter: {
            ...VALID_FRONTMATTER,
            cover: '/images/articles/inexistente-cover.webp',
            visuals: [
              {
                sectionId: 'contexto',
                image: '/images/articles/inexistente-visual.webp',
                alt: 'Ilustración de prueba',
                caption: 'Frase de acompañamiento válida para el visual.',
              },
            ],
          },
          body: '## Contexto\n\nTexto de ejemplo.',
        },
      ],
      { assetExists: () => false },
    )

    expect(issues.some((issue) => issue.field === 'cover')).toBe(true)
    expect(issues.some((issue) => issue.field === 'visuals[0].image')).toBe(true)
  })
})
