/**
 * Manifiesto de las variantes del hero (F005 + F044).
 *
 * Generado por `npm run images:hero` a partir de
 * `assets/hero/led dot-matrix black and white.jpeg` (preservando intacto
 * el original histórico `assets/hero/hero-original.jpg`).
 * No editar a mano: las dimensiones y los pesos vienen de los archivos reales de
 * `public/images/hero/`, y son los que el hero declara en el `<img>` para que no
 * haya CLS. La geometría (`heroSubjectBoxes`, `crop`) queda acá para que
 * `tests/unit/hero-assets.test.ts` pueda auditar que ningún recorte pierde a la
 * persona, la cara o la notebook.
 */

export type HeroVariant = {
  name: string
  src: string
  type: 'image/avif' | 'image/webp' | 'image/jpeg'
  format: 'avif' | 'webp' | 'jpg'
  variant: string
  width: number
  height: number
  bytes: number
  crop: { left: number; top: number; width: number; height: number }
}

export const heroOriginal = {
  path: 'assets/hero/led dot-matrix black and white.jpeg',
  width: 2688,
  height: 1512,
  sha256: '94e8c7e8229166973028793870ce0e7a1262d60e327ff7cad2538b7604f12fa0',
} as const

export const heroHistoricalOriginal = {
  path: 'assets/hero/hero-original.jpg',
  width: 1600,
  height: 1200,
  sha256: '8bdb691933f8798febf94214c2da1866157e68f1b1cc5391dd6c9f59a2d40401',
} as const

/** Cajas del sujeto en píxeles del master activo: [x0, y0, x1, y1]. */
export const heroSubjectBoxes = {
  rostro: [1625, 570, 1865, 915] as const,
  persona: [1350, 570, 2150, 1400] as const,
  notebook: [1505, 1005, 2030, 1350] as const,
} as const

/** Ordenado por nombre; se filtra por `format` para armar el <picture>. */
export const heroVariants = [
  {
    name: 'hero-desktop-1280.avif',
    src: '/images/hero/hero-desktop-1280.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-desktop-1280',
    width: 1280,
    height: 720,
    bytes: 76379,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1280.jpg',
    src: '/images/hero/hero-desktop-1280.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-1280',
    width: 1280,
    height: 720,
    bytes: 240842,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1280.webp',
    src: '/images/hero/hero-desktop-1280.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-1280',
    width: 1280,
    height: 720,
    bytes: 227352,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1600.avif',
    src: '/images/hero/hero-desktop-1600.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-desktop-1600',
    width: 1600,
    height: 900,
    bytes: 121050,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1600.jpg',
    src: '/images/hero/hero-desktop-1600.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-1600',
    width: 1600,
    height: 900,
    bytes: 383259,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1600.webp',
    src: '/images/hero/hero-desktop-1600.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-1600',
    width: 1600,
    height: 900,
    bytes: 359762,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1920.avif',
    src: '/images/hero/hero-desktop-1920.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-desktop-1920',
    width: 1920,
    height: 1080,
    bytes: 183536,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1920.jpg',
    src: '/images/hero/hero-desktop-1920.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-1920',
    width: 1920,
    height: 1080,
    bytes: 547060,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-1920.webp',
    src: '/images/hero/hero-desktop-1920.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-1920',
    width: 1920,
    height: 1080,
    bytes: 503962,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-960.avif',
    src: '/images/hero/hero-desktop-960.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-desktop-960',
    width: 960,
    height: 540,
    bytes: 38146,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-960.jpg',
    src: '/images/hero/hero-desktop-960.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-960',
    width: 960,
    height: 540,
    bytes: 117752,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-desktop-960.webp',
    src: '/images/hero/hero-desktop-960.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-960',
    width: 960,
    height: 540,
    bytes: 109886,
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
  },
  {
    name: 'hero-mobile-470.avif',
    src: '/images/hero/hero-mobile-470.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-mobile-470',
    width: 470,
    height: 871,
    bytes: 41091,
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
  },
  {
    name: 'hero-mobile-470.jpg',
    src: '/images/hero/hero-mobile-470.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-mobile-470',
    width: 470,
    height: 871,
    bytes: 115948,
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
  },
  {
    name: 'hero-mobile-470.webp',
    src: '/images/hero/hero-mobile-470.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-mobile-470',
    width: 470,
    height: 871,
    bytes: 107190,
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
  },
  {
    name: 'hero-mobile-630.avif',
    src: '/images/hero/hero-mobile-630.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-mobile-630',
    width: 630,
    height: 1167,
    bytes: 75449,
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
  },
  {
    name: 'hero-mobile-630.jpg',
    src: '/images/hero/hero-mobile-630.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-mobile-630',
    width: 630,
    height: 1167,
    bytes: 204411,
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
  },
  {
    name: 'hero-mobile-630.webp',
    src: '/images/hero/hero-mobile-630.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-mobile-630',
    width: 630,
    height: 1167,
    bytes: 188408,
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
  },
  {
    name: 'hero-portrait-900.avif',
    src: '/images/hero/hero-portrait-900.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-portrait-900',
    width: 900,
    height: 1200,
    bytes: 106750,
    crop: { left: 1180, top: 0, width: 1134, height: 1512 },
  },
  {
    name: 'hero-portrait-900.jpg',
    src: '/images/hero/hero-portrait-900.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-portrait-900',
    width: 900,
    height: 1200,
    bytes: 297951,
    crop: { left: 1180, top: 0, width: 1134, height: 1512 },
  },
  {
    name: 'hero-portrait-900.webp',
    src: '/images/hero/hero-portrait-900.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-portrait-900',
    width: 900,
    height: 1200,
    bytes: 274096,
    crop: { left: 1180, top: 0, width: 1134, height: 1512 },
  },
] satisfies HeroVariant[]

/** Variantes de un formato, de menor a mayor ancho. */
export function heroByFormat(format: HeroVariant['format']): HeroVariant[] {
  return heroVariants.filter((entry) => entry.format === format).sort((a, b) => a.width - b.width)
}

/** Anchos disponibles por clase de pantalla, para el `srcset` del hero. */
export const heroVariantNames = [
  'hero-desktop-1920',
  'hero-desktop-1600',
  'hero-desktop-1280',
  'hero-desktop-960',
  'hero-portrait-900',
  'hero-mobile-630',
  'hero-mobile-470',
] as const
