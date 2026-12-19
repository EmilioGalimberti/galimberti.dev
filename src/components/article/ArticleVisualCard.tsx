import type { ArticleVisual } from '../../lib/content-schema'

/**
 * Pieza visual asociada a una sección de artículo (F013).
 *
 * Soporta tanto visuales con imagen (`visual.image` + `visual.alt`) como
 * visuales basados en frase/reflexión editorial cuando todavía no existe un
 * asset verificado. Mantiene siempre la frase en texto HTML real
 * (`docs/ARTICLES.md`, `docs/ACCESSIBILITY.md`).
 */
export type ArticleVisualCardProps = {
  visual: ArticleVisual
  sectionTitle: string
  variant: 'sidebar' | 'inline'
  index?: number
  total?: number
}

export function ArticleVisualCard({
  visual,
  sectionTitle,
  variant,
  index,
  total,
}: ArticleVisualCardProps) {
  const isSidebar = variant === 'sidebar'
  const showPosition = isSidebar && index !== undefined && total !== undefined && total > 1

  return (
    <figure
      data-article-visual={variant}
      data-visual-section={visual.sectionId}
      className="m-0 overflow-hidden rounded-md border border-line bg-surface"
    >
      <div aria-hidden="true" className="h-0.5 w-full bg-brand/70" />

      {visual.image ? (
        <div className="aspect-16/10 w-full overflow-hidden border-b border-line bg-raised">
          <img
            src={visual.image}
            alt={visual.alt ?? ''}
            width={960}
            height={600}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <figcaption className={isSidebar ? 'flex flex-col gap-3 p-5' : 'flex flex-col gap-2 p-4'}>
        {isSidebar ? (
          <div className="flex items-center justify-between gap-3 font-mono text-xs tracking-label text-ink-faint">
            <span className="min-w-0 truncate">{sectionTitle}</span>
            {showPosition ? (
              <span className="shrink-0 tabular-nums">
                {`${String(index + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}`}
              </span>
            ) : null}
          </div>
        ) : null}

        <p
          className={
            isSidebar
              ? 'm-0 text-base leading-[1.6] text-ink'
              : 'm-0 text-sm leading-[1.6] text-ink'
          }
        >
          {visual.caption}
        </p>
      </figcaption>
    </figure>
  )
}
