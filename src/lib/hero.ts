import { heroSubjectBoxes, heroVariants, type HeroVariant } from '../data/hero'

/**
 * Geometría del hero (F007) derivada del manifiesto que generó F005.
 *
 * Nada de rutas escritas a mano: los `<source>` del `<picture>`, el `preload` de
 * `index.html` y las pruebas de composición se calculan sobre `heroVariants`
 * (`src/data/hero.ts`, salida de `npm run images:hero`). Si cambia un recorte, se
 * regenera el manifiesto y este archivo lo sigue solo.
 */

/** Condición de selección y las variantes que ofrece, de menor a mayor ancho. */
export type HeroBucket = {
  id: 'phone' | 'tall' | 'wide'
  media: string
  variants: string[]
  sizes: string
}

/**
 * El orden importa: en `<picture>` gana el primer `media` que calza. El teléfono va
 * primero para que un viewport chico y apaisado no reciba la banda 16:9, que en un
 * cuadro angosto deja afuera al sujeto.
 *
 * Las tres condiciones son mutuamente excluyentes y cubren todo, y eso no es
 * cosmético: `index.html` repite estos `media` en los `preload`, y un `<link>`
 * de preload sí evalúa TODAS las condiciones que calzan. Con solapamiento se
 * descargarían dos fotografías en vez de una.
 */
export const heroBuckets: HeroBucket[] = [
  {
    id: 'phone',
    media: '(max-width: 39.999rem)',
    variants: ['hero-mobile-470', 'hero-mobile-630'],
    sizes: '100vw',
  },
  {
    id: 'tall',
    media: '(min-width: 40rem) and (orientation: portrait)',
    variants: ['hero-portrait-900'],
    sizes: '100vw',
  },
  {
    id: 'wide',
    media: '(min-width: 40rem) and (orientation: landscape)',
    variants: ['hero-desktop-960', 'hero-desktop-1280', 'hero-desktop-1600', 'hero-desktop-1920'],
    sizes: '100vw',
  },
]

export const heroPhoneBucket = heroBuckets[0]!
export const heroTallBucket = heroBuckets[1]!
export const heroWideBucket = heroBuckets[2]!

/** Mismo fallo que el navegador: `39.999rem` son 639.984 px, `40rem` son 640 px. */
export function heroBucketForViewport(width: number, height: number): HeroBucket {
  if (width <= 639.984) return heroPhoneBucket
  // `orientation: portrait` es alto > ancho; cuadrado cuenta como landscape.
  return height > width ? heroTallBucket : heroWideBucket
}

export function heroVariant(name: string, format: HeroVariant['format']): HeroVariant {
  const found = heroVariants.find((entry) => entry.variant === name && entry.format === format)
  if (!found) {
    throw new Error(
      `El manifiesto no tiene "${name}.${format}". Regenerar con npm run images:hero.`,
    )
  }
  return found
}

/** `srcset` con descriptor `w`, en el orden declarado del bucket. */
export function heroSrcset(bucket: HeroBucket, format: HeroVariant['format']): string {
  return bucket.variants
    .map((name) => {
      const variant = heroVariant(name, format)
      return `${variant.src} ${variant.width}w`
    })
    .join(', ')
}

/**
 * Condiciones de `@media` que pinta el CSS del tratamiento. Viven acá, y no en
 * strings sueltos de `hero.css`, para que la prueba unitaria pueda compararlas
 * con los `<source>`: la selección de recorte, la máscara de contraste y la
 * ancla de la foto tienen que gobernarlas las mismas reglas.
 */
export const heroScrimMedia = {
  wide: heroWideBucket.media,
  phone: heroPhoneBucket.media,
} as const

/**
 * Ancla vertical de `object-position` por bucket. En el teléfono el recorte 1:2
 * es más alto que la caja: centrado corta cielo arriba y sujeto abajo, y el
 * rostro queda justo donde va el nombre. Anclar abajo sacrifica solo cielo.
 * `tests/e2e/hero.spec.ts` lee el `object-position` calculado y exige que sea
 * este, porque la proyección de la caja del rostro depende de ese valor.
 */
export const heroObjectPosition: Record<HeroBucket['id'], 'center' | 'bottom'> = {
  phone: 'bottom',
  tall: 'center',
  wide: 'center',
}

/** Enlaces de `preload` que espejan los `<source>`. Los consume `index.html`. */
export function heroPreloadLinks(): Array<{
  media: string
  imagesrcset: string
  imagesizes: string
}> {
  return heroBuckets.map((bucket) => ({
    media: bucket.media,
    imagesrcset: heroSrcset(bucket, 'avif'),
    imagesizes: bucket.sizes,
  }))
}

/**
 * Atributos del `<img>`. Las dimensiones declaradas no fijan el layout — el
 * elemento va `absolute inset-0` dentro de una sección con alto propio—, pero
 * evitan que el navegador infiera una proporción antes de elegir variante.
 */
export const heroImgAttrs = {
  src: heroVariant('hero-desktop-1280', 'jpg').src,
  srcSet: heroSrcset(heroWideBucket, 'jpg'),
  sizes: heroWideBucket.sizes,
  width: heroVariant('hero-desktop-1920', 'jpg').width,
  height: heroVariant('hero-desktop-1920', 'jpg').height,
  loading: 'eager',
  fetchPriority: 'high',
  decoding: 'async',
} as const

/** Rectángulo en píxeles CSS, relativo a la caja del `<img>`. */
export type HeroBox = { x: number; y: number; width: number; height: number }

/**
 * Adónde cae una caja medida sobre el master activo (píxeles de 2688×1512)
 * dentro de la caja renderizada del `<img>`, aplicando `object-fit: cover` con
 * `object-position: center` o `bottom`.
 *
 * Es la pieza que permite afirmar «el texto no tapa el rostro» con números: el
 * recorte y el escalado de cada variante los aporta el manifiesto, y el tamaño
 * renderizado lo mide el navegador.
 */
export function heroSubjectBox(
  variant: HeroVariant,
  subject: keyof typeof heroSubjectBoxes,
  rendered: { width: number; height: number },
  position: 'center' | 'bottom' = 'center',
): HeroBox {
  const [x0, y0, x1, y1] = heroSubjectBoxes[subject]
  const crop = variant.crop

  // Original → píxeles del archivo de la variante.
  const sx = variant.width / crop.width
  const sy = variant.height / crop.height
  const left = (x0 - crop.left) * sx
  const top = (y0 - crop.top) * sy
  const width = (x1 - x0) * sx
  const height = (y1 - y0) * sy

  // Variante → caja cubierta por `object-fit: cover`.
  const scale = Math.max(rendered.width / variant.width, rendered.height / variant.height)
  const offsetX = (rendered.width - variant.width * scale) / 2
  // Con `bottom` la imagen se empuja hasta apoyar su borde inferior en la caja.
  const offsetY =
    position === 'bottom'
      ? rendered.height - variant.height * scale
      : (rendered.height - variant.height * scale) / 2

  return {
    x: offsetX + left * scale,
    y: offsetY + top * scale,
    width: width * scale,
    height: height * scale,
  }
}

/** Área de intersección entre dos rectángulos; 0 si no se tocan. */
export function heroOverlap(first: HeroBox, second: HeroBox): number {
  const width =
    Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x)
  const height =
    Math.min(first.y + first.height, second.y + second.height) - Math.max(first.y, second.y)
  return width > 0 && height > 0 ? width * height : 0
}

/** Fracción de la cara cubierta por otra caja (0 = despejada, 1 = tapada). */
export function heroCoveredFraction(face: HeroBox, coverer: HeroBox): number {
  const area = face.width * face.height
  return area === 0 ? 0 : heroOverlap(face, coverer) / area
}

/** `src` → ruta del documento: `currentSrc` del navegador viene absoluta. */
function toPath(src: string): string {
  const withoutQuery = src.split(/[?#]/)[0] ?? src
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(withoutQuery)) return withoutQuery
  try {
    return new URL(withoutQuery).pathname
  } catch {
    return withoutQuery
  }
}

/** Variante de un `src` servido, aceptando la forma absoluta que devuelve el DOM. */
export function heroVariantBySrc(src: string): HeroVariant | undefined {
  const path = toPath(src)
  return heroVariants.find((entry) => entry.src === path)
}
