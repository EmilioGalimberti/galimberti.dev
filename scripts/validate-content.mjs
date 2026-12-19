#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import {
  formatContentIssues,
  validateArticleCollection,
} from '../src/lib/content-schema.ts'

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

function parseCliArgs(argv) {
  let articlesDir = path.join(rootDir, 'src/content/articles')
  let publicDir = path.join(rootDir, 'public')

  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--dir' && argv[i + 1]) {
      articlesDir = path.resolve(argv[i + 1])
      i += 1
    } else if (argv[i] === '--public-dir' && argv[i + 1]) {
      publicDir = path.resolve(argv[i + 1])
      i += 1
    }
  }

  return { articlesDir, publicDir }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isDirectRun) {
  const { articlesDir, publicDir } = parseCliArgs(process.argv.slice(2))
  const { articles, issues } = validateArticlesDirectory({ articlesDir, publicDir })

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

  console.log(
    `validate:content OK: ${articles.length} artículos (${published} publicados, ${placeholders} placeholders; raiz=${counts.raiz}, tronco=${counts.tronco}, fruto=${counts.fruto}).`,
  )
}
