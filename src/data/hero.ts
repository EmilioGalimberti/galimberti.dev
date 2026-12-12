/**
 * Manifiesto de las variantes del hero (F005).
 *
 * Generado por `npm run images:hero` a partir de `assets/hero/hero-original.jpg`.
 * No editar a mano: las dimensiones y los pesos vienen de los archivos reales de
 * `public/images/hero/`, y son los que F007 declara en el `<img>` para que no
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
  path: 'assets/hero/hero-original.jpg',
  width: 1600,
  height: 1200,
  sha256: '8bdb691933f8798febf94214c2da1866157e68f1b1cc5391dd6c9f59a2d40401',
} as const

/** Cajas del sujeto en píxeles del original: [x0, y0, x1, y1]. */
export const heroSubjectBoxes = {
  rostro: [1010, 455, 1180, 730] as const,
  persona: [795, 455, 1400, 1060] as const,
  notebook: [915, 790, 1320, 1060] as const,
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
    bytes: 44454,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-1280.jpg',
    src: '/images/hero/hero-desktop-1280.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-1280',
    width: 1280,
    height: 720,
    bytes: 82426,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-1280.webp',
    src: '/images/hero/hero-desktop-1280.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-1280',
    width: 1280,
    height: 720,
    bytes: 53952,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-1600.avif',
    src: '/images/hero/hero-desktop-1600.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-desktop-1600',
    width: 1600,
    height: 900,
    bytes: 71350,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-1600.jpg',
    src: '/images/hero/hero-desktop-1600.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-1600',
    width: 1600,
    height: 900,
    bytes: 128737,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-1600.webp',
    src: '/images/hero/hero-desktop-1600.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-1600',
    width: 1600,
    height: 900,
    bytes: 78768,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-960.avif',
    src: '/images/hero/hero-desktop-960.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-desktop-960',
    width: 960,
    height: 540,
    bytes: 27333,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-960.jpg',
    src: '/images/hero/hero-desktop-960.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-desktop-960',
    width: 960,
    height: 540,
    bytes: 51330,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-desktop-960.webp',
    src: '/images/hero/hero-desktop-960.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-desktop-960',
    width: 960,
    height: 540,
    bytes: 35196,
    crop: { left: 0, top: 240, width: 1600, height: 900 },
  },
  {
    name: 'hero-mobile-470.avif',
    src: '/images/hero/hero-mobile-470.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-mobile-470',
    width: 470,
    height: 895,
    bytes: 20190,
    crop: { left: 785, top: 0, width: 630, height: 1200 },
  },
  {
    name: 'hero-mobile-470.jpg',
    src: '/images/hero/hero-mobile-470.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-mobile-470',
    width: 470,
    height: 895,
    bytes: 38335,
    crop: { left: 785, top: 0, width: 630, height: 1200 },
  },
  {
    name: 'hero-mobile-470.webp',
    src: '/images/hero/hero-mobile-470.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-mobile-470',
    width: 470,
    height: 895,
    bytes: 24604,
    crop: { left: 785, top: 0, width: 630, height: 1200 },
  },
  {
    name: 'hero-mobile-630.avif',
    src: '/images/hero/hero-mobile-630.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-mobile-630',
    width: 630,
    height: 1200,
    bytes: 34083,
    crop: { left: 785, top: 0, width: 630, height: 1200 },
  },
  {
    name: 'hero-mobile-630.jpg',
    src: '/images/hero/hero-mobile-630.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-mobile-630',
    width: 630,
    height: 1200,
    bytes: 64231,
    crop: { left: 785, top: 0, width: 630, height: 1200 },
  },
  {
    name: 'hero-mobile-630.webp',
    src: '/images/hero/hero-mobile-630.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-mobile-630',
    width: 630,
    height: 1200,
    bytes: 37864,
    crop: { left: 785, top: 0, width: 630, height: 1200 },
  },
  {
    name: 'hero-portrait-900.avif',
    src: '/images/hero/hero-portrait-900.avif',
    type: 'image/avif',
    format: 'avif',
    variant: 'hero-portrait-900',
    width: 900,
    height: 1200,
    bytes: 46673,
    crop: { left: 645, top: 0, width: 900, height: 1200 },
  },
  {
    name: 'hero-portrait-900.jpg',
    src: '/images/hero/hero-portrait-900.jpg',
    type: 'image/jpeg',
    format: 'jpg',
    variant: 'hero-portrait-900',
    width: 900,
    height: 1200,
    bytes: 87383,
    crop: { left: 645, top: 0, width: 900, height: 1200 },
  },
  {
    name: 'hero-portrait-900.webp',
    src: '/images/hero/hero-portrait-900.webp',
    type: 'image/webp',
    format: 'webp',
    variant: 'hero-portrait-900',
    width: 900,
    height: 1200,
    bytes: 52802,
    crop: { left: 645, top: 0, width: 900, height: 1200 },
  },
] satisfies HeroVariant[]

/** Variantas de un formato, de menor a mayor ancho. */
export function heroByFormat(format: HeroVariant['format']): HeroVariant[] {
  return heroVariants.filter((entry) => entry.format === format).sort((a, b) => a.width - b.width)
}

/** Anchos disponibles por clase de pantalla, para el `srcset` de F007. */
export const heroVariantNames = [
  'hero-desktop-1600',
  'hero-desktop-1280',
  'hero-desktop-960',
  'hero-portrait-900',
  'hero-mobile-630',
  'hero-mobile-470',
] as const
