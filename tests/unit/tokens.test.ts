// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contrastRatio, hueDegrees, relativeLuminance, wcagMinimum } from '../../src/lib/contrast'

const stylesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/styles')
const tokensSource = readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8')
const baseSource = readFileSync(path.join(stylesDir, 'base.css'), 'utf8')

const tokens = new Map<string, string>()
for (const match of tokensSource.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
  const [, name, value] = match
  if (name && value) tokens.set(name, value.trim())
}

function token(name: string): string {
  const value = tokens.get(name)
  if (!value) throw new Error(`Falta el token --${name} en tokens.css`)
  return value
}

const contrastPairs: Array<
  [label: string, foreground: string, background: string, use: 'body' | 'large' | 'ui']
> = [
  ['texto primario sobre canvas', token('color-ink'), token('color-canvas'), 'body'],
  ['texto primario sobre surface', token('color-ink'), token('color-surface'), 'body'],
  ['texto primario sobre raised', token('color-ink'), token('color-raised'), 'body'],
  ['texto secundario sobre canvas', token('color-ink-muted'), token('color-canvas'), 'body'],
  ['etiqueta tenue sobre canvas', token('color-ink-faint'), token('color-canvas'), 'body'],
  ['enlace sobre canvas', token('color-brand'), token('color-canvas'), 'body'],
  ['enlace sobre surface', token('color-brand'), token('color-surface'), 'body'],
  ['hover del enlace sobre canvas', token('color-brand-hover'), token('color-canvas'), 'body'],
  ['texto sobre botón de acento', token('color-on-brand'), token('color-brand'), 'body'],
  ['anillo de foco sobre canvas', token('color-brand'), token('color-canvas'), 'ui'],
  ['borde funcional sobre canvas', token('color-line-strong'), token('color-canvas'), 'ui'],
  ['borde funcional sobre surface', token('color-line-strong'), token('color-surface'), 'ui'],
  ['tinta sobre tinte azul', token('color-ink'), token('color-tint'), 'body'],
]

describe('tokens de diseño (F003)', () => {
  it('centralizan color, tipografía, espaciado, radios, medidas y duraciones', () => {
    const required = [
      'color-canvas',
      'color-surface',
      'color-raised',
      'color-tint',
      'color-ink',
      'color-ink-muted',
      'color-ink-faint',
      'color-line',
      'color-line-strong',
      'color-brand',
      'color-brand-hover',
      'color-brand-pressed',
      'color-on-brand',
      'font-sans',
      'font-mono',
      'text-xs',
      'text-base',
      'text-lg',
      'text-display',
      'spacing',
      'radius-sm',
      'radius-md',
      'page-max',
      'page-gutter',
      'measure-prose',
      'section-gap',
      'duration-fast',
      'duration-base',
      'ease-out',
    ]
    expect(required.filter((name) => !tokens.has(name))).toEqual([])
  })

  it('Geist manda en la lectura y JetBrains Mono solo llega como fuente técnica', () => {
    expect(token('font-sans').startsWith("'Geist Variable'")).toBe(true)
    expect(token('font-sans')).toMatch(/sans-serif$/)
    expect(token('font-mono').startsWith("'JetBrains Mono Variable'")).toBe(true)
    expect(token('font-mono')).toMatch(/monospace$/)
  })

  it.each(contrastPairs)('contraste AA suficiente: %s', (_label, foreground, background, use) => {
    const ratio = contrastRatio(foreground, background)
    expect(ratio).toBeGreaterThanOrEqual(wcagMinimum[use])
  })

  it('respeta la identidad: carbón oscuro y acento azul', () => {
    expect(relativeLuminance(token('color-canvas'))).toBeLessThan(0.05)
    const hue = hueDegrees(token('color-brand'))
    expect(hue).toBeGreaterThan(200)
    expect(hue).toBeLessThan(230)
    // El hover aclara (tema oscuro), el pressed oscurece: ambos siguen siendo azules.
    expect(hueDegrees(token('color-brand-hover'))).toBeGreaterThan(200)
    expect(contrastRatio(token('color-brand-hover'), token('color-canvas'))).toBeGreaterThan(
      contrastRatio(token('color-brand'), token('color-canvas')),
    )
  })

  it('el CSS base no define componentes ni colores sueltos: todo pasa por tokens', () => {
    // Las clases de componente pertenecen a Tailwind; base.css solo toca elementos.
    expect(baseSource).not.toMatch(/^\s*\.[A-Za-z][\w-]*\s*\{/m)
    // Ningún color literal: si aparece uno, el token perdió su papel de fuente única.
    expect(baseSource).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(baseSource).toContain('var(--color-canvas)')
    expect(baseSource).toContain('var(--color-brand)')
  })

  it('declara reduced motion y color-scheme oscuro', () => {
    expect(baseSource).toContain('prefers-reduced-motion: reduce')
    expect(baseSource).toContain('color-scheme: dark')
  })
})
