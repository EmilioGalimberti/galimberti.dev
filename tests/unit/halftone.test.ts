// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { heroSubjectBoxes } from '../../src/data/hero'
import { heroBuckets, heroObjectPosition, heroVariant } from '../../src/lib/hero'
import {
  heroHalftone,
  heroHalftoneAnchor,
  heroHalftoneBand,
  heroHalftoneHole,
  heroHalftoneMask,
} from '../../src/lib/halftone'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const css = readFileSync(path.join(root, 'src/styles/hero.css'), 'utf8')

/**
 * Geometría del semitono estático (F008).
 *
 * El criterio fuerte de esta feature es perceptual («halftone, no ruido ni moiré»),
 * así que acá se fija lo que la hace predecible: que el lattice no se cierre, que
 * la banda deje limpia la franja del texto, que el hueco contenga la caja medida del
 * rostro, y que el SVG generado sea URI-valido y espeje lo que pinta el CSS.
 */

function decode(uri: string): string {
  expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true)
  expect(uri.endsWith('")')).toBe(true)
  return decodeURIComponent(uri.slice('url("data:image/svg+xml,'.length, -2))
}

describe('geometría del lattice (F008)', () => {
  it('existe para los tres buckets y los puntos nunca se tocan', () => {
    for (const bucket of heroBuckets) {
      const { pitch, radius } = heroHalftone[bucket.id]
      expect(pitch).toBeGreaterThan(0)
      // Dos subretículas desplazadas media celda: si el radio llega a la mitad de la
      // diagonal la trama se cierra y deja de leerse como puntos (se ve como velo).
      expect(radius * 2).toBeLessThan(pitch / Math.SQRT2)
    }
  })

  it('la retícula crece con la pantalla y el pitch es mayor que 2 px', () => {
    expect(heroHalftone.phone.pitch).toBeLessThan(heroHalftone.tall.pitch)
    expect(heroHalftone.tall.pitch).toBeLessThan(heroHalftone.wide.pitch)
    // Por debajo de ~6 px el patrón aliaea con el detalle de la foto (moiré).
    expect(heroHalftone.phone.pitch).toBeGreaterThanOrEqual(6)
  })
})

describe('banda tonal', () => {
  it('crece de arriba hacia abajo hasta desaparecer donde vive el texto', () => {
    expect(heroHalftoneBand[0]?.[0]).toBe(0)
    expect(heroHalftoneBand.at(-1)?.[0]).toBe(1)

    const positions = heroHalftoneBand.map(([position]) => position)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)

    for (const [, alpha] of heroHalftoneBand) {
      expect(alpha).toBeGreaterThanOrEqual(0)
      expect(alpha).toBeLessThanOrEqual(1)
    }

    // El tramo inferior (nombre, rol, scrim) tiene que estar libre de tinta.
    const lower = heroHalftoneBand.filter(([position]) => position >= 0.8)
    expect(lower.length).toBeGreaterThan(0)
    for (const [, alpha] of lower) expect(alpha).toBe(0)

    // Y arriba es donde más se ve: la franja de altas luces es la más densa.
    const max = Math.max(...heroHalftoneBand.map(([, alpha]) => alpha))
    expect(heroHalftoneBand.some(([position, alpha]) => alpha === max && position < 0.55)).toBe(
      true,
    )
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

      // Con plumas: si el radio de desenfoque fuera comparables al hueco, la máscara
      // se comería la cara entera en vez de dejarla nítida.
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

describe('máscara SVG generada', () => {
  const svg = decode(heroHalftoneMask(heroBuckets[2]!))

  it('es URI-segura: sin `#`, `<` o comillas sin escapar', () => {
    const uri = heroHalftoneMask(heroBuckets[2]!)
    // Un `#` literal (los `url(#feather)` internos lo usan) rompería la URL del data URI.
    expect(uri.match(/#/g)).toBeNull()
    expect(uri).not.toContain('<')
    expect(uri).not.toContain('data:image/svg+xml,data:')
  })

  it('declara el viewBox del recorte, no el del elemento', () => {
    const crop = heroVariant('hero-desktop-1600', 'avif').crop
    expect(svg).toContain(`viewBox="0 0 ${crop.width} ${crop.height}"`)
    expect(svg).toContain(`width="${crop.width}"`)
    expect(svg).toContain(`height="${crop.height}"`)
  })

  it('lleva la banda y el hueco con los números de la librería', () => {
    for (const [position, alpha] of heroHalftoneBand) {
      expect(svg).toContain(
        `<stop offset="${position}" stop-color="#fff" stop-opacity="${alpha}"/>`,
      )
    }
    const hole = heroHalftoneHole(heroBuckets[2]!)
    expect(svg).toContain(
      `<ellipse cx="${hole.cx}" cy="${hole.cy}" rx="${hole.rx}" ry="${hole.ry}" fill="#000"`,
    )
    expect(svg).toContain(`<feGaussianBlur stdDeviation="${hole.feather}"/>`)
    // El rect final es lo que entrega el alpha: banda recortada por el hueco.
    expect(svg).toContain('fill="url(#band)" mask="url(#face)"')
  })

  it('no introduce Canvas ni WebGL (D007 / criterio 2 de F008)', () => {
    expect(svg.toLowerCase()).not.toMatch(/canvas|webgl|shader|imagehref[^>]*png/)
    expect(heroHalftoneMask(heroBuckets[0]!)).toContain('data:image/svg+xml,')
  })

  it('ancla la máscara donde ancla la fotografía', () => {
    expect(heroHalftoneAnchor(heroBuckets[0]!)).toBe('center bottom')
    expect(heroHalftoneAnchor(heroBuckets[2]!)).toBe('center center')
    for (const bucket of heroBuckets) {
      const expected =
        heroObjectPosition[bucket.id] === 'bottom' ? 'center bottom' : 'center center'
      expect(heroHalftoneAnchor(bucket), bucket.id).toBe(expected)
    }
  })
})

describe('hero.css pinta lo que describe la librería', () => {
  it('activa exactamente una capa por bucket, con la condición de ese bucket', () => {
    for (const bucket of heroBuckets) {
      const block = new RegExp(
        `@media ${bucket.media.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[\\s\\S]*?\\[data-hero-bucket=['"]${bucket.id}['"]\\]\\s*\\{\\s*display: block`,
      )
      expect(css, `falta el activation de ${bucket.id}`).toMatch(block)
    }
    // La base oculta todo: si esto se borra, las tres capas pintan encima.
    expect(css).toMatch(/\.hero-halftone\s*\{[\s\S]*?display:\s*none/)
  })

  it('usa las variables de geometría y no valores sueltos', () => {
    expect(css).toContain('var(--hero-dot-pitch)')
    expect(css).toContain('var(--hero-dot-radius)')
    expect(css).toContain('var(--hero-halftone-mask)')
    expect(css).toContain('var(--hero-halftone-mask-position)')
    // Lattice diamante: dos subretículas, no una cuadrícula ortogonal.
    expect(css).toMatch(/background-position:\s*0 0,\s*calc\(var\(--hero-dot-pitch\) \/ 2\)/)
  })

  it('respeta los tokens: sin color literal de pintura', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(css).toContain('var(--color-canvas)')
  })

  it('define la variante estática de puntero grueso y no anima nada', () => {
    expect(css).toMatch(/@media \(hover: none\)\s*\{\s*\.hero-halftone\s*\{\s*opacity:/)
    // F008 es textura fija: si aparece una animación, invade el terreno de F009.
    expect(css).not.toMatch(/animation|transition/)
  })
})
