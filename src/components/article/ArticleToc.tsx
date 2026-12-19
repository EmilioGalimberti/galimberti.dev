import { formatTocIndex } from '../../lib/article-layout'
import type { ArticleHeading } from '../../lib/rehype-heading-ids'

/**
 * Índice numerado de secciones del artículo (F013, D022).
 *
 * - Desktop (`variant="desktop"`): carril pegado al borde izquierdo de la
 *   pantalla y fijo durante la lectura (`lg:sticky lg:top-8`), con contraste
 *   sobrio en reposo (`text-ink-faint`, WCAG AA) y `aria-current="location"`
 *   listo para F014.
 * - Mobile/tablet (`variant="mobile"`): `<details>` nativo colapsable y compacto
 *   arriba del cuerpo, 100% funcional sin JavaScript.
 */
export type ArticleTocProps = {
  headings: readonly ArticleHeading[]
  variant: 'desktop' | 'mobile'
  activeSectionId?: string
}

export function ArticleToc({ headings, variant, activeSectionId }: ArticleTocProps) {
  if (headings.length === 0) {
    return null
  }

  if (variant === 'mobile') {
    return (
      <details
        data-article-toc="mobile"
        className="group mx-auto mb-8 w-full max-w-(--measure-prose) border-y border-line/70 lg:hidden"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2.5 font-mono text-xs tracking-label text-ink-faint select-none hover:text-ink [&::-webkit-details-marker]:hidden">
          <span>Contenido ({headings.length})</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            width={14}
            height={14}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-ink-faint transition-transform duration-(--duration-fast) ease-(--ease-out) group-open:rotate-180"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </summary>

        <nav aria-label="Índice del artículo" className="border-t border-line/60 py-2">
          <ol className="m-0 flex list-none flex-col p-0">
            {headings.map((heading, index) => (
              <li key={heading.id} className={heading.depth === 3 ? 'pl-4' : undefined}>
                <a
                  href={`#${heading.id}`}
                  className="flex min-h-11 items-baseline gap-2.5 py-2 text-sm text-ink-muted no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-ink"
                >
                  <span className="w-5 shrink-0 font-mono text-xs text-ink-faint tabular-nums">
                    {formatTocIndex(index)}
                  </span>
                  <span className="min-w-0 break-words">{heading.text}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
    )
  }

  return (
    <aside
      aria-label="Índice del artículo"
      data-article-toc="desktop"
      className="hidden min-w-0 lg:block"
    >
      <div className="w-full max-w-[14rem] lg:sticky lg:top-8">
        <nav aria-labelledby="article-toc-heading" className="flex flex-col">
          <p
            id="article-toc-heading"
            className="m-0 pb-3 font-mono text-xs tracking-label text-ink-faint"
          >
            Contenido
          </p>

          <ol className="m-0 flex list-none flex-col gap-1 border-t border-line/70 pt-3 p-0">
            {headings.map((heading, index) => {
              const isActive = activeSectionId === heading.id

              return (
                <li key={heading.id} className={heading.depth === 3 ? 'pl-3' : undefined}>
                  <a
                    href={`#${heading.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    className={[
                      'group flex items-baseline gap-2.5 py-1.5 text-sm leading-[1.45] no-underline transition-[color] duration-(--duration-fast) ease-(--ease-out) hover:text-ink',
                      isActive ? 'text-ink' : 'text-ink-faint',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'w-5 shrink-0 font-mono text-xs tabular-nums transition-[color] duration-(--duration-fast) ease-(--ease-out)',
                        isActive ? 'text-brand' : 'text-ink-faint group-hover:text-brand',
                      ].join(' ')}
                    >
                      {formatTocIndex(index)}
                    </span>
                    <span className="min-w-0 break-words">{heading.text}</span>
                  </a>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>
    </aside>
  )
}
