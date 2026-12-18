declare module '*.mdx' {
  import type { MDXContent } from 'mdx/types'

  /**
   * Frontmatter exportado por `remark-mdx-frontmatter`.
   * Se tipa como `unknown` a propósito para forzar su validación por el esquema
   * Zod canónico en `src/lib/articles.ts` antes de consumirse.
   */
  export const frontmatter: unknown

  const MDXComponent: MDXContent
  export default MDXComponent
}
