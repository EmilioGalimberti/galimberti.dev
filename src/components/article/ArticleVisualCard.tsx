import { useEffect, useRef } from 'react'
import { resolveArticleVisualAsset } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'

/**
 * Pieza visual de valores para artículos (F013, D022).
 *
 * - `hero`: integra la escena de valores sobre `bg-canvas` con `mix-blend-lighten`.
 *   Cuando el asset incluye video, `<picture>` y `<video>` son estrictamente
 *   mutuamente excluyentes por CSS (`motion-safe:hidden` vs. `hidden motion-safe:block`):
 *   - En movimiento normal solo se pinta `<video poster="...">` directamente
 *     sobre `bg-canvas`, evitando que una imagen estática debajo sangre a través
 *     de `mix-blend-mode: lighten` (sin nubes congeladas fantasma).
 *   - Con `prefers-reduced-motion: reduce` (con o sin JS) el video se oculta y
 *     se pausa, quedando visible únicamente el `<picture>` estático AVIF/WebP/JPG.
 * - `inline`: visual específico de una sección en mobile/tablet (`< lg`).
 */
export type ArticleVisualCardProps = {
  visual?: ArticleVisual
  variant: 'hero' | 'inline'
}

export function ArticleVisualCard({ visual, variant }: ArticleVisualCardProps) {
  const asset = resolveArticleVisualAsset(visual)
  const isHero = variant === 'hero'
  const showVideo = isHero && Boolean(asset.video)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !showVideo) return

    video.defaultMuted = true
    video.muted = true

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    const syncPlayback = () => {
      if (motionQuery?.matches) {
        video.pause()
        return
      }
      if (video.paused) {
        void Promise.resolve(video.play()).catch(() => {
          // Si el navegador bloquea autoplay, el poster del video permanece visible.
        })
      }
    }

    syncPlayback()
    motionQuery?.addEventListener('change', syncPlayback)
    return () => {
      motionQuery?.removeEventListener('change', syncPlayback)
    }
  }, [showVideo])

  const mediaObjectClass = isHero
    ? 'h-full w-full object-cover object-center lg:object-left'
    : 'h-full w-full object-cover object-center'

  const pictureClass = showVideo
    ? 'block h-full w-full mix-blend-lighten motion-safe:hidden'
    : isHero
      ? 'block h-full w-full mix-blend-lighten'
      : 'block h-full w-full'

  return (
    <figure
      data-article-visual={variant}
      data-visual-section={visual?.sectionId}
      className={
        isHero
          ? 'article-hero-media-stage relative m-0 aspect-video w-full overflow-hidden bg-canvas lg:aspect-auto lg:h-full lg:w-full'
          : 'm-0 aspect-video w-full max-w-[34rem] overflow-hidden bg-canvas'
      }
    >
      <picture className={pictureClass}>
        {asset.avif ? <source srcSet={asset.avif} type="image/avif" /> : null}
        {asset.webp ? <source srcSet={asset.webp} type="image/webp" /> : null}
        <img
          src={asset.src}
          alt={asset.alt}
          width={asset.width}
          height={asset.height}
          loading={isHero ? 'eager' : 'lazy'}
          fetchPriority={isHero ? 'high' : undefined}
          decoding="async"
          className={`block ${mediaObjectClass}`}
        />
      </picture>

      {showVideo && asset.video ? (
        <video
          ref={videoRef}
          data-article-hero-video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={asset.webp ?? asset.src}
          width={asset.width}
          height={asset.height}
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          disableRemotePlayback
          className={`article-hero-video pointer-events-none absolute inset-0 hidden mix-blend-lighten motion-safe:block ${mediaObjectClass}`}
        >
          {asset.video.webm ? <source src={asset.video.webm} type="video/webm" /> : null}
          <source src={asset.video.mp4} type="video/mp4" />
        </video>
      ) : null}

      {showVideo || visual?.caption ? (
        <figcaption className="sr-only">
          {showVideo ? <span className="hidden motion-safe:inline">{asset.alt}</span> : null}
          {showVideo && visual?.caption ? ' ' : null}
          {visual?.caption ?? null}
        </figcaption>
      ) : null}
    </figure>
  )
}
