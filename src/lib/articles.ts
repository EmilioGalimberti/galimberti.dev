import type { MDXContent } from 'mdx/types'
import {
  ContentValidationError,
  validateArticleCollection,
  type ArticleFrontmatter,
  type ArticleSection,
} from './content-schema.ts'
import type { ArticleHeading } from './rehype-heading-ids.ts'

/**
 * Loader MDX de artículos (F011).
 *
 * Carga los archivos `.mdx` compilados por `@mdx-js/rollup` +
 * `remark-mdx-frontmatter` mediante `import.meta.glob`, valida cada
 * frontmatter y unicidad de slugs con el esquema único de
 * `src/lib/content-schema.ts`, y expone funciones de lectura tipadas para el
 * router, prerender (F012), layout de artículos (F013/F014) y árbol (F015).
 */

export type MdxArticleModule = {
  default: MDXContent
  frontmatter: unknown
  headings?: readonly ArticleHeading[]
}

export type LoadedArticle = {
  sourcePath: string
  slug: string
  frontmatter: ArticleFrontmatter
  headings: readonly ArticleHeading[]
  Content: MDXContent
}

const SECTION_ORDER: Record<ArticleSection, number> = {
  raiz: 0,
  tronco: 1,
  fruto: 2,
}

function normalizeGlobSourcePath(rawPath: string): string {
  return rawPath.replace(/^\.\.\//, 'src/')
}

/**
 * Valida y ordena un mapa de módulos MDX (como el devuelto por
 * `import.meta.glob`). Lanza `ContentValidationError` ante campos inválidos o
 * slugs duplicados.
 */
export function loadArticlesFromModules(
  modules: Record<string, MdxArticleModule>,
): readonly LoadedArticle[] {
  const entries = Object.entries(modules)
    .sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
    .map(([rawPath, mod]) => ({
      sourcePath: normalizeGlobSourcePath(rawPath),
      frontmatter: mod.frontmatter,
      module: mod,
    }))

  const { articles, issues } = validateArticleCollection(
    entries.map(({ sourcePath, frontmatter }) => ({ sourcePath, frontmatter })),
  )

  if (issues.length > 0) {
    throw new ContentValidationError(issues)
  }

  const moduleBySource = new Map(entries.map((entry) => [entry.sourcePath, entry.module]))

  return articles
    .map((validated): LoadedArticle => {
      const mod = moduleBySource.get(validated.sourcePath)
      if (!mod || typeof mod.default !== 'function') {
        throw new ContentValidationError([
          {
            source: validated.sourcePath,
            field: 'default',
            message: 'El módulo MDX no exporta un componente React válido por defecto.',
          },
        ])
      }

      return {
        sourcePath: validated.sourcePath,
        slug: validated.frontmatter.slug,
        frontmatter: validated.frontmatter,
        headings: Array.isArray(mod.headings) ? mod.headings : [],
        Content: mod.default,
      }
    })
    .sort((a, b) => {
      const sectionDiff =
        SECTION_ORDER[a.frontmatter.section] - SECTION_ORDER[b.frontmatter.section]
      if (sectionDiff !== 0) return sectionDiff
      return a.slug.localeCompare(b.slug)
    })
}

const rawArticleModules = import.meta.glob<MdxArticleModule>('../content/articles/*.mdx', {
  eager: true,
})

const allLoadedArticles: readonly LoadedArticle[] = loadArticlesFromModules(rawArticleModules)

export function getAllArticles(
  options: { includeUnpublished?: boolean } = {},
): readonly LoadedArticle[] {
  if (options.includeUnpublished) return allLoadedArticles
  return allLoadedArticles.filter((article) => article.frontmatter.published)
}

export function getPublishedArticles(): readonly LoadedArticle[] {
  return getAllArticles({ includeUnpublished: false })
}

export function getPublishedArticleSlugs(): readonly string[] {
  return getPublishedArticles().map((article) => article.slug)
}

export function getArticleBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {},
): LoadedArticle | undefined {
  return getAllArticles(options).find((article) => article.slug === slug)
}

export function getArticlesBySection(
  section: ArticleSection,
  options: { includeUnpublished?: boolean } = {},
): readonly LoadedArticle[] {
  return getAllArticles(options).filter((article) => article.frontmatter.section === section)
}
