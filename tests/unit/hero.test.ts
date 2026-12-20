// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { heroSubjectBoxes, heroVariants } from '../../src/data/hero'
import {
  heroBucketForViewport,
  heroBuckets,
  heroCoveredFraction,
  heroImgAttrs,
  heroObjectPosition,
  heroOverlap,
  heroPreloadLinks,
  heroScrimMedia,
  heroSrcset,
  heroSubjectBox,
  heroVariant,
  heroVariantBySrc,
  heroWideBucket,
} from '../../src/lib/hero'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const html = readFileSync(path.join(root, 'index.html'), 'utf8')
const css = readFileSync(path.join(root, 'src/styles/hero.css'), 'utf8')

/**
 * Geometría y selección de variantes del hero (F007) sobre el manifiesto de F005.
 *
 * Acá se audita lo que no necesita navegador: que los `srcset` salgan del
 * manifiesto y no de strings copiados, que un viewport caiga en el bucket
 * correcto, que la proyección de las cajas del sujeto sea exacta y que
 * `index.html`/`hero.css` no se despeguen de `src/lib/hero.ts`.
 */

describe('buckets del hero (F007)', () => {
  it('usa solo variantes que existen en el manifiesto, en los tres formatos', () => {
    for (const bucket of heroBuckets) {
      expect(bucket.variants.length, bucket.id).toBeGreaterThan(0)
      for (const name of bucket.variants) {
        for (const format of ['avif', 'webp', 'jpg'] as const) {
          expect(() => heroVariant(name, format), `${name}.${format}`).not.toThrow()
        }
      }
    }
  })

  it.each([
    [1440, 900, 'wide'],
    [1280, 800, 'wide'],
    [1024, 768, 'wide'],
    [900, 900, 'wide'],
    [768, 1024, 'tall'],
    [1024, 1366, 'tall'],
    [640, 400, 'wide'],
    [639, 1200, 'phone'],
    [390, 844, 'phone'],
    [320, 568, 'phone'],
  ])('%dx%d cae en %s', (width, height, id) => {
    expect(heroBucketForViewport(width, height).id).toBe(id)
  })

  it('no solapa buckets: dos condiciones que calzan a la vez duplicarían el preload', () => {
    // El preload evalúa todos los `media`, no gana el primero como <source>.
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [768, 1024],
      [900, 900],
      [639, 320],
      [640, 320],
      [320, 568],
      [320, 320],
    ] as const) {
      const matched = heroBuckets.filter((bucket) => {
        if (width <= 639.984) return bucket.id === 'phone'
        return (height > width ? 'tall' : 'wide') === bucket.id
      })
      expect(
        matched.map((bucket) => bucket.id),
        `${width}x${height}`,
      ).toEqual([heroBucketForViewport(width, height).id])
    }
  })

  it('los srcset salen del manifiesto, ordenados y con descriptor w', () => {
    expect(heroSrcset(heroWideBucket, 'avif')).toBe(
      '/images/hero/hero-desktop-960.avif 960w, /images/hero/hero-desktop-1280.avif 1280w, /images/hero/hero-desktop-1600.avif 1600w, /images/hero/hero-desktop-1920.avif 1920w',
    )
    expect(heroSrcset(heroBucketForViewport(320, 568), 'webp')).toBe(
      '/images/hero/hero-mobile-470.webp 470w, /images/hero/hero-mobile-630.webp 630w',
    )
  })

  it('un nombre de variante inexistente rompe en vez de emitir un srcset roto', () => {
    expect(() => heroVariant('hero-desktop-2560', 'avif')).toThrow(/images:hero/)
    expect(() => heroSrcset({ ...heroWideBucket, variants: ['no-es'] }, 'avif')).toThrow(
      /no-es\.avif/,
    )
  })
})

describe('index.html espeja los buckets (F007)', () => {
  const links = [...html.matchAll(/<link\b[^>]*rel="preload"[^>]*>/g)].map((match) =>
    Object.fromEntries(
      [...match[0].matchAll(/(\w+)="([^"]*)"/g)].map(
        ([, key, value]) => [key, value] as [string, string],
      ),
    ),
  )

  it('declara un preload por bucket, con el mismo media y srcset', () => {
    const expected = heroPreloadLinks()
    expect(links).toHaveLength(expected.length)
    for (const entry of expected) {
      const found = links.filter((link) => link.media === entry.media)
      expect(found, `falta el preload de ${entry.media}`).toHaveLength(1)
      expect(found[0]?.imagesrcset).toBe(entry.imagesrcset)
      expect(found[0]?.imagesizes).toBe(entry.imagesizes)
      expect(found[0]?.as).toBe('image')
      expect(found[0]?.type).toBe('image/avif')
    }
  })

  it('no prevalida un formato que el <picture> no usaría', () => {
    // AVIF es el primer <source>; prevalidar JPEG sería pagar dos fotos.
    for (const link of links) expect(link.imagesrcset).toContain('.avif')
  })

  it('solo los archivos del manifiesto aparecen en el preload', () => {
    const declared = new Set(heroVariants.map((entry) => entry.src))
    for (const link of links) {
      for (const part of (link.imagesrcset ?? '').split(',')) {
        const src = part.trim().split(' ')[0] ?? ''
        expect(declared.has(src), `src huérfano en preload: ${src}`).toBe(true)
      }
    }
  })
})

describe('hero.css sigue la misma geometría que los buckets', () => {
  it('la condición del degradado horizontal es la del bucket ancho', () => {
    expect(heroScrimMedia.wide).toBe(heroWideBucket.media)
    expect(css).toContain(`@media ${heroScrimMedia.wide}`)
  })

  it('no introduce colores literales: todo sale de los tokens', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(css).toContain('var(--color-canvas)')
  })

  it('anccla la foto abajo solo en el teléfono, y el CSS lo declara', () => {
    expect(heroObjectPosition).toEqual({ phone: 'bottom', tall: 'center', wide: 'center' })
    expect(css).toContain(`@media ${heroScrimMedia.phone}`)
    expect(css).toMatch(/\.hero-media\s*\{\s*object-position: center bottom/)
  })

  it('el ancla bottom sube el rostro exactamente medio excedente de alto', () => {
    const mobile = heroVariant('hero-mobile-630', 'avif')
    const rendered = { width: 320, height: 496 }
    const scale = Math.max(rendered.width / mobile.width, rendered.height / mobile.height)
    const center = heroSubjectBox(mobile, 'rostro', rendered, 'center')
    const bottom = heroSubjectBox(mobile, 'rostro', rendered, 'bottom')

    expect(bottom.y).toBeCloseTo(center.y - (mobile.height * scale - rendered.height) / 2, 6)
    expect(bottom.y).toBeLessThan(center.y)
    // Cambiar el ancla no cambia el tamaño de la caja, solo dónde cae.
    expect([bottom.width, bottom.height]).toEqual([center.width, center.height])
  })

  it('deja constar de qué feature es cada parte', () => {
    expect(css).toContain('.hero-media')
    expect(css).toContain('.hero-scrim')
  })
})

describe('proyección de las cajas del sujeto (F005 → F007 → F044)', () => {
  const desktop = heroVariant('hero-desktop-1920', 'avif')

  it('en caja exacta el rostro cae donde se midió escalado desde el master', () => {
    const [x0, y0, x1, y1] = heroSubjectBoxes.rostro
    const sx = desktop.width / desktop.crop.width
    const sy = desktop.height / desktop.crop.height
    const box = heroSubjectBox(desktop, 'rostro', { width: desktop.width, height: desktop.height })
    expect(box.x).toBeCloseTo((x0 - desktop.crop.left) * sx, 6)
    expect(box.y).toBeCloseTo((y0 - desktop.crop.top) * sy, 6)
    expect(box.width).toBeCloseTo((x1 - x0) * sx, 6)
    expect(box.height).toBeCloseTo((y1 - y0) * sy, 6)
  })

  it('con object-fit: cover centrado la caja se corre con el recorte horizontal', () => {
    const desktop1600 = heroVariant('hero-desktop-1600', 'avif')
    // 1440×900 sobre un archivo 1600×900: escala 1, sobran 160 px → -80 de offset.
    const exact = heroSubjectBox(desktop1600, 'rostro', { width: 1600, height: 900 })
    const box = heroSubjectBox(desktop1600, 'rostro', { width: 1440, height: 900 })
    expect(box.x).toBeCloseTo(exact.x - 80, 6)
    expect(box.y).toBeCloseTo(exact.y, 6)
    expect(box.width).toBeCloseTo(exact.width, 6)
  })

  it('un cuadro más alto que la imagen recorta arriba y abajo, no los lados', () => {
    const portrait = heroVariant('hero-portrait-900', 'avif')
    const [, y0] = heroSubjectBoxes.rostro
    // 768×1024 sobre 900×1200: escala max(0.853, 0.853) = 0.8533 → sin recorte.
    const box = heroSubjectBox(portrait, 'rostro', { width: 768, height: 1024 })
    expect(box.y).toBeCloseTo(
      (y0 - portrait.crop.top) * (portrait.height / portrait.crop.height) * (768 / portrait.width),
      4,
    )
    expect(box.width).toBeGreaterThan(60)
  })

  it('la caja del rostro cabe en el recorte: ningún bucket pierde la cara', () => {
    for (const bucket of heroBuckets) {
      for (const name of bucket.variants) {
        const variant = heroVariant(name, 'avif')
        const [x0, y0, x1, y1] = heroSubjectBoxes.rostro
        expect(x0, name).toBeGreaterThanOrEqual(variant.crop.left)
        expect(x1, name).toBeLessThanOrEqual(variant.crop.left + variant.crop.width)
        expect(y0, name).toBeGreaterThanOrEqual(variant.crop.top)
        expect(y1, name).toBeLessThanOrEqual(variant.crop.top + variant.crop.height)
      }
    }
  })
})

describe('utilidades de superposición', () => {
  const face = { x: 100, y: 100, width: 200, height: 100 }

  it('no hay superposición cuando las cajas se tocan solo en un borde', () => {
    expect(heroOverlap(face, { x: 300, y: 0, width: 50, height: 400 })).toBe(0)
    expect(heroCoveredFraction(face, { x: 0, y: 200, width: 400, height: 20 })).toBe(0)
  })

  it('mide la fracción cubierta', () => {
    expect(heroCoveredFraction(face, { x: 100, y: 100, width: 200, height: 100 })).toBe(1)
    expect(heroCoveredFraction(face, { x: 100, y: 100, width: 100, height: 50 })).toBeCloseTo(
      0.25,
      6,
    )
    expect(heroCoveredFraction(face, { x: 0, y: 0, width: 1_000, height: 1_000 })).toBe(1)
  })

  it('una caja degenerada no divide por cero', () => {
    expect(heroCoveredFraction({ x: 1, y: 1, width: 0, height: 10 }, face)).toBe(0)
  })
})

describe('atributos del <img> del hero', () => {
  it('declara dimensiones del manifiesto para no adivinar la proporción', () => {
    const largest = heroVariant('hero-desktop-1920', 'jpg')
    expect(heroImgAttrs.width).toBe(largest.width)
    expect(heroImgAttrs.height).toBe(largest.height)
    expect(heroImgAttrs.src).toContain('.jpg')
    expect(heroImgAttrs.srcSet).toContain('960w')
    expect(heroImgAttrs.srcSet).toContain('1920w')
    expect(heroImgAttrs.sizes).toBe('100vw')
  })

  it('se anuncia como contenido prioritario del primer viewport', () => {
    // LCP probable: eager + fetchpriority alta, sin lazy que lo retrase.
    expect(heroImgAttrs.loading).toBe('eager')
    expect(heroImgAttrs.fetchPriority).toBe('high')
  })

  it('resuelve el src servido a su variante del manifiesto', () => {
    const entry = heroVariants[0]!
    expect(heroVariantBySrc(entry.src)).toEqual(entry)
    expect(heroVariantBySrc(`${entry.src}?v=1`)).toEqual(entry)
    // El DOM devuelve `currentSrc` absoluto; el manifiesto guarda la ruta del sitio.
    expect(heroVariantBySrc(`http://127.0.0.1:4173${entry.src}`)).toEqual(entry)
    expect(heroVariantBySrc('https://galimberti.dev/images/hero/inexistente.avif')).toBeUndefined()
    expect(heroVariantBySrc('/images/hero/otro.avif#x')).toBeUndefined()
  })
})
