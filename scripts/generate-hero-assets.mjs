#!/usr/bin/env node

/**
 * Pipeline del asset del hero (F005 + F044).
 *
 * Lee la pieza definitiva de alta resolución
 * `assets/hero/Pixel-art en mosaico black and white.jpeg` (2688×1512), genera
 * las variantes declaradas en `public/images/hero/` y escribe `src/data/hero.ts`
 * como manifiesto para que el `<picture>` declare dimensiones exactas (evita CLS).
 *
 * Reglas duras:
 * - La fuente activa y el original histórico `assets/hero/hero-original.jpg`
 *   nunca se sobrescriben: se verifican sus SHA-256 antes y después.
 * - Ningún recorte puede escalar hacia arriba: cada salida cabe en su recorte.
 * - Cada recorte debe contener rostro, persona y notebook (cajas medidas al
 *   píxel sobre el master 2688×1512, ver docs/HERO.md y D023).
 *
 * Uso: npm run images:hero
 */

import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourcePath = path.join(root, 'assets', 'hero', 'Pixel-art en mosaico black and white.jpeg')
const historicalOriginalPath = path.join(root, 'assets', 'hero', 'hero-original.jpg')
const outputDir = path.join(root, 'public', 'images', 'hero')
const manifestPath = path.join(root, 'src', 'data', 'hero.ts')

/** Fijado sobre el master pixel-art mosaico B&N (2688×1512): si cambia, revisar antes de regenerar. */
const SOURCE_SHA256 = 'a5303dd6590535d8aa76e5a88ec4e720a425080d2c331274585b0d7e7560a1dd'
const SOURCE_SIZE = { width: 2688, height: 1512 }

/** Fijado en F005: preservamos el original histórico intacto aunque ya no sea la fuente activa. */
const HISTORICAL_ORIGINAL_SHA256 =
  '8bdb691933f8798febf94214c2da1866157e68f1b1cc5391dd6c9f59a2d40401'

/**
 * Cajas del sujeto en píxeles del master 2688×1512 (`[x0, y0, x1, y1]`).
 * Medidas inspeccionando la grilla 1:1 sobre `Pixel-art en mosaico black and white.jpeg`:
 * - `rostro`: cabello superior (575) hasta mentón (915), contorno izquierdo (1630) a derecho (1860).
 * - `persona`: mangas izquierda (1350) a derecha (2150), cabello (575) hasta borde inferior de manos/notebook (1400).
 * - `notebook`: tapa completa de la laptop HP (1505..2030, 1005..1350).
 */
const SUBJECT_BOXES = {
  rostro: [1630, 575, 1860, 915],
  persona: [1350, 575, 2150, 1400],
  notebook: [1505, 1005, 2030, 1350],
}

/**
 * Calidades calibradas para pixel-art en mosaico B&N de 1 bit (trama de alta
 * frecuencia con período ~9.5 px): elimina ruido cromático del JPEG fuente vía
 * `.grayscale()` y mantiene nitidez del tramado, orden AVIF < WebP < JPEG en
 * todas las variantes y peso liviano en el LCP AVIF.
 */
const FORMATS = [
  { ext: 'avif', type: 'image/avif', options: { quality: 30, effort: 6 } },
  { ext: 'webp', type: 'image/webp', options: { quality: 28, effort: 6 } },
  { ext: 'jpg', type: 'image/jpeg', options: { quality: 82, mozjpeg: true, progressive: true } },
]

/**
 * Ladder declarado sobre el master 16:9 (2688×1512).
 *
 * - Desktop: cuadro completo 2688×1512 (16:9 nativo) hasta 1920×1080 Full HD sin upscale.
 * - Portrait (tablet 3:4): recorte 1134×1512 centrado en Emilio (`x = 1747`).
 * - Mobile (~0.54): recorte 816×1512 centrado en Emilio (`x = 1752`), conservando
 *   persona, rostro y notebook completos sin recortes laterales.
 */
const VARIANTS = [
  {
    name: 'hero-desktop-1920',
    use: 'desktop Full HD ≥1600 y pantallas retina',
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
    width: 1920,
  },
  {
    name: 'hero-desktop-1600',
    use: 'desktop 1440–1600, primer viewport',
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
    width: 1600,
  },
  {
    name: 'hero-desktop-1280',
    use: 'desktop 1280 y laptops',
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
    width: 1280,
  },
  {
    name: 'hero-desktop-960',
    use: 'desktop chico y 1x en pantallas apaisadas angostas',
    crop: { left: 0, top: 0, width: 2688, height: 1512 },
    width: 960,
  },
  {
    name: 'hero-portrait-900',
    use: 'tablet vertical (768x1024)',
    crop: { left: 1180, top: 0, width: 1134, height: 1512 },
    width: 900,
  },
  {
    name: 'hero-mobile-630',
    use: 'mobile 390-430 a ~1.5x',
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
    width: 630,
  },
  {
    name: 'hero-mobile-470',
    use: 'mobile angosto 320',
    crop: { left: 1344, top: 0, width: 816, height: 1512 },
    width: 470,
  },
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
    const inside =
      crop.left <= x0 &&
      crop.top <= y0 &&
      crop.left + crop.width >= x1 &&
      crop.top + crop.height >= y1
    if (!inside) missing.push(subject)
  }
  return missing
}

function withinSource(crop) {
  return (
    crop.left >= 0 &&
    crop.top >= 0 &&
    crop.left + crop.width <= SOURCE_SIZE.width &&
    crop.top + crop.height <= SOURCE_SIZE.height
  )
}

const sourceHash = createHash('sha256').update(readFileSync(sourcePath)).digest('hex')
if (sourceHash !== SOURCE_SHA256) {
  fail(
    `la fuente pixel-art del hero cambió (${sourceHash.slice(0, 12)}… ≠ ${SOURCE_SHA256.slice(0, 12)}…). El master es inmutable: revisar antes de generar.`,
  )
}

const historicalHash = createHash('sha256').update(readFileSync(historicalOriginalPath)).digest('hex')
if (historicalHash !== HISTORICAL_ORIGINAL_SHA256) {
  fail(
    `hero-original.jpg cambió (${historicalHash.slice(0, 12)}… ≠ ${HISTORICAL_ORIGINAL_SHA256.slice(0, 12)}…). El original histórico debe permanecer intacto.`,
  )
}

mkdirSync(outputDir, { recursive: true })
mkdirSync(path.dirname(manifestPath), { recursive: true })

const manifest = []

for (const variant of VARIANTS) {
  const { name, crop } = variant

  if (!withinSource(crop)) fail(`${name}: el recorte sale del master`)
  const scale = variant.width / crop.width
  if (scale > 1) fail(`${name}: escalaría ${crop.width}px a ${variant.width}px (no se upscalea)`)
  const missing = cropCoverage(crop)
  if (missing.length > 0) fail(`${name}: el recorte pierde ${missing.join(', ')}`)

  for (const format of FORMATS) {
    const file = `${name}.${format.ext}`
    const { data, info } = await sharp(sourcePath, { failOn: 'error' })
      .extract({ left: crop.left, top: crop.top, width: crop.width, height: crop.height })
      .grayscale()
      .resize({ width: variant.width, kernel: sharp.kernel.lanczos3 })
      .toFormat(format.ext === 'jpg' ? 'jpeg' : format.ext, format.options)
      .toBuffer({ resolveWithObject: true })

    writeFileSync(path.join(outputDir, file), data)

    manifest.push({
      name: file,
      src: `/images/hero/${file}`,
      type: format.type,
      format: format.ext,
      variant: name,
      use: variant.use,
      width: info.width,
      height: info.height,
      bytes: data.length,
      crop,
    })
  }
}

// Chequeo de integridad post-generación: el pipeline no toca las fuentes.
const afterSourceHash = createHash('sha256').update(readFileSync(sourcePath)).digest('hex')
if (afterSourceHash !== SOURCE_SHA256) fail('la fuente pixel-art cambió durante la generación')
const afterHistoricalHash = createHash('sha256')
  .update(readFileSync(historicalOriginalPath))
  .digest('hex')
if (afterHistoricalHash !== HISTORICAL_ORIGINAL_SHA256) {
  fail('el original histórico cambió durante la generación')
}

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
 * Manifiesto de las variantes del hero (F005 + F044).
 *
 * Generado por \`npm run images:hero\` a partir de
 * \`assets/hero/Pixel-art en mosaico black and white.jpeg\` (preservando intacto
 * el original histórico \`assets/hero/hero-original.jpg\`).
 * No editar a mano: las dimensiones y los pesos vienen de los archivos reales de
 * \`public/images/hero/\`, y son los que el hero declara en el \`<img>\` para que no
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
  path: 'assets/hero/Pixel-art en mosaico black and white.jpeg',
  width: ${SOURCE_SIZE.width},
  height: ${SOURCE_SIZE.height},
  sha256: '${SOURCE_SHA256}',
} as const

export const heroHistoricalOriginal = {
  path: 'assets/hero/hero-original.jpg',
  width: 1600,
  height: 1200,
  sha256: '${HISTORICAL_ORIGINAL_SHA256}',
} as const

/** Cajas del sujeto en píxeles del master activo: [x0, y0, x1, y1]. */
export const heroSubjectBoxes = {
${boxEntries}
} as const

/** Ordenado por nombre; se filtra por \`format\` para armar el <picture>. */
export const heroVariants = [
${lines.join('\n')}
] satisfies HeroVariant[]

/** Variantes de un formato, de menor a mayor ancho. */
export function heroByFormat(format: HeroVariant['format']): HeroVariant[] {
  return heroVariants.filter((entry) => entry.format === format).sort((a, b) => a.width - b.width)
}

/** Anchos disponibles por clase de pantalla, para el \`srcset\` del hero. */
export const heroVariantNames = [
${VARIANTS.map((variant) => `  '${variant.name}',`).join('\n')}
] as const
`,
  'utf8',
)

const byFormat = FORMATS.map(
  (format) =>
    `${format.ext}: ${(manifest.filter((entry) => entry.format === format.ext).reduce((sum, e) => sum + e.bytes, 0) / 1024).toFixed(1)} kB-suma`,
).join(' | ')

console.log(
  `hero pipeline: ${VARIANTS.length} variantes × ${FORMATS.length} formatos = ${manifest.length} archivos`,
)
console.log(`salida: ${path.relative(root, outputDir)} · ${(total / 1024).toFixed(1)} kB totales`)
console.log(byFormat)
for (const v of VARIANTS) {
  const row = manifest.filter((e) => e.variant === v.name)
  const dims = `${row[0].width}x${row[0].height}`
  const sizes = row.map((e) => `${e.format}=${(e.bytes / 1024).toFixed(1)}kB`).join(', ')
  console.log(`  ${v.name} (${dims}): ${sizes}`)
}
console.log(`manifiesto: ${path.relative(root, manifestPath)}`)
console.log(`master intacto: ${afterSourceHash === SOURCE_SHA256} (${statSync(sourcePath).size} bytes)`)
console.log(
  `original histórico intacto: ${afterHistoricalHash === HISTORICAL_ORIGINAL_SHA256} (${statSync(historicalOriginalPath).size} bytes)`,
)
