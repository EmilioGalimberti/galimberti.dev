// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { heroSubjectBoxes } from '../../src/data/hero'
import { heroBuckets, heroObjectPosition, heroVariant } from '../../src/lib/hero'
import {
  heroCursorFaceMask,
  heroHalftone,
  heroHalftoneAnchor,
  heroHalftoneBand,
  heroHalftoneHole,
  heroHalftoneMask,
} from '../../src/lib/halftone'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const css = readFileSync(path.join(root, 'src/styles/hero.css'), 'utf8')

/**
 * Geometría del campo interactivo y máscaras de protección del hero (F008 + F044, D023).
 *
 * La pieza definitiva del hero incorpora su propia trama LED dot-matrix B&N
 * en el master 2688×1512, por lo que en reposo no se superpone una segunda
 * retícula oscura (evita moiré). Acá se verifica que la geometría del campo
 * interactivo, el hueco de protección del rostro y las máscaras SVG sigan
 * sincronizados con las cajas medidas del master y las reglas de `hero.css`.
 */

function decode(uri: string): string {
  expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true)
  expect(uri.endsWith('")')).toBe(true)
  return decodeURIComponent(uri.slice('url("data:image/svg+xml,'.length, -2))
}

describe('geometría del campo interactivo (F008 + F044)', () => {
  it('existe para los tres buckets con pitch creciente y radio consistente', () => {
    for (const bucket of heroBuckets) {
      const { pitch, radius, fieldPitch } = heroHalftone[bucket.id]
      expect(pitch).toBeGreaterThan(0)
      expect(fieldPitch).toBeGreaterThanOrEqual(8)
      expect(radius * 2).toBeLessThan(pitch / Math.SQRT2)
    }
    expect(heroHalftone.phone.fieldPitch).toBeLessThan(heroHalftone.tall.fieldPitch)
    expect(heroHalftone.tall.fieldPitch).toBeLessThan(heroHalftone.wide.fieldPitch)
  })

  it('la banda tonal deja libre de tinta la franja inferior del texto', () => {
    expect(heroHalftoneBand[0]?.[0]).toBe(0)
    expect(heroHalftoneBand.at(-1)?.[0]).toBe(1)

    const lower = heroHalftoneBand.filter(([position]) => position >= 0.8)
    expect(lower.length).toBeGreaterThan(0)
    for (const [, alpha] of lower) expect(alpha).toBe(0)
  })
})

describe('hueco sobre el rostro', () => {
  it.each(heroBuckets.map((bucket) => [bucket.id, bucket]))(
    '%s cubre la caja medida',
    (_id, bucket) => {
      const hole = heroHalftoneHole(bucket)
      const [x0, y0, x1, y1] = heroSubjectBoxes.rostro
      const crop = heroVariant(bucket.variants.at(-1)!, 'avif').crop

      expect(hole.cx - hole.rx).toBeLessThanOrEqual(x0 - crop.left)
      expect(hole.cy - hole.ry).toBeLessThanOrEqual(y0 - crop.top)
      expect(hole.cx + hole.rx).toBeGreaterThanOrEqual(x1 - crop.left)
      expect(hole.cy + hole.ry).toBeGreaterThanOrEqual(y1 - crop.top)

      expect(hole.feather).toBeGreaterThan(0)
      expect(hole.feather).toBeLessThan(Math.min(hole.rx, hole.ry) / 2)
    },
  )

  it('queda adentro del recorte de cada bucket', () => {
    for (const bucket of heroBuckets) {
      const crop = heroVariant(bucket.variants.at(-1)!, 'avif').crop
      const hole = heroHalftoneHole(bucket)
      expect(hole.cx - hole.rx).toBeGreaterThan(-crop.width)
      expect(hole.cx + hole.rx).toBeLessThan(crop.width * 2)
      expect(hole.cy + hole.ry).toBeLessThan(crop.height * 2)
    }
  })
})

describe('máscaras SVG generadas', () => {
  const faceMaskUri = heroCursorFaceMask(heroBuckets[2]!)
  const faceMaskSvg = decode(faceMaskUri)
  const halftoneSvg = decode(heroHalftoneMask(heroBuckets[2]!))

  it('son URI-seguras: sin `#`, `<` o comillas sin escapar', () => {
    for (const uri of [faceMaskUri, heroHalftoneMask(heroBuckets[2]!)]) {
      expect(uri.match(/#/g)).toBeNull()
      expect(uri).not.toContain('<')
      expect(uri).not.toContain('data:image/svg+xml,data:')
    }
  })

  it('declaran el viewBox del recorte del master, no el del elemento', () => {
    const crop = heroVariant('hero-desktop-1920', 'avif').crop
    expect(faceMaskSvg).toContain(`viewBox="0 0 ${crop.width} ${crop.height}"`)
    expect(faceMaskSvg).toContain(`width="${crop.width}"`)
    expect(faceMaskSvg).toContain(`height="${crop.height}"`)
    expect(halftoneSvg).toContain(`viewBox="0 0 ${crop.width} ${crop.height}"`)
  })

  it('protegen el rostro con hueco emplumado y desvanecen el borde inferior del texto', () => {
    const hole = heroHalftoneHole(heroBuckets[2]!)
    expect(faceMaskSvg).toContain(
      `<ellipse cx="${hole.cx}" cy="${hole.cy}" rx="${hole.rx}" ry="${hole.ry}" fill="#000"`,
    )
    expect(faceMaskSvg).toContain(`<feGaussianBlur stdDeviation="${hole.feather}"/>`)
    expect(faceMaskSvg).toContain('id="copyGuard"')
  })

  it('no introducen Canvas ni WebGL (D007)', () => {
    expect(faceMaskSvg.toLowerCase()).not.toMatch(/canvas|webgl|shader|imagehref[^>]*png/)
  })

  it('anclan la máscara donde ancla la fotografía', () => {
    expect(heroHalftoneAnchor(heroBuckets[0]!)).toBe('center bottom')
    expect(heroHalftoneAnchor(heroBuckets[2]!)).toBe('center center')
    for (const bucket of heroBuckets) {
      const expected =
        heroObjectPosition[bucket.id] === 'bottom' ? 'center bottom' : 'center center'
      expect(heroHalftoneAnchor(bucket), bucket.id).toBe(expected)
    }
  })
})

describe('hero.css pinta la matriz ortogonal sin colores literales ni animaciones ociosas', () => {
  it('mantiene ocultas por defecto las capas del cursor y las activa por bucket bajo puntero fino', () => {
    expect(css).toMatch(/\.hero-cursor-field\s*\{[\s\S]*?display:\s*none/)
    expect(css).toMatch(/\.hero-cursor-chroma\s*\{[\s\S]*?display:\s*none/)
    for (const bucket of heroBuckets) {
      expect(css).toContain(`data-hero-bucket='${bucket.id}'`)
    }
  })

  it('usa variables de geometría y matriz ortogonal cuadrada alineada al LED dot-matrix', () => {
    expect(css).toContain('var(--hero-field-pitch)')
    expect(css).toContain('var(--hero-cursor-face-mask)')
    expect(css).toContain('var(--hero-halftone-mask-position)')
    expect(css).toContain('background-size: var(--hero-field-pitch) var(--hero-field-pitch)')
  })

  it('respeta los tokens: sin color literal de pintura ni animaciones CSS ociosas', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(css).toContain('var(--color-canvas)')
    expect(css).toContain('var(--color-brand)')
    expect(css).not.toMatch(/animation|transition/)
  })
})
