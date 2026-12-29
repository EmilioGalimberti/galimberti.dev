// @vitest-environment node
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import {
  heroHistoricalOriginal,
  heroOriginal,
  heroSubjectBoxes,
  heroVariantNames,
  heroVariants,
} from '../../src/data/hero'

/**
 * Asset pipeline del hero (F005 + F044, D023).
 *
 * Audita el manifiesto generado contra el disco: tanto el master LED dot-matrix
 * B&N activo (2688×1512) como el original histórico (`hero-original.jpg`)
 * permanecen intactos, cada archivo existe y mide lo declarado (evitando CLS),
 * ningún recorte pierde rostro/persona/notebook, la nomenclatura es consistente
 * y los pesos cumplen AVIF < WebP < JPEG dentro del presupuesto.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const heroDir = path.join(root, 'public', 'images', 'hero')
const sourceFile = path.join(root, heroOriginal.path)
const historicalOriginalFile = path.join(root, heroHistoricalOriginal.path)

/**
 * Márgenes calibrados para el master LED dot-matrix B&N hasta 1920px: cada
 * visitante moderno descarga un solo AVIF entre 37 y 180 kB (LCP ~118 kB en
 * 1600w), con orden estricto AVIF < WebP < JPEG en todas las variantes.
 */
const MAX_AVIF_BYTES = 190 * 1024
const MAX_FILE_BYTES = 560 * 1024
const MAX_TOTAL_AVIF_BYTES = 660 * 1024

/**
 * Formato real por cabecera de archivo. `sharp.metadata()` nombra al AVIF por su
 * contenedor (`heif`), así que la prueba seria es leer los bytes: JPEG `FFD8`,
 * WebP `RIFF....WEBP`, AVIF `ftyp` con marca `avif`/`avis`.
 */
function sniffFormat(file: string): string {
  const head = readFileSync(file).subarray(0, 16)
  if (head.subarray(0, 2).toString('hex') === 'ffd8') return 'jpeg'
  if (
    head.subarray(0, 4).toString('ascii') === 'RIFF' &&
    head.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return 'webp'
  if (head.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = head.subarray(8, 12).toString('ascii')
    if (brand === 'avif' || brand === 'avis') return 'avif'
  }
  return `otro:${head.subarray(0, 12).toString('hex')}`
}

const byVariant = new Map<string, typeof heroVariants>()
for (const entry of heroVariants) {
  byVariant.set(entry.variant, [...(byVariant.get(entry.variant) ?? []), entry])
}

describe('pipeline del hero (F005 + F044)', () => {
  it('preserva intactos tanto el master LED dot-matrix activo como hero-original.jpg histórico', () => {
    const sourceBytes = readFileSync(sourceFile)
    expect(createHash('sha256').update(sourceBytes).digest('hex')).toBe(heroOriginal.sha256)

    const historicalBytes = readFileSync(historicalOriginalFile)
    expect(createHash('sha256').update(historicalBytes).digest('hex')).toBe(
      heroHistoricalOriginal.sha256,
    )
    expect(statSync(historicalOriginalFile).size).toBe(233_667)
  })

  it('el master conserva 2688x1512 y nunca se sobrescribe como salida', async () => {
    const metadata = await sharp(sourceFile).metadata()
    expect([metadata.width, metadata.height]).toEqual([heroOriginal.width, heroOriginal.height])
    expect(heroVariants.every((entry) => !entry.name.includes('hero-original'))).toBe(true)
  })

  it('cada archivo del manifiesto existe y mide lo declarado', async () => {
    expect(heroVariants.length).toBe(21)

    for (const entry of heroVariants) {
      const file = path.join(heroDir, entry.name)
      expect(existsSync(file), `falta ${entry.name}`).toBe(true)
      expect(statSync(file).size, `${entry.name} pesa distinto que el manifiesto`).toBe(entry.bytes)

      const metadata = await sharp(file).metadata()
      expect([metadata.width, metadata.height], `${entry.name} dimensiones`).toEqual([
        entry.width,
        entry.height,
      ])
      expect(sniffFormat(file), `${entry.name} no es ${entry.format}`).toBe(
        entry.format === 'jpg' ? 'jpeg' : entry.format,
      )
    }
  })

  it('no hay archivos huérfanos en public/images/hero', () => {
    const declared = new Set(heroVariants.map((entry) => entry.name))
    expect(readdirSync(heroDir).filter((name) => !declared.has(name))).toEqual([])
  })

  it('los recortes conservan rostro, persona y notebook', () => {
    for (const entry of heroVariants) {
      const { crop } = entry
      for (const [subject, [x0, y0, x1, y1]] of Object.entries(heroSubjectBoxes)) {
        const contained =
          crop.left <= x0 &&
          crop.top <= y0 &&
          crop.left + crop.width >= x1 &&
          crop.top + crop.height >= y1
        expect(contained, `${entry.variant} pierde ${subject}`).toBe(true)
      }
    }
  })

  it('ninguna variante escala hacia arriba ni sale del master', () => {
    for (const entry of heroVariants) {
      expect(entry.width, `${entry.name} ancho`).toBeLessThanOrEqual(entry.crop.width)
      expect(entry.height, `${entry.name} alto`).toBeLessThanOrEqual(entry.crop.height)
      expect(entry.crop.left + entry.crop.width).toBeLessThanOrEqual(heroOriginal.width)
      expect(entry.crop.top + entry.crop.height).toBeLessThanOrEqual(heroOriginal.height)
    }
  })

  it('nombres, rutas y formatos son consistentes', () => {
    for (const entry of heroVariants) {
      expect(entry.name).toMatch(/^hero-(desktop|portrait|mobile)-\d+\.(avif|webp|jpg)$/)
      expect(entry.src).toBe(`/images/hero/${entry.name}`)
      expect(entry.variant).toBe(entry.name.replace(/\.(avif|webp|jpg)$/, ''))
      expect((byVariant.get(entry.variant) ?? []).map((item) => item.format).sort()).toEqual([
        'avif',
        'jpg',
        'webp',
      ])
    }
    expect([...heroVariantNames].sort()).toEqual(
      [
        'hero-desktop-1920',
        'hero-desktop-1600',
        'hero-desktop-1280',
        'hero-desktop-960',
        'hero-portrait-900',
        'hero-mobile-630',
        'hero-mobile-470',
      ].sort(),
    )
  })

  it('AVIF pesa menos que WebP y WebP menos que JPEG en la misma variante', () => {
    const sourceSize = statSync(sourceFile).size
    for (const [variant, entries] of byVariant) {
      const size = (format: string) => entries.find((entry) => entry.format === format)?.bytes ?? 0
      expect(size('avif'), `${variant} avif vs webp`).toBeLessThan(size('webp'))
      expect(size('webp'), `${variant} webp vs jpg`).toBeLessThan(size('jpg'))
      expect(size('avif'), `${variant} avif vs master`).toBeLessThan(sourceSize)
    }
  })

  it('respeta el presupuesto de pesos', () => {
    const totalAvif = heroVariants
      .filter((entry) => entry.format === 'avif')
      .reduce((sum, entry) => sum + entry.bytes, 0)
    expect(totalAvif).toBeLessThanOrEqual(MAX_TOTAL_AVIF_BYTES)

    for (const entry of heroVariants) {
      expect(entry.bytes, `${entry.name} pesado`).toBeLessThanOrEqual(MAX_FILE_BYTES)
      if (entry.format === 'avif') {
        expect(entry.bytes, `${entry.name} AVIF pesado`).toBeLessThanOrEqual(MAX_AVIF_BYTES)
      }
    }

    // El probable LCP en 1440px (1600w AVIF) se mantiene liviano (~118 kB).
    expect(
      byVariant.get('hero-desktop-1600')?.find((e) => e.format === 'avif')?.bytes,
    ).toBeLessThan(130 * 1024)
  })

  it('el ladder por clase cubre desde 320px hasta Full HD 1920px', () => {
    const widths = (prefix: string) =>
      [
        ...new Set(
          heroVariants
            .filter((entry) => entry.variant.startsWith(prefix))
            .map((entry) => entry.width),
        ),
      ].sort((a, b) => a - b)

    expect(widths('hero-desktop')).toEqual([960, 1280, 1600, 1920])
    expect(widths('hero-portrait')).toEqual([900])
    expect(widths('hero-mobile')).toEqual([470, 630])
  })
})
