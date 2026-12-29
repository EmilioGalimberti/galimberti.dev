import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import mdx from '@mdx-js/rollup'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import { defineConfig, type Plugin } from 'vite'
import { parse as parseYaml } from 'yaml'
import { treeDataset } from './src/data/tree.ts'
import {
  ContentValidationError,
  validateArticleCollection,
  type ArticleValidationInput,
  type ContentValidationIssue,
} from './src/lib/content-schema.ts'
import { rehypeAsciiHeadingIds } from './src/lib/rehype-heading-ids.ts'
import { articleFrontmatterToTreeReference, validateTreeData } from './src/lib/tree-schema.ts'

const ARTICLES_DIR = path.resolve(import.meta.dirname, 'src/content/articles')
const PUBLIC_DIR = path.resolve(import.meta.dirname, 'public')
const DIST_DIR = path.resolve(import.meta.dirname, 'dist')

function readAndValidateContentOnDisk(): void {
  if (!existsSync(ARTICLES_DIR)) return

  const files = readdirSync(ARTICLES_DIR)
    .filter((entry) => entry.endsWith('.mdx'))
    .sort()

  const issues: ContentValidationIssue[] = []
  const entries: ArticleValidationInput[] = []

  for (const file of files) {
    const fullPath = path.join(ARTICLES_DIR, file)
    const sourcePath = `src/content/articles/${file}`
    const normalized = readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n')
    const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized)

    if (!match) {
      issues.push({
        source: sourcePath,
        field: 'frontmatter',
        message: 'Falta un bloque frontmatter YAML delimitado por --- al inicio del archivo.',
      })
      continue
    }

    try {
      const frontmatter: unknown = parseYaml(match[1] ?? '')
      entries.push({
        sourcePath,
        frontmatter,
        body: (match[2] ?? '').trim(),
      })
    } catch (error) {
      issues.push({
        source: sourcePath,
        field: 'frontmatter',
        message: `YAML inválido en frontmatter: ${error instanceof Error ? error.message : String(error)}`,
      })
    }
  }

  const result = validateArticleCollection(entries, {
    requireFilenameMatchSlug: true,
    assetExists: (assetPublicPath) =>
      existsSync(path.join(PUBLIC_DIR, assetPublicPath.replace(/^\/+/, ''))),
  })

  const articleIssues = [...issues, ...result.issues]
  const articleRefs = result.articles.map((item) =>
    articleFrontmatterToTreeReference(item.frontmatter, item.sourcePath),
  )
  const treeResult = validateTreeData(treeDataset, articleRefs, {
    sourcePath: 'src/data/tree.ts',
    requireAllPublishedArticlesLinked: true,
    requireAllSections: true,
    skipArticleRelationChecks: articleIssues.length > 0,
  })

  const allIssues = [...articleIssues, ...treeResult.issues]
  if (allIssues.length > 0) {
    throw new ContentValidationError(allIssues)
  }
}

/**
 * Valida todos los artículos MDX y la integridad referencial del árbol al
 * iniciar el build y cuando cambian artículos en dev, usando los esquemas
 * canónicos de `src/lib/content-schema.ts` y `src/lib/tree-schema.ts`.
 */
function contentValidationPlugin(): Plugin {
  return {
    name: 'galimberti-content-validation',
    buildStart() {
      readAndValidateContentOnDisk()
    },
    handleHotUpdate({ file }) {
      if (path.resolve(file).startsWith(ARTICLES_DIR) && file.endsWith('.mdx')) {
        readAndValidateContentOnDisk()
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          next()
          return
        }
        const parsed = new URL(req.url, 'http://localhost')
        const pathname = decodeURIComponent(parsed.pathname)
        if (pathname !== '/' && !pathname.endsWith('/') && !path.extname(pathname)) {
          const nestedIndex = path.join(DIST_DIR, pathname.replace(/^\/+/, ''), 'index.html')
          if (existsSync(nestedIndex)) {
            req.url = `${parsed.pathname}/index.html${parsed.search}`
          }
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    contentValidationPlugin(),
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }]],
        rehypePlugins: [rehypeAsciiHeadingIds],
      }),
    },
    react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }),
    tailwindcss(),
  ],
})
