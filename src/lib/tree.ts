import { prototypeHomeContent } from '../data/prototype-home.ts'
import { treeDataset } from '../data/tree.ts'
import { getAllArticles, type LoadedArticle } from './articles.ts'
import {
  articleFrontmatterToTreeReference,
  resolveTreeData,
  type ResolvedTree,
  type TreeDataset,
  type TreeNode,
  type TreeSection,
  type TreeSectionBandInput,
  type TreeSectionGroup,
  type TreeViewBox,
} from './tree-schema.ts'

/**
 * Loader validado del árbol narrativo (F015).
 *
 * Conecta la definición estructural de `src/data/tree.ts` con los artículos MDX
 * cargados en `src/lib/articles.ts` y los textos de banda de
 * `src/data/prototype-home.ts`, garantizando una única fuente de datos para el
 * árbol SVG desktop (F016/F017) y la lista mobile equivalente (F018).
 */

export function loadTreeFromArticles(
  dataset: TreeDataset,
  articles: readonly LoadedArticle[],
  sectionBands: readonly TreeSectionBandInput[] = prototypeHomeContent.bands,
): ResolvedTree {
  const articleRefs = articles.map((article) =>
    articleFrontmatterToTreeReference(article.frontmatter, article.sourcePath),
  )

  return resolveTreeData(dataset, articleRefs, {
    sourcePath: 'src/data/tree.ts',
    requireAllPublishedArticlesLinked: true,
    requireAllSections: true,
    sectionBands,
  })
}

const resolvedTree: ResolvedTree = loadTreeFromArticles(
  treeDataset,
  getAllArticles({ includeUnpublished: true }),
  prototypeHomeContent.bands,
)

/** Devuelve el árbol completo validado (`viewBox`, nodos ordenados y grupos por sección). */
export function getTree(): ResolvedTree {
  return resolvedTree
}

export function getTreeViewBox(): TreeViewBox {
  return resolvedTree.viewBox
}

/** Lista plana de nodos validados en orden narrativo (`raiz` → `tronco` → `fruto`). */
export function getTreeNodes(): readonly TreeNode[] {
  return resolvedTree.nodes
}

/**
 * Grupos por sección (`raiz`, `tronco`, `fruto`) compartidos por la vista
 * desktop y la lista equivalente mobile (F018).
 */
export function getTreeSections(): readonly TreeSectionGroup[] {
  return resolvedTree.sections
}

export function getTreeNodesBySection(section: TreeSection): readonly TreeNode[] {
  return resolvedTree.sections.find((group) => group.section === section)?.nodes ?? []
}

export function getTreeNodeById(id: string): TreeNode | undefined {
  return resolvedTree.nodes.find((node) => node.id === id)
}

export function getTreeNodeBySlug(slug: string): TreeNode | undefined {
  return resolvedTree.nodes.find((node) => node.slug === slug)
}
