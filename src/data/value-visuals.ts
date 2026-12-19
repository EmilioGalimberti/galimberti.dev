/**
 * Asset por defecto del panel visual de valores en artículos (F013).
 *
 * El original aportado por Emilio vive intacto en `assets/values/be_kind.jpg`;
 * estas variantes optimizadas se sirven desde `public/images/values/` con sus
 * dimensiones exactas declaradas para evitar CLS.
 *
 * Cuando un artículo declare su propia `visual.image` en frontmatter (o en F014
 * al sincronizar visuales distintos por sección), ese asset específico reemplaza
 * a este visual de valores por defecto.
 */
export type ValueVisualAsset = {
  readonly avif?: string
  readonly webp?: string
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
}

export const defaultValueVisual: ValueVisualAsset = {
  avif: '/images/values/be-kind.avif',
  webp: '/images/values/be-kind.webp',
  src: '/images/values/be-kind.jpg',
  width: 736,
  height: 1308,
  alt: 'Ilustración de valores sobre fondo espacial negro y azul con pasto en el horizonte: Be kind — Where others are harsh, be the light.',
}
