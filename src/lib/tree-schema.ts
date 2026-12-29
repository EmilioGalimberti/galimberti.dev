import { z } from 'zod'
import { paths } from '../app/paths.ts'
import {
  ARTICLE_SECTIONS,
  articleSectionSchema,
  ContentValidationError,
  normalizeComparisonText,
  type ArticleFrontmatter,
  type ArticleSection,
  type ContentValidationIssue,
} from './content-schema.ts'

/**
 * Esquema y validación de integridad del árbol narrativo (F015).
 *
 * Fuente de verdad compartida entre:
 * - El validador CLI (`npm run validate:content`).
 * - El plugin de build de Vite (`vite.config.ts`).
 * - El loader en tiempo de ejecución (`src/lib/tree.ts`), que alimenta tanto
 *   al árbol SVG desktop (F016/F017) como a la lista mobile equivalente (F018).
 *
 * No importa APIs de Node (`node:*`) ni APIs del DOM para funcionar tanto en
 * Node 22 como en el bundle del navegador y SSR prerender.
 */

export const TREE_SECTIONS = ARTICLE_SECTIONS
export type TreeSection = ArticleSection

export const DEFAULT_TREE_SECTION_LABELS: Readonly<Record<TreeSection, string>> = {
  raiz: 'Raíces',
  tronco: 'Tronco',
  fruto: 'Frutos',
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const treePositionSchema = z
  .object({
    x: z.number({ error: 'position.x debe ser un número finito.' }).finite({
      error: 'position.x debe ser un número finito.',
    }),
    y: z.number({ error: 'position.y debe ser un número finito.' }).finite({
      error: 'position.y debe ser un número finito.',
    }),
  })
  .strict()

export const treeViewBoxSchema = z
  .object({
    minX: z.number({ error: 'viewBox.minX debe ser un número finito.' }).finite({
      error: 'viewBox.minX debe ser un número finito.',
    }),
    minY: z.number({ error: 'viewBox.minY debe ser un número finito.' }).finite({
      error: 'viewBox.minY debe ser un número finito.',
    }),
    width: z
      .number({ error: 'viewBox.width debe ser un número finito.' })
      .finite({ error: 'viewBox.width debe ser un número finito.' })
      .positive({ error: 'viewBox.width debe ser mayor que 0.' }),
    height: z
      .number({ error: 'viewBox.height debe ser un número finito.' })
      .finite({ error: 'viewBox.height debe ser un número finito.' })
      .positive({ error: 'viewBox.height debe ser mayor que 0.' }),
  })
  .strict()

export const treeNodeDefinitionSchema = z
  .object({
    id: z.string({ error: 'id es obligatorio y debe ser un texto.' }).trim().regex(SLUG_RE, {
      error: 'id debe usar kebab-case ASCII (minúsculas, números y guiones).',
    }),
    slug: z.string({ error: 'slug es obligatorio y debe ser un texto.' }).trim().regex(SLUG_RE, {
      error: 'slug debe usar kebab-case ASCII (minúsculas, números y guiones).',
    }),
    section: articleSectionSchema,
    position: treePositionSchema,
    title: z
      .string({ error: 'title debe ser un texto.' })
      .trim()
      .min(1, { error: 'title no puede estar vacío.' })
      .optional(),
    summary: z
      .string({ error: 'summary debe ser un texto.' })
      .trim()
      .min(40, {
        error: 'summary debe tener al menos 40 caracteres para previews legibles.',
      })
      .max(220, {
        error: 'summary no debe superar los 220 caracteres para previews legibles.',
      })
      .optional(),
  })
  .strict()

export const treeDatasetSchema = z
  .object({
    viewBox: treeViewBoxSchema,
    nodes: z
      .array(treeNodeDefinitionSchema, {
        error: 'nodes debe ser una lista de nodos del árbol.',
      })
      .min(1, { error: 'El árbol debe declarar al menos un nodo.' }),
  })
  .strict()

export type TreePosition = Readonly<z.infer<typeof treePositionSchema>>
export type TreeViewBox = Readonly<z.infer<typeof treeViewBoxSchema>>

export type TreeNodeDefinition = {
  readonly id: string
  readonly slug: string
  readonly section: TreeSection
  readonly position: TreePosition
  /** Título opcional específico para el nodo; por defecto hereda el del artículo MDX. */
  readonly title?: string
  /** Resumen opcional específico para el nodo; por defecto hereda el del artículo MDX. */
  readonly summary?: string
}

export type TreeDataset = {
  readonly viewBox: TreeViewBox
  readonly nodes: readonly TreeNodeDefinition[]
}

/**
 * Nodo validado y resuelto del árbol navegable (`docs/CONTENT.md`).
 *
 * Comparte el mismo contrato de datos entre el árbol SVG desktop (F016/F017) y
 * la lista mobile equivalente agrupada por secciones (F018).
 */
export type TreeNode = {
  readonly id: string
  readonly title: string
  readonly summary: string
  readonly slug: string
  readonly section: TreeSection
  readonly position: TreePosition
  /** Destino interno canónico generado con `paths.article(slug)`. */
  readonly href: string
  /** Índice narrativo (0-based) dentro de su sección. */
  readonly order: number
  /** Refleja si el artículo de destino sigue siendo contenido de prototipo (D013). */
  readonly isPlaceholder: boolean
}

export type TreeArticleReference = {
  readonly sourcePath?: string
  readonly slug: string
  readonly title: string
  readonly summary: string
  readonly section: TreeSection
  readonly published: boolean
  readonly isPlaceholder: boolean
}

export type TreeSectionBandInput = {
  readonly section: TreeSection
  readonly label: string
  readonly headline: string
  readonly summary: string
  readonly isPlaceholder: boolean
}

export type TreeSectionGroup = {
  readonly section: TreeSection
  readonly label: string
  readonly headline: string
  readonly summary: string
  readonly isPlaceholder: boolean
  readonly nodes: readonly TreeNode[]
}

export type ResolvedTree = {
  readonly viewBox: TreeViewBox
  readonly viewBoxAttr: string
  readonly nodes: readonly TreeNode[]
  readonly sections: readonly TreeSectionGroup[]
}

export type ValidateTreeDataOptions = {
  sourcePath?: string
  /** Exige que cada artículo con `published: true` tenga un nodo en el árbol (por defecto `true`). */
  requireAllPublishedArticlesLinked?: boolean
  /** Exige al menos un nodo válido en cada sección (`raiz`, `tronco`, `fruto`). Por defecto `false`. */
  requireAllSections?: boolean
  /** Metadatos editoriales de cada banda para construir los grupos compartidos con mobile. */
  sectionBands?: readonly TreeSectionBandInput[]
  /** Omite la validación cruzada contra artículos (solo valida estructura, duplicados y viewBox). */
  skipArticleRelationChecks?: boolean
}

function formatZodPath(path: readonly PropertyKey[]): string {
  if (path.length === 0) return 'tree'
  let result = ''
  for (const segment of path) {
    if (typeof segment === 'number') {
      result += `[${segment}]`
    } else {
      const key = String(segment)
      result += result.length === 0 ? key : `.${key}`
    }
  }
  return result
}

function zodErrorToIssues(source: string, error: z.ZodError): ContentValidationIssue[] {
  return error.issues.map((issue) => ({
    source,
    field: formatZodPath(issue.path),
    message: issue.message,
  }))
}

/** Formatea un `TreeViewBox` en el atributo SVG `viewBox="minX minY width height"`. */
export function formatTreeViewBox(viewBox: TreeViewBox): string {
  return `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`
}

/** Comprueba si una coordenada `{ x, y }` cae dentro de los límites del `viewBox`. */
export function isPositionInsideViewBox(position: TreePosition, viewBox: TreeViewBox): boolean {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) return false
  if (
    !Number.isFinite(viewBox.minX) ||
    !Number.isFinite(viewBox.minY) ||
    !Number.isFinite(viewBox.width) ||
    !Number.isFinite(viewBox.height) ||
    viewBox.width <= 0 ||
    viewBox.height <= 0
  ) {
    return false
  }
  const maxX = viewBox.minX + viewBox.width
  const maxY = viewBox.minY + viewBox.height
  return (
    position.x >= viewBox.minX &&
    position.x <= maxX &&
    position.y >= viewBox.minY &&
    position.y <= maxY
  )
}

/** Adapta el frontmatter validado de un artículo al contrato mínimo usado por el árbol. */
export function articleFrontmatterToTreeReference(
  frontmatter: ArticleFrontmatter,
  sourcePath?: string,
): TreeArticleReference {
  return {
    ...(sourcePath !== undefined ? { sourcePath } : {}),
    slug: frontmatter.slug,
    title: frontmatter.title,
    summary: frontmatter.summary,
    section: frontmatter.section,
    published: frontmatter.published,
    isPlaceholder: frontmatter.isPlaceholder,
  }
}

/**
 * Agrupa los nodos ya validados por sección en orden narrativo
 * (`raiz` → `tronco` → `fruto`) preservando los mismos objetos `TreeNode` para
 * desktop y lista mobile.
 */
export function groupTreeNodesBySection(
  nodes: readonly TreeNode[],
  sectionBands: readonly TreeSectionBandInput[] = [],
): readonly TreeSectionGroup[] {
  const bandBySection = new Map<TreeSection, TreeSectionBandInput>(
    sectionBands.map((band) => [band.section, band]),
  )

  return TREE_SECTIONS.map((section) => {
    const band = bandBySection.get(section)
    const sectionNodes = nodes
      .filter((node) => node.section === section)
      .sort((a, b) => a.order - b.order)

    return {
      section,
      label: band?.label ?? DEFAULT_TREE_SECTION_LABELS[section],
      headline: band?.headline ?? '',
      summary: band?.summary ?? '',
      isPlaceholder: band?.isPlaceholder ?? sectionNodes.some((node) => node.isPlaceholder),
      nodes: sectionNodes,
    }
  })
}

/**
 * Valida el dataset del árbol y su integridad referencial frente a la
 * colección de artículos MDX:
 *
 * - Esquema estricto de `viewBox` y nodos.
 * - Unicidad global de `id`, `slug` y coordenadas exactas `(x, y)`.
 * - Coordenadas dentro de los límites del `viewBox`.
 * - Cada nodo apunta a un artículo existente, publicado (`published: true`) y
 *   de la misma sección.
 * - Ningún resumen repite únicamente el título del nodo.
 * - Ningún artículo publicado queda huérfano fuera del árbol (configurable).
 */
export function validateTreeData(
  rawDataset: unknown,
  articles: readonly TreeArticleReference[],
  options: ValidateTreeDataOptions = {},
): { tree: ResolvedTree | null; issues: ContentValidationIssue[] } {
  const {
    sourcePath = 'src/data/tree.ts',
    requireAllPublishedArticlesLinked = true,
    requireAllSections = false,
    sectionBands = [],
    skipArticleRelationChecks = false,
  } = options

  const parsed = treeDatasetSchema.safeParse(rawDataset)
  if (!parsed.success) {
    return {
      tree: null,
      issues: zodErrorToIssues(sourcePath, parsed.error),
    }
  }

  const dataset = parsed.data
  const { viewBox } = dataset
  const maxX = viewBox.minX + viewBox.width
  const maxY = viewBox.minY + viewBox.height

  const issues: ContentValidationIssue[] = []
  const idOwners = new Map<string, number>()
  const slugOwners = new Map<string, string>()
  const positionOwners = new Map<string, string>()
  const articleBySlug = new Map<string, TreeArticleReference>()
  const referencedSlugs = new Set<string>()

  for (const article of articles) {
    if (!articleBySlug.has(article.slug)) {
      articleBySlug.set(article.slug, article)
    }
  }

  const resolvedBySection: Record<TreeSection, TreeNode[]> = {
    raiz: [],
    tronco: [],
    fruto: [],
  }

  for (let index = 0; index < dataset.nodes.length; index += 1) {
    const node = dataset.nodes[index]
    if (!node) continue

    const previousIdIndex = idOwners.get(node.id)
    if (previousIdIndex !== undefined) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].id`,
        message: `id duplicado "${node.id}" (ya declarado en nodes[${previousIdIndex}]).`,
      })
    } else {
      idOwners.set(node.id, index)
    }

    const previousSlugOwner = slugOwners.get(node.slug)
    if (previousSlugOwner !== undefined) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].slug`,
        message: `slug duplicado "${node.slug}" (ya referenciado por el nodo "${previousSlugOwner}").`,
      })
    } else {
      slugOwners.set(node.slug, node.id)
    }

    if (node.position.x < viewBox.minX || node.position.x > maxX) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].position.x`,
        message: `Coordenada x (${node.position.x}) fuera del viewBox [${viewBox.minX}, ${maxX}].`,
      })
    }

    if (node.position.y < viewBox.minY || node.position.y > maxY) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].position.y`,
        message: `Coordenada y (${node.position.y}) fuera del viewBox [${viewBox.minY}, ${maxY}].`,
      })
    }

    const positionKey = `${node.position.x},${node.position.y}`
    const previousPositionOwner = positionOwners.get(positionKey)
    if (previousPositionOwner !== undefined) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].position`,
        message: `Posición (${node.position.x}, ${node.position.y}) duplicada con el nodo "${previousPositionOwner}".`,
      })
    } else {
      positionOwners.set(positionKey, node.id)
    }

    if (skipArticleRelationChecks) {
      if (
        node.title !== undefined &&
        node.summary !== undefined &&
        normalizeComparisonText(node.summary) === normalizeComparisonText(node.title)
      ) {
        issues.push({
          source: sourcePath,
          field: `nodes[${index}].summary`,
          message: `El resumen del nodo "${node.id}" no puede repetir únicamente el título.`,
        })
      }
      continue
    }

    const article = articleBySlug.get(node.slug)
    if (!article) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].slug`,
        message: `El nodo "${node.id}" apunta a un artículo inexistente ("${node.slug}").`,
      })
      continue
    }

    referencedSlugs.add(article.slug)

    if (!article.published) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].slug`,
        message: `El nodo "${node.id}" apunta a un artículo no publicado ("${node.slug}"); un nodo visible no puede enlazar a un borrador.`,
      })
      continue
    }

    if (node.section !== article.section) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].section`,
        message: `La sección del nodo "${node.id}" ("${node.section}") no coincide con la del artículo "${node.slug}" ("${article.section}").`,
      })
    }

    const resolvedTitle = (node.title ?? article.title).trim()
    const resolvedSummary = (node.summary ?? article.summary).trim()

    if (resolvedTitle.length === 0) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].title`,
        message: `El título resuelto del nodo "${node.id}" no puede estar vacío.`,
      })
    }

    if (resolvedSummary.length < 40 || resolvedSummary.length > 220) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].summary`,
        message: `El resumen del nodo "${node.id}" debe tener entre 40 y 220 caracteres.`,
      })
    } else if (
      normalizeComparisonText(resolvedSummary) === normalizeComparisonText(resolvedTitle)
    ) {
      issues.push({
        source: sourcePath,
        field: `nodes[${index}].summary`,
        message: `El resumen del nodo "${node.id}" no puede repetir únicamente el título.`,
      })
    }

    const bucket = resolvedBySection[node.section]
    bucket.push({
      id: node.id,
      title: resolvedTitle,
      summary: resolvedSummary,
      slug: article.slug,
      section: node.section,
      position: { x: node.position.x, y: node.position.y },
      href: paths.article(article.slug),
      order: bucket.length,
      isPlaceholder: article.isPlaceholder,
    })
  }

  if (!skipArticleRelationChecks && requireAllPublishedArticlesLinked) {
    for (const article of articles) {
      if (!article.published) continue
      if (!referencedSlugs.has(article.slug)) {
        issues.push({
          source: article.sourcePath ?? sourcePath,
          field: 'slug',
          message: `El artículo publicado "${article.slug}" es huérfano: ningún nodo del árbol apunta a él.`,
        })
      }
    }
  }

  if (!skipArticleRelationChecks && requireAllSections) {
    for (const section of TREE_SECTIONS) {
      if (resolvedBySection[section].length === 0) {
        issues.push({
          source: sourcePath,
          field: 'nodes',
          message: `Falta al menos un nodo válido en la sección "${section}".`,
        })
      }
    }
  }

  if (issues.length > 0 || skipArticleRelationChecks) {
    return { tree: null, issues }
  }

  const orderedNodes: TreeNode[] = [
    ...resolvedBySection.raiz,
    ...resolvedBySection.tronco,
    ...resolvedBySection.fruto,
  ]

  return {
    tree: {
      viewBox: dataset.viewBox,
      viewBoxAttr: formatTreeViewBox(dataset.viewBox),
      nodes: orderedNodes,
      sections: groupTreeNodesBySection(orderedNodes, sectionBands),
    },
    issues: [],
  }
}

/**
 * Valida y construye el árbol resuelto; lanza `ContentValidationError` ante
 * cualquier error de esquema, coordenadas o integridad referencial.
 */
export function resolveTreeData(
  rawDataset: unknown,
  articles: readonly TreeArticleReference[],
  options: ValidateTreeDataOptions = {},
): ResolvedTree {
  const { tree, issues } = validateTreeData(rawDataset, articles, options)
  if (!tree || issues.length > 0) {
    throw new ContentValidationError(issues)
  }
  return tree
}
