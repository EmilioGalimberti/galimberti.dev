import { useLoaderData } from 'react-router'
import type { ArticleLoaderData } from '../app/routes'
import { ArticleLayout } from '../components/article/ArticleLayout'
import { getArticleBySlug } from '../lib/articles'
import { useDocumentTitle } from '../lib/use-document-title'
import { NotFound } from './NotFound'

/**
 * Vista de artículo MDX prerenderizado (F012 + F013).
 *
 * Carga el artículo validado por `articleLoader` (`src/app/routes.ts`) y
 * delega la composición responsive de lectura y visuales en `ArticleLayout`.
 */
export function Article() {
  const { slug } = useLoaderData<ArticleLoaderData>()
  if (!slug) {
    return <NotFound />
  }

  return <ArticleView slug={slug} />
}

function ArticleView({ slug }: { slug: string }) {
  const article = getArticleBySlug(slug)
  useDocumentTitle(article?.frontmatter.title ?? 'Artículo')

  if (!article) {
    return <NotFound />
  }

  return <ArticleLayout article={article} />
}
