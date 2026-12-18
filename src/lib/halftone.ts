import { heroSubjectBoxes } from '../data/hero'
import { heroBuckets, heroObjectPosition, heroVariant, type HeroBucket } from './hero'

/**
 * Halftone estático del hero (F008).
 *
 * Acá vive la **geometría** del patrón (pitch, radio del punto, hueco sobre el
 * rostro, banda tonal). El aspecto —opacidad, mezcla de color, el degradado de
 * textura— vive en `src/styles/hero.css`, y los test comparan las dos mitades:
 * el navegador lee estos números como variables CSS y `tests/unit/hero.test.ts`
 * verifica que la máscara generada coincida con las cajas medidas del original.
 *
 * Por qué una máscara SVG generada y no un degradado suelto: la cara vive en
 * coordenadas de la *fotografía*, no del elemento. Con `object-fit: cover` esa
 * posición cambia con el aspect ratio de la ventana. Si el hueco se expresara en
 * porcentajes del elemento, se desalinearía al achicar. La máscara se construye en
 * coordenadas del recorte y se pinta con `mask-size: cover` + el mismo ancla del
 * bucket: el hueco sigue a la cara exactamente igual que la foto.
 *
 * Sin Canvas ni WebGL (D007): el output es un SVG inline como `data:` URI.
 */

/** Geometría del lattice por bucket. */
export type HeroHalftoneGeometry = {
  /** Lado de la celda del lattice estático (F008), en px CSS. */
  pitch: number
  /** Radio del punto estático (F008), en px CSS. */
  radius: number
  /** Lado de la celda del campo interactivo de puntos variables (F009), en px CSS. */
  fieldPitch: number
  /** Radio de influencia del cursor sobre el campo de semitono (F009), en px CSS. */
  cursorRadius: number
  /** Cuánto se expande el hueco sobre la caja medida del rostro. */
  faceGuard: number
  /** Opacidad de la capa con puntero fino. */
  opacity: number
  /** Opacidad con puntero grueso: en pantallas chicas la trama aliasea más. */
  opacityCoarse: number
}

/**
 * Pitch creciente con el tamaño de pantalla: en 320 px una retícula de 9 px da
 * ~35 puntos de ancho, que lee como trama fina; en desktop se abre para que el
 * patrón se perciba como semitono y no como textura de fondo.
 */
export const heroHalftone: Record<HeroBucket['id'], HeroHalftoneGeometry> = {
  phone: {
    pitch: 7.5,
    radius: 1.55,
    fieldPitch: 12,
    cursorRadius: 125,
    faceGuard: 1.6,
    opacity: 0.6,
    opacityCoarse: 0.46,
  },
  tall: {
    pitch: 9,
    radius: 1.8,
    fieldPitch: 14,
    cursorRadius: 165,
    faceGuard: 1.5,
    opacity: 0.6,
    opacityCoarse: 0.46,
  },
  wide: {
    pitch: 10,
    radius: 1.95,
    fieldPitch: 16,
    cursorRadius: 190,
    faceGuard: 1.45,
    opacity: 0.6,
    opacityCoarse: 0.46,
  },
}

/**
 * Densidad del punto a lo largo del alto del recorte, en `y` normalizada.
 *
 * Los altos son los del original (0 = techo del recorte, 1 = piso). Sigue la
 * estructura de la foto: cielo y ciudad arriba (donde la tinta tiene sentido),
 * sillón y falda abajo (donde vive el nombre, y donde el semitono competiría con
 * la lectura). En el tramo del texto la densidad es 0 a propósito: la legibilidad
 * no depende de que el usuario no note el patrón.
 */
export const heroHalftoneBand: ReadonlyArray<readonly [position: number, alpha: number]> = [
  [0, 0.44],
  [0.34, 0.5],
  [0.52, 0.3],
  [0.7, 0.09],
  [0.84, 0],
  [1, 0],
]

/** Desvío estándar de la plumas del hueco, como fracción del radio menor. */
const holeFeather = 0.22

/** El hueco sobre el rostro, en coordenadas del recorte. */
export function heroHalftoneHole(bucket: HeroBucket): {
  cx: number
  cy: number
  rx: number
  ry: number
  feather: number
} {
  const [x0, y0, x1, y1] = heroSubjectBoxes.rostro
  const crop = heroVariant(bucket.variants.at(-1)!, 'avif').crop
  const guard = heroHalftone[bucket.id].faceGuard
  const cx = (x0 + x1) / 2 - crop.left
  const cy = (y0 + y1) / 2 - crop.top
  const rx = ((x1 - x0) / 2) * guard
  const ry = ((y1 - y0) / 2) * guard

  return {
    cx: round(cx),
    cy: round(cy),
    rx: round(rx),
    ry: round(ry),
    feather: round(Math.min(rx, ry) * holeFeather),
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Máscara del semitono para un bucket: SVG en coordenadas del recorte con la
 * banda tonal y el hueco del rostro. Se usa con `mask-size: cover` y la misma
 * `mask-position` que el `<img>`.
 */
export function heroHalftoneMask(bucket: HeroBucket): string {
  const reference = heroVariant(bucket.variants.at(-1)!, 'avif')
  const { width, height } = { width: reference.crop.width, height: reference.crop.height }
  const hole = heroHalftoneHole(bucket)
  const stops = heroHalftoneBand
    .map(
      ([position, alpha]) =>
        `<stop offset="${position}" stop-color="#fff" stop-opacity="${alpha}"/>`,
    )
    .join('')

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs>` +
    `<linearGradient id="band" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>` +
    `<filter id="feather" x="-40%" y="-40%" width="180%" height="180%">` +
    `<feGaussianBlur stdDeviation="${hole.feather}"/></filter>` +
    `<mask id="face" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="#fff"/>` +
    `<ellipse cx="${hole.cx}" cy="${hole.cy}" rx="${hole.rx}" ry="${hole.ry}" fill="#000" filter="url(#feather)"/>` +
    `</mask>` +
    `</defs>` +
    `<rect width="${width}" height="${height}" fill="url(#band)" mask="url(#face)"/>` +
    `</svg>`

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/**
 * Máscara de protección de rostro y franja tipográfica para el campo
 * interactivo del cursor (F009). Permite que los puntos variables reaccionen
 * con igual intensidad en toda la escena (pared izquierda, ventana, cielo,
 * pared derecha y sillón), manteniendo el hueco emplumado sobre el rostro y
 * atenuando suavemente el borde inferior donde vive el título/rol para
 * garantizar contraste AA incluso con el cursor encima del texto.
 */
export function heroCursorFaceMask(bucket: HeroBucket): string {
  const reference = heroVariant(bucket.variants.at(-1)!, 'avif')
  const { width, height } = { width: reference.crop.width, height: reference.crop.height }
  const hole = heroHalftoneHole(bucket)

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs>` +
    `<linearGradient id="copyGuard" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="1"/>` +
    `<stop offset="0.62" stop-color="#fff" stop-opacity="1"/>` +
    `<stop offset="0.78" stop-color="#fff" stop-opacity="0.18"/>` +
    `<stop offset="0.88" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
    `</linearGradient>` +
    `<filter id="feather" x="-40%" y="-40%" width="180%" height="180%">` +
    `<feGaussianBlur stdDeviation="${hole.feather}"/></filter>` +
    `<mask id="face" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="url(#copyGuard)"/>` +
    `<ellipse cx="${hole.cx}" cy="${hole.cy}" rx="${hole.rx}" ry="${hole.ry}" fill="#000" filter="url(#feather)"/>` +
    `</mask>` +
    `</defs>` +
    `<rect width="${width}" height="${height}" fill="#fff" mask="url(#face)"/>` +
    `</svg>`

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** Ancla de la máscara: la misma que usa la fotografía en ese bucket. */
export function heroHalftoneAnchor(bucket: HeroBucket): string {
  return heroObjectPosition[bucket.id] === 'bottom' ? 'center bottom' : 'center center'
}

/** Orden de buckets del DOM: uno por condición `media`, solo uno pintado. */
export const heroHalftoneBuckets: HeroBucket[] = heroBuckets
