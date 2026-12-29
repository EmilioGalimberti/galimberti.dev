import { heroSubjectBoxes } from '../data/hero'
import { heroBuckets, heroObjectPosition, heroVariant, type HeroBucket } from './hero'

/**
 * Geometría del campo interactivo y máscara de protección del hero (F008 + F009 + F044, D023).
 *
 * Acá vive la **geometría** de la matriz reactiva al cursor (`fieldPitch`,
 * `cursorRadius`, hueco sobre el rostro y máscara SVG). El aspecto —opacidad,
 * mezcla de color y gradientes— vive en `src/styles/hero.css`, y los tests
 * auditan que ambas mitades permanezcan sincronizadas con las cajas medidas del
 * master activo `2688×1512`.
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

/** Geometría del campo interactivo por bucket. */
export type HeroHalftoneGeometry = {
  /** Lado de la celda de la matriz ortogonal reactiva al cursor, en px CSS. */
  fieldPitch: number
  /** Radio de influencia del cursor sobre la escena, en px CSS. */
  cursorRadius: number
  /** Cuánto se expande el hueco de protección sobre la caja medida del rostro. */
  faceGuard: number
}

/**
 * Pitch y radio crecientes con el tamaño de pantalla para la matriz ortogonal
 * azul reactiva al cursor (`.hero-cursor-field` + `.hero-cursor-chroma`).
 */
export const heroHalftone: Record<HeroBucket['id'], HeroHalftoneGeometry> = {
  phone: {
    fieldPitch: 8,
    cursorRadius: 120,
    faceGuard: 1.5,
  },
  tall: {
    fieldPitch: 9,
    cursorRadius: 155,
    faceGuard: 1.45,
  },
  wide: {
    fieldPitch: 10,
    cursorRadius: 185,
    faceGuard: 1.4,
  },
}

/** Desvío estándar de las plumas del hueco, como fracción del radio menor. */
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
 * Máscara de protección de rostro y franja tipográfica para las capas
 * interactivas del cursor (F009 + F044). Permite que el efecto azul reaccione
 * en toda la escena (pared izquierda, ventana, cielo, pared derecha y sillón),
 * manteniendo el hueco emplumado sobre el rostro y atenuando suavemente el
 * borde inferior donde vive el título/rol para garantizar contraste AA incluso
 * con el cursor encima del texto.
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
