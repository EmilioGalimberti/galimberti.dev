#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { treeDataset as defaultTreeDataset } from '../src/data/tree.ts'
import {
  formatContentIssues,
  validateArticleCollection,
} from '../src/lib/content-schema.ts'
import {
  articleFrontmatterToTreeReference,
  validateTreeData,
} from '../src/lib/tree-schema.ts'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(scriptDir, '..')

/**
 * Extrae el frontmatter YAML y el cuerpo de un archivo `.mdx` usando `yaml`
 * (mismo estándar YAML que `remark-mdx-frontmatter`).
 */
export function splitMdxFrontmatter(raw, sourcePath) {
  const normalized = raw.replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized)

  if (!match) {
    return {
      frontmatter: null,
      body: '',
      issues: [
        {
          source: sourcePath,
          field: 'frontmatter',
          message: 'Falta un bloque frontmatter YAML delimitado por --- al inicio del archivo.',
        },
      ],
    }
  }

  try {
    const parsed = parseYaml(match[1])
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        frontmatter: null,
        body: (match[2] ?? '').trim(),
        issues: [
          {
            source: sourcePath,
            field: 'frontmatter',
            message: 'El frontmatter YAML debe ser un objeto clave/valor.',
          },
        ],
      }
    }

    return {
      frontmatter: parsed,
      body: (match[2] ?? '').trim(),
      issues: [],
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      frontmatter: null,
      body: '',
      issues: [
        {
          source: sourcePath,
          field: 'frontmatter',
          message: `YAML inválido en frontmatter: ${detail}`,
        },
      ],
    }
  }
}

/**
 * Valida todos los artículos `.mdx` de un directorio usando el esquema único de
 * `src/lib/content-schema.ts` y verifica existencia de assets locales en `public/`.
 */
export function validateArticlesDirectory({
  articlesDir = path.join(rootDir, 'src/content/articles'),
  publicDir = path.join(rootDir, 'public'),
  baseDir = rootDir,
} = {}) {
  if (!existsSync(articlesDir)) {
    return {
      articles: [],
      issues: [
        {
          source: path.relative(baseDir, articlesDir).replace(/\\/g, '/') || articlesDir,
          field: 'directory',
          message: 'No existe el directorio de artículos MDX.',
        },
      ],
    }
  }

  const files = readdirSync(articlesDir)
    .filter((entry) => entry.endsWith('.mdx'))
    .sort()

  if (files.length === 0) {
    return {
      articles: [],
      issues: [
        {
          source: path.relative(baseDir, articlesDir).replace(/\\/g, '/') || articlesDir,
          field: 'articles',
          message: 'No se encontraron archivos .mdx para validar.',
        },
      ],
    }
  }

  const parseIssues = []
  const entries = []

  for (const file of files) {
    const fullPath = path.join(articlesDir, file)
    const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/')
    const sourcePath = relativePath.startsWith('..') ? file : relativePath
    const raw = readFileSync(fullPath, 'utf8')
    const split = splitMdxFrontmatter(raw, sourcePath)

    if (split.issues.length > 0) {
      parseIssues.push(...split.issues)
      continue
    }

    entries.push({
      sourcePath,
      frontmatter: split.frontmatter,
      body: split.body,
    })
  }

  const result = validateArticleCollection(entries, {
    requireFilenameMatchSlug: true,
    assetExists: (assetPublicPath) => {
      const target = path.join(publicDir, assetPublicPath.replace(/^\/+/, ''))
      return existsSync(target)
    },
  })

  return {
    articles: result.articles,
    issues: [...parseIssues, ...result.issues],
  }
}

/**
 * Carga un dataset del árbol desde un archivo `.json` o módulo `.ts`/`.js`/`.mjs`
 * para validar fixtures externos desde el CLI.
 */
async function loadTreeDatasetFile(treePath, baseDir = rootDir) {
  const relativePath = path.relative(baseDir, treePath).replace(/\\/g, '/')
  const sourcePath = relativePath.startsWith('..') ? path.basename(treePath) : relativePath

  if (!existsSync(treePath)) {
    return {
      dataset: null,
      sourcePath,
      issues: [
        {
          source: sourcePath,
          field: 'tree',
          message: 'No existe el archivo de datos del árbol indicado.',
        },
      ],
    }
  }

  try {
    if (treePath.endsWith('.json')) {
      const raw = readFileSync(treePath, 'utf8')
      return { dataset: JSON.parse(raw), sourcePath, issues: [] }
    }

    const mod = await import(`${pathToFileURL(treePath).href}?t=${Date.now()}`)
    const dataset = mod.treeDataset ?? mod.default
    return { dataset, sourcePath, issues: [] }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      dataset: null,
      sourcePath,
      issues: [
        {
          source: sourcePath,
          field: 'tree',
          message: `No se pudo leer el archivo del árbol: ${detail}`,
        },
      ],
    }
  }
}

/**
 * Valida artículos MDX y, cuando corresponde, la integridad del árbol frente a
 * esos artículos (`src/data/tree.ts` o `--tree <ruta>`).
 */
export async function validateContentProject({
  articlesDir = path.join(rootDir, 'src/content/articles'),
  publicDir = path.join(rootDir, 'public'),
  baseDir = rootDir,
  treePath = null,
  includeTree = true,
  requireAllSections = false,
} = {}) {
  const articleResult = validateArticlesDirectory({ articlesDir, publicDir, baseDir })

  if (!includeTree) {
    return {
      articles: articleResult.articles,
      tree: null,
      issues: articleResult.issues,
    }
  }

  let rawTreeDataset = defaultTreeDataset
  let treeSourcePath = 'src/data/tree.ts'

  if (treePath !== null) {
    const loaded = await loadTreeDatasetFile(treePath, baseDir)
    if (loaded.issues.length > 0) {
      return {
        articles: articleResult.articles,
        tree: null,
        issues: [...articleResult.issues, ...loaded.issues],
      }
    }
    rawTreeDataset = loaded.dataset
    treeSourcePath = loaded.sourcePath
  }

  const articleRefs = articleResult.articles.map((item) =>
    articleFrontmatterToTreeReference(item.frontmatter, item.sourcePath),
  )

  const treeResult = validateTreeData(rawTreeDataset, articleRefs, {
    sourcePath: treeSourcePath,
    requireAllPublishedArticlesLinked: true,
    requireAllSections,
    skipArticleRelationChecks: articleResult.issues.length > 0,
  })

  return {
    articles: articleResult.articles,
    tree: treeResult.tree,
    issues: [...articleResult.issues, ...treeResult.issues],
  }
}

function parseCliArgs(argv) {
  let articlesDir = path.join(rootDir, 'src/content/articles')
  let publicDir = path.join(rootDir, 'public')
  let treePath = null
  let hasCustomDir = false
  let disableTree = false

  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--dir' && argv[i + 1]) {
      articlesDir = path.resolve(argv[i + 1])
      hasCustomDir = true
      i += 1
    } else if (argv[i] === '--public-dir' && argv[i + 1]) {
      publicDir = path.resolve(argv[i + 1])
      i += 1
    } else if (argv[i] === '--tree' && argv[i + 1]) {
      treePath = path.resolve(argv[i + 1])
      i += 1
    } else if (argv[i] === '--no-tree') {
      disableTree = true
    }
  }

  const includeTree = disableTree ? false : treePath !== null ? true : !hasCustomDir
  const requireAllSections = !hasCustomDir && treePath === null

  return { articlesDir, publicDir, treePath, includeTree, requireAllSections }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isDirectRun) {
  const { articlesDir, publicDir, treePath, includeTree, requireAllSections } = parseCliArgs(
    process.argv.slice(2),
  )
  const { articles, tree, issues } = await validateContentProject({
    articlesDir,
    publicDir,
    treePath,
    includeTree,
    requireAllSections,
  })

  if (issues.length > 0) {
    console.error(formatContentIssues(issues))
    process.exit(1)
  }

  const published = articles.filter((item) => item.frontmatter.published).length
  const placeholders = articles.filter((item) => item.frontmatter.isPlaceholder).length
  const counts = {
    raiz: articles.filter((item) => item.frontmatter.section === 'raiz').length,
    tronco: articles.filter((item) => item.frontmatter.section === 'tronco').length,
    fruto: articles.filter((item) => item.frontmatter.section === 'fruto').length,
  }

  const articleSummary = `${articles.length} artículos (${published} publicados, ${placeholders} placeholders; raiz=${counts.raiz}, tronco=${counts.tronco}, fruto=${counts.fruto})`

  if (tree) {
    const nodeCounts = {
      raiz: tree.nodes.filter((node) => node.section === 'raiz').length,
      tronco: tree.nodes.filter((node) => node.section === 'tronco').length,
      fruto: tree.nodes.filter((node) => node.section === 'fruto').length,
    }
    console.log(
      `validate:content OK: ${articleSummary}; árbol: ${tree.nodes.length} nodos (raiz=${nodeCounts.raiz}, tronco=${nodeCounts.tronco}, fruto=${nodeCounts.fruto}, viewBox ${tree.viewBoxAttr}).`,
    )
  } else {
    console.log(`validate:content OK: ${articleSummary}.`)
  }
}
