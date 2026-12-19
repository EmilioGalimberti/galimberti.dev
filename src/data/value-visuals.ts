/**
 * Asset por defecto del visual de valores en artículos (F013, D022).
 *
 * Los originales aportados por Emilio viven intactos en `assets/values/`
 * (`be_kindanimated.mp4`, `be_kind1920x1080.jpeg` y `be_kind.jpg`). Desde
 * `public/` se sirven las variantes optimizadas para web:
 * - Video silencioso liviano en VP9 (`.webm`) + H.264 `faststart` (`.mp4`).
 * - Poster del cuadro inicial (`1280×720`) en AVIF/WebP/JPEG para pintar de
 *   inmediato sin salto de layout (CLS) y como vista estática accesible bajo
 *   `prefers-reduced-motion: reduce` o carga lenta.
 *
 * Cuando un artículo declare su propia `visual.image` en frontmatter (o en F014
 * al sincronizar visuales distintos por sección), ese asset específico reemplaza
 * a este visual de valores por defecto.
 */
export type ValueVisualVideo = {
  readonly webm?: string
  readonly mp4: string
}

export type ValueVisualAsset = {
  readonly video?: ValueVisualVideo
  readonly avif?: string
  readonly webp?: string
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
}

export const defaultValueVisual: ValueVisualAsset = {
  video: {
    webm: '/media/values/be-kind.webm',
    mp4: '/media/values/be-kind.mp4',
  },
  avif: '/images/values/be-kind-poster.avif',
  webp: '/images/values/be-kind-poster.webp',
  src: '/images/values/be-kind-poster.jpg',
  width: 1280,
  height: 720,
  alt: 'Escena animada de valores sobre fondo espacial nocturno con la Tierra pixelada en azul y pasto iluminado en el horizonte: Be kind — Where others are harsh, be the light.',
}
