#!/usr/bin/env node

/**
 * Pipeline del asset del hero (F005).
 *
 * Lee `assets/hero/hero-original.jpg`, genera las variantes declaradas en
 * `public/images/hero/` y escribe `src/data/hero.ts` como manifiesto para que
 * F007 arme el `<picture>` sin inventar dimensiones (evita CLS).
 *
 * Reglas duras:
 * - El original nunca se escribe: se verifica su SHA-256 antes y después.
 * - Ningún recorte puede upslear: cada salida cabe dentro de su recorte.
 * - Cada recorte debe contener rostro, persona y notebook (cajas medidas a mano
 *   sobre el original, ver docs/HERO.md y D014).
 *
 * Uso: npm run images:hero
 */

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const originalPath = path.join(root, 'assets', 'hero', 'hero-original.jpg')
const outputDir = path.join(root, 'public', 'images', 'hero')
const manifestPath = path.join(root, 'src', 'data', 'hero.ts')

/** Fijado al medir el original en F005: si cambia, alguien tocó la fuente. */
const ORIGINAL_SHA256 = '8bdb691933f8798febf94214c2da1866157e68f1b1cc5391dd6c9f59a2d40401'
const ORIGINAL_SIZE = { width: 1600, height: 1200 }

/**
 * Cajas del sujeto, en píxeles del original (x0, y0, x1, y1).
 * Medidas inspeccionando hero-original.jpg a tamaño natural: cabello arriba de
 * todo, notebook hacia abajo. Por eso `persona` termina en el borde inferior de
 * la notebook y las manos: lo que hay debajo (jeans y sillón) puede recortarse
 * sin que se pierda a quién se ve.
 */
const SUBJECT_BOXES = {
  rostro: [1010, 455, 1180, 730],
  persona: [795, 455, 1400, 1060],
  notebook: [915, 790, 1320, 1060],
}

const FORMATS = [
  { ext: 'avif', type: 'image/avif', options: { quality: 50, effort: 6 } },
  { ext: 'webp', type: 'image/webp', options: { quality: 72, effort: 6 } },
  { ext: 'jpg', type: 'image/jpeg', options: { quality: 74, mozjpeg: true, progressive: true } },
]

/**
 * Ladder declarado. `crop` es la ventana sobre el original y `width` el ancho
 * final; el alto sale del aspect del recorte (sin letterbox ni upscale).
 *
 * Desktop: 16:9 anclado hacia abajo, así conserva rostro, notebook y parte del
 * cielo para el contraste del texto. Portrait/mobile: recortes centrados en el
 * sujeto, que está a la derecha del cuadro.
 */
const VARIANTS = [
  { name: 'hero-desktop-1600', use: 'desktop ≥1280, hero a sangre del primer viewport', crop: { left: 0, top: 240, width: 1600, height: 900 }, width: 1600 },
  { name: 'hero-desktop-1280', use: 'desktop 1280 y laptops', crop: { left: 0, top: 240, width: 1600, height: 900 }, width: 1280 },
  { name: 'hero-desktop-960', use: 'desktop chico y 1x en pantallas angostas', crop: { left: 0, top: 240, width: 1600, height: 900 }, width: 960 },
  { name: 'hero-portrait-900', use: 'tablet vertical (768x1024)', crop: { left: 645, top: 0, width: 900, height: 1200 }, width: 900 },
  { name: 'hero-mobile-630', use: 'mobile 390-430 a ~1.5x', crop: { left: 785, top: 0, width: 630, height: 1200 }, width: 630 },
  { name: 'hero-mobile-470', use: 'mobile angosto 320', crop: { left: 785, top: 0, width: 630, height: 1200 }, width: 470 },
]

const fail = (message) => {
  console.error(`hero pipeline: ${message}`)
  process.exitCode = 1
  throw new Error(message)
}

/** Un recorte sirve solo si deja adentro las tres cajas del sujeto. */
function cropCoverage(crop) {
  const missing = []
  for (const [subject, [x0, y0, x1, y1]] of Object.entries(SUBJECT_BOXES)) {
    const inside = crop.left <= x0 && crop.top <= y0 && crop.left + crop.width >= x1 && crop.top + crop.height >= y1
    if (!inside) missing.push(subject)
  }
  return missing
}

function withinOriginal(crop) {
  return (
    crop.left >= 0 &&
    crop.top >= 0 &&
    crop.left + crop.width <= ORIGINAL_SIZE.width &&
    crop.top + crop.height <= ORIGINAL_SIZE.height
  )
}

const originalBytes = readFileSync(originalPath)
const originalHash = createHash('sha256').update(originalBytes).digest('hex')
if (originalHash !== ORIGINAL_SHA256) {
  fail(`hero-original.jpg cambió (${originalHash.slice(0, 12)}… ≠ ${ORIGINAL_SHA256.slice(0, 12)}…). El original es inmutable: revisar antes de generar.`)
}

mkdirSync(outputDir, { recursive: true })
mkdirSync(path.dirname(manifestPath), { recursive: true })

const manifest = []

for (const variant of VARIANTS) {
  const { name, crop } = variant

  if (!withinOriginal(crop)) fail(`${name}: el recorte sale del original`)
  const scale = variant.width / crop.width
  if (scale > 1) fail(`${name}: escalaría ${crop.width}px a ${variant.width}px (no se upscalea)`)
  const missing = cropCoverage(crop)
  if (missing.length > 0) fail(`${name}: el recorte pierde ${missing.join(', ')}`)

  for (const format of FORMATS) {
    const file = `${name}.${format.ext}`
    const info = await sharp(originalPath, { failOn: 'error' })
      .extract({ left: crop.left, top: crop.top, width: crop.width, height: crop.height })
      .resize({ width: variant.width })
      .toFormat(format.ext === 'jpg' ? 'jpeg' : format.ext, format.options)
      .toFile(path.join(outputDir, file))

    manifest.push({
      name: file,
      src: `/images/hero/${file}`,
      type: format.type,
      format: format.ext,
      variant: name,
      use: variant.use,
      width: info.width,
      height: info.height,
      bytes: info.size,
      crop,
    })
  }
}

// Chequeo de integridad post-generación: el pipeline no toca la fuente.
const afterHash = createHash('sha256').update(readFileSync(originalPath)).digest('hex')
if (afterHash !== ORIGINAL_SHA256) fail('el original cambió durante la generación')

const declared = new Set(manifest.map((entry) => entry.name))
for (const file of readdirSync(outputDir)) {
  if (!declared.has(file)) fail(`${file} existe en public/images/hero pero no está en el pipeline`)
}

manifest.sort((a, b) => a.name.localeCompare(b.name))

const total = manifest.reduce((sum, entry) => sum + entry.bytes, 0)
const lines = manifest.map((entry) => {
  // El crop se escribe con el estilo que Prettier mantiene en este archivo: así
  // `npm run images:hero` es idempotente y no deja el manifiesto sucio en git.
  const crop = `{ left: ${entry.crop.left}, top: ${entry.crop.top}, width: ${entry.crop.width}, height: ${entry.crop.height} }`
  return `  {\n    name: '${entry.name}',\n    src: '${entry.src}',\n    type: '${entry.type}',\n    format: '${entry.format}',\n    variant: '${entry.variant}',\n    width: ${entry.width},\n    height: ${entry.height},\n    bytes: ${entry.bytes},\n    crop: ${crop},\n  },`
})

const boxEntries = Object.entries(SUBJECT_BOXES)
  .map(([subject, box]) => `  ${subject}: [${box.join(', ')}] as const,`)
  .join('\n')

writeFileSync(
  manifestPath,
  `/**
 * Manifiesto de las variantes del hero (F005).
 *
 * Generado por \`npm run images:hero\` a partir de \`assets/hero/hero-original.jpg\`.
 * No editar a mano: las dimensiones y los pesos vienen de los archivos reales de
 * \`public/images/hero/\`, y son los que F007 declara en el \`<img>\` para que no
 * haya CLS. La geometría (\`heroSubjectBoxes\`, \`crop\`) queda acá para que
 * \`tests/unit/hero-assets.test.ts\` pueda auditar que ningún recorte pierde a la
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
  width: ${ORIGINAL_SIZE.width},
  height: ${ORIGINAL_SIZE.height},
  sha256: '${ORIGINAL_SHA256}',
} as const

/** Cajas del sujeto en píxeles del original: [x0, y0, x1, y1]. */
export const heroSubjectBoxes = {
${boxEntries}
} as const

/** Ordenado por nombre; se filtra por \`format\` para armar el <picture>. */
export const heroVariants = [
${lines.join('\n')}
] satisfies HeroVariant[]

/** Variantas de un formato, de menor a mayor ancho. */
export function heroByFormat(format: HeroVariant['format']): HeroVariant[] {
  return heroVariants.filter((entry) => entry.format === format).sort((a, b) => a.width - b.width)
}

/** Anchos disponibles por clase de pantalla, para el \`srcset\` de F007. */
export const heroVariantNames = [
${VARIANTS.map((variant) => `  '${variant.name}',`).join('\n')}
] as const
`,
  'utf8',
)

const byFormat = FORMATS.map(
  (format) =>
    `${format.ext}: ${manifest.filter((entry) => entry.format === format.ext).reduce((sum, e) => sum + e.bytes, 0)} kB-suma`,
).join(' | ')

console.log(`hero pipeline: ${VARIANTS.length} variantes × ${FORMATS.length} formatos = ${manifest.length} archivos`)
console.log(`salida: ${path.relative(root, outputDir)} · ${(total / 1024).toFixed(1)} kB totales`)
console.log(byFormat)
console.log(`manifiesto: ${path.relative(root, manifestPath)}`)
console.log(`original intacto: ${afterHash === ORIGINAL_SHA256} (${statSync(originalPath).size} bytes)`)
