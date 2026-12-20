declare module '*.mdx' {
  import type { MDXContent } from 'mdx/types'
  import type { ArticleHeading } from '../lib/rehype-heading-ids.ts'

  /**
   * Frontmatter exportado por `remark-mdx-frontmatter`.
   * Se tipa como `unknown` a propósito para forzar su validación por el esquema
   * Zod canónico en `src/lib/articles.ts` antes de consumirse.
   */
  export const frontmatter: unknown

  /**
   * Lista ordenada de encabezados `##`/`###` exportada en compilación por
   * `rehypeAsciiHeadingIds` con los mismos `id` presentes en el DOM.
   */
  export const headings: readonly ArticleHeading[]

  const MDXComponent: MDXContent
  export default MDXComponent
}
