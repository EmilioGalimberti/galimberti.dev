import type { ComponentPropsWithoutRef } from 'react'
import type { MDXComponents, MDXContent } from 'mdx/types'
import { buildArticleVisualMap, resolveVisualSectionTitle } from '../../lib/article-layout'
import type { ArticleVisual } from '../../lib/content-schema'
import type { ArticleHeading } from '../../lib/rehype-heading-ids'
import { ArticleVisualCard } from './ArticleVisualCard'

/**
 * Renderizador tipográfico del cuerpo MDX (F013).
 *
 * Aplica la jerarquía editorial sobre tokens (`tokens.css`) y, en mobile/tablet
 * (`< lg`), integra cada visual de `frontmatter.visuals` inmediatamente junto a
 * su encabezado `##`/`###` sin JavaScript ni manipulación del DOM.
 */
export type ArticleMdxContentProps = {
  Content: MDXContent
  visuals: readonly ArticleVisual[]
  headings: readonly ArticleHeading[]
}

export function ArticleMdxContent({ Content, visuals, headings }: ArticleMdxContentProps) {
  const visualBySectionId = buildArticleVisualMap(visuals)

  const renderInlineVisual = (sectionId: string | undefined) => {
    if (!sectionId) return null
    const visual = visualBySectionId.get(sectionId)
    if (!visual) return null

    return (
      <div className="my-5 lg:hidden">
        <ArticleVisualCard
          visual={visual}
          sectionTitle={resolveVisualSectionTitle(visual, headings)}
          variant="inline"
        />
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
            'mt-11 mb-0 scroll-mt-8 text-2xl font-semibold tracking-[-0.02em] text-balance text-ink first:mt-0',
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
            'mt-8 mb-0 scroll-mt-8 text-lg font-semibold tracking-[-0.01em] text-balance text-ink',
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
          'mt-5 mb-0 text-base leading-[1.72] break-words text-ink-muted first:mt-0',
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
          'my-6 rounded-r-md border-l-2 border-brand/70 bg-surface px-5 py-4 text-sm leading-[1.65] text-ink-muted first:mt-0 [&>p]:mt-3 [&>p]:text-sm [&>p]:leading-[1.65] [&>p:first-child]:mt-0',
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
          'mt-5 mb-0 list-disc space-y-2.5 pl-6 text-base leading-[1.7] text-ink-muted marker:text-ink-faint',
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
          'mt-5 mb-0 list-decimal space-y-2.5 pl-6 text-base leading-[1.7] text-ink-muted marker:text-ink-faint',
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
        className={['font-semibold text-ink', className].filter(Boolean).join(' ')}
      />
    ),
    a: ({ className, ...props }: ComponentPropsWithoutRef<'a'>) => (
      <a {...props} className={['break-words', className].filter(Boolean).join(' ')} />
    ),
    code: ({ className, ...props }: ComponentPropsWithoutRef<'code'>) => (
      <code
        {...props}
        className={[
          'rounded-xs border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.875em] text-ink',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    pre: ({ className, ...props }: ComponentPropsWithoutRef<'pre'>) => (
      <pre
        {...props}
        className={[
          'my-6 overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-sm leading-[1.6] text-ink [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    hr: ({ className, ...props }: ComponentPropsWithoutRef<'hr'>) => (
      <hr
        {...props}
        className={['my-10 border-0 border-t border-line', className].filter(Boolean).join(' ')}
      />
    ),
    img: ({ className, alt = '', ...props }: ComponentPropsWithoutRef<'img'>) => (
      <img
        alt={alt}
        loading="lazy"
        decoding="async"
        {...props}
        className={['my-6 block h-auto max-w-full rounded-md border border-line', className]
          .filter(Boolean)
          .join(' ')}
      />
    ),
    table: ({ className, ...props }: ComponentPropsWithoutRef<'table'>) => (
      <div className="my-6 overflow-x-auto">
        <table
          {...props}
          className={[
            'w-full border-collapse text-left text-sm text-ink-muted [&_td]:border-b [&_td]:border-line [&_td]:py-2.5 [&_td]:pr-4 [&_th]:border-b [&_th]:border-line-strong [&_th]:py-2.5 [&_th]:pr-4 [&_th]:font-semibold [&_th]:text-ink',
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
