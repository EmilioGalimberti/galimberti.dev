// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'

const testDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(testDir, '../..')
const validatorPath = path.join(repoRoot, 'scripts', 'validate-content.mjs')

const sandboxes: string[] = []

function validArticleMdx(
  overrides: { slug?: string; extraFrontmatter?: string; body?: string } = {},
): string {
  const slug = overrides.slug ?? 'articulo-valido-demo'
  const extra = overrides.extraFrontmatter ? `${overrides.extraFrontmatter}\n` : ''
  const body =
    overrides.body ??
    `## Contexto\n\nPárrafo de demostración válido.\n\n## Reflexión\n\nCierre claro de prueba.\n`

  return `---
title: 'Artículo de prueba para el validador CLI'
slug: '${slug}'
summary: 'Resumen de prueba con extensión adecuada para verificar el comando validate:content.'
section: 'raiz'
date: '2026-12-18'
tags: ['prueba', 'prototipo']
published: true
isPlaceholder: true
placeholderNote: 'Artículo de demostración temporal utilizado solo por los tests del validador.'
${extra}visuals:
  - sectionId: 'contexto'
    caption: 'Frase asociada a la sección contexto del artículo de prueba.'
  - sectionId: 'reflexion'
    caption: 'Frase asociada a la sección reflexión con tilde normalizada.'
---

${body}`
}

function runValidatorInSandbox(
  files: Record<string, string>,
  publicFiles: Record<string, string> = {},
): { status: number | null; output: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'galimberti-content-'))
  sandboxes.push(dir)

  const articlesDir = path.join(dir, 'articles')
  const publicDir = path.join(dir, 'public')
  mkdirSync(articlesDir, { recursive: true })
  mkdirSync(publicDir, { recursive: true })

  for (const [name, content] of Object.entries(files)) {
    writeFileSync(path.join(articlesDir, name), content, 'utf8')
  }
  for (const [relPath, content] of Object.entries(publicFiles)) {
    const fullPath = path.join(publicDir, relPath)
    mkdirSync(path.dirname(fullPath), { recursive: true })
    writeFileSync(fullPath, content, 'utf8')
  }

  const result = spawnSync(
    process.execPath,
    [validatorPath, '--dir', articlesDir, '--public-dir', publicDir],
    { encoding: 'utf8' },
  )

  return {
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  }
}

afterAll(() => {
  for (const dir of sandboxes) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('validador CLI de contenido (npm run validate:content)', () => {
  it('valida los artículos reales del repositorio sin errores', () => {
    const result = spawnSync(process.execPath, [validatorPath], { encoding: 'utf8' })
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`

    expect(result.status).toBe(0)
    expect(output).toContain('validate:content OK: 10 artículos')
  })

  it('acepta un artículo válido en sandbox y verifica assets existentes en public/', () => {
    const mdx = validArticleMdx({
      extraFrontmatter: `cover: '/images/test/cover.webp'`,
    })
    const { status, output } = runValidatorInSandbox(
      { 'articulo-valido-demo.mdx': mdx },
      { 'images/test/cover.webp': 'stub' },
    )

    expect(status).toBe(0)
    expect(output).toContain('validate:content OK: 1 artículos')
  })

  it('falla con mensaje claro cuando dos archivos declaran el mismo slug', () => {
    const { status, output } = runValidatorInSandbox({
      'articulo-valido-demo.mdx': validArticleMdx({ slug: 'articulo-valido-demo' }),
      'otro-archivo.mdx': validArticleMdx({ slug: 'articulo-valido-demo' }),
    })

    expect(status).toBe(1)
    expect(output).toContain('slug duplicado')
    expect(output).toContain('articulo-valido-demo')
  })

  it('falla cuando un visual apunta a una sección inexistente o falta un asset en public/', () => {
    const broken = validArticleMdx({
      extraFrontmatter: `cover: '/images/test/falta.webp'`,
      body: '## Solo contexto\n\nNo existe la sección reflexión ni contexto exacto.\n',
    })
    const { status, output } = runValidatorInSandbox({ 'articulo-valido-demo.mdx': broken })

    expect(status).toBe(1)
    expect(output).toContain('no coincide con ningún encabezado')
    expect(output).toContain('no existe en public/')
  })

  it('falla con error comprensible ante YAML mal formado o sin frontmatter', () => {
    const { status, output } = runValidatorInSandbox({
      'roto.mdx': '---\ntitle: [sin cerrar\n---\n\n## Contexto\n',
    })

    expect(status).toBe(1)
    expect(output).toContain('YAML inválido en frontmatter')
  })
})
