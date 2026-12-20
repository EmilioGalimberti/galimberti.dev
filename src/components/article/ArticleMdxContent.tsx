import type { ComponentPropsWithoutRef } from 'react'
import type { MDXComponents, MDXContent } from 'mdx/types'
import { selectInlineMobileVisuals } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Renderizador tipográfico minimalista del cuerpo MDX (F013, D022).
 *
 * Prioriza lectura serena centrada en Geist Variable (~65–75 caracteres por
 * línea) sin ornamentación innecesaria. En mobile/tablet (`< lg`), integra
 * visuales específicos de sección cuando aportan una imagen distinta de la
 * portada, sin JavaScript ni sticky lateral.
 */
export type ArticleMdxContentProps = {
  Content: MDXContent
  visuals: readonly ArticleVisual[]
  excludeVisualSource?: string
}

export function ArticleMdxContent({
  Content,
  visuals,
  excludeVisualSource,
}: ArticleMdxContentProps) {
  const inlineVisualBySectionId = selectInlineMobileVisuals(visuals, {
    excludeSource: excludeVisualSource,
  })

  const renderInlineVisual = (sectionId: string | undefined) => {
    if (!sectionId) return null
    const visual = inlineVisualBySectionId.get(sectionId)
    if (!visual) return null

    return (
      <div className="my-8 flex justify-center lg:hidden">
        <ArticleVisualCard visual={visual} variant="inline" />
      </div>
    )
  }

  const components: MDXComponents = {
    h2: ({ id, className, children, ...props }: ComponentPropsWithoutRef<'h2'>) => (
      <>
        <h2
          id={id}
          {...props}
          className={[
            'mt-12 mb-0 scroll-mt-8 text-xl font-medium tracking-[-0.02em] text-balance text-ink first:mt-0',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {children}
        </h2>
        {renderInlineVisual(id)}
      </>
    ),
    h3: ({ id, className, children, ...props }: ComponentPropsWithoutRef<'h3'>) => (
      <>
        <h3
          id={id}
          {...props}
          className={[
            'mt-8 mb-0 scroll-mt-8 text-base font-medium tracking-[-0.01em] text-balance text-ink',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {children}
        </h3>
        {renderInlineVisual(id)}
      </>
    ),
    p: ({ className, ...props }: ComponentPropsWithoutRef<'p'>) => (
      <p
        {...props}
        className={[
          'mt-5 mb-0 text-base leading-[1.75] break-words text-ink-muted first:mt-0',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    blockquote: ({ className, ...props }: ComponentPropsWithoutRef<'blockquote'>) => (
      <blockquote
        {...props}
        className={[
          'my-8 border-l border-line-strong/80 pl-5 text-sm leading-[1.7] text-ink-faint first:mt-0 [&>p]:mt-3 [&>p]:text-sm [&>p]:leading-[1.7] [&>p:first-child]:mt-0',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    ul: ({ className, ...props }: ComponentPropsWithoutRef<'ul'>) => (
      <ul
        {...props}
        className={[
          'mt-5 mb-0 list-disc space-y-2.5 pl-5 text-base leading-[1.75] text-ink-muted marker:text-ink-faint',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    ol: ({ className, ...props }: ComponentPropsWithoutRef<'ol'>) => (
      <ol
        {...props}
        className={[
          'mt-5 mb-0 list-decimal space-y-2.5 pl-5 text-base leading-[1.75] text-ink-muted marker:text-ink-faint',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    li: ({ className, ...props }: ComponentPropsWithoutRef<'li'>) => (
      <li {...props} className={['break-words', className].filter(Boolean).join(' ')} />
    ),
    strong: ({ className, ...props }: ComponentPropsWithoutRef<'strong'>) => (
      <strong
        {...props}
        className={['font-medium text-ink', className].filter(Boolean).join(' ')}
      />
    ),
    a: ({ className, ...props }: ComponentPropsWithoutRef<'a'>) => (
      <a {...props} className={['break-words', className].filter(Boolean).join(' ')} />
    ),
    code: ({ className, ...props }: ComponentPropsWithoutRef<'code'>) => (
      <code
        {...props}
        className={['border-b border-line font-mono text-[0.875em] text-ink', className]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    pre: ({ className, ...props }: ComponentPropsWithoutRef<'pre'>) => (
      <pre
        {...props}
        className={[
          'my-7 overflow-x-auto border-l border-line-strong/80 pl-5 font-mono text-sm leading-[1.65] text-ink [&_code]:border-0 [&_code]:p-0 [&_code]:text-inherit',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    hr: ({ className, ...props }: ComponentPropsWithoutRef<'hr'>) => (
      <hr
        {...props}
        className={['my-12 border-0 border-t border-line/60', className].filter(Boolean).join(' ')}
      />
    ),
    img: ({ className, alt = '', ...props }: ComponentPropsWithoutRef<'img'>) => (
      <img
        alt={alt}
        loading="lazy"
        decoding="async"
        {...props}
        className={['my-8 block h-auto max-w-full', className].filter(Boolean).join(' ')}
      />
    ),
    table: ({ className, ...props }: ComponentPropsWithoutRef<'table'>) => (
      <div className="my-7 overflow-x-auto">
        <table
          {...props}
          className={[
            'w-full border-collapse text-left text-sm text-ink-muted [&_td]:border-b [&_td]:border-line/70 [&_td]:py-2.5 [&_td]:pr-4 [&_th]:border-b [&_th]:border-line-strong [&_th]:py-2.5 [&_th]:pr-4 [&_th]:font-medium [&_th]:text-ink',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
        />
      </div>
    ),
  }

  return (
    <div data-article-prose className="min-w-0 max-w-(--measure-prose)">
      <Content components={components} />
    </div>
  )
}
