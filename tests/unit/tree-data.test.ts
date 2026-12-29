import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { prototypeHomeContent } from '../../src/data/prototype-home'
import { TREE_VIEWBOX, treeDataset } from '../../src/data/tree'
import { getArticleBySlug, getPublishedArticles } from '../../src/lib/articles'
import { ContentValidationError } from '../../src/lib/content-schema'
import {
  getTree,
  getTreeNodeById,
  getTreeNodeBySlug,
  getTreeNodes,
  getTreeNodesBySection,
  getTreeSections,
  getTreeViewBox,
} from '../../src/lib/tree'
import {
  TREE_SECTIONS,
  formatTreeViewBox,
  groupTreeNodesBySection,
  isPositionInsideViewBox,
  resolveTreeData,
  validateTreeData,
  type TreeArticleReference,
  type TreeDataset,
  type TreeNode,
} from '../../src/lib/tree-schema'

function makeArticleRef(overrides: Partial<TreeArticleReference> = {}): TreeArticleReference {
  return {
    sourcePath: 'src/content/articles/articulo-valido.mdx',
    slug: 'articulo-valido',
    title: 'Artículo de prueba válido para el árbol',
    summary:
      'Resumen suficientemente extenso y claro para previsualizar el nodo del árbol en desktop y mobile.',
    section: 'raiz',
    published: true,
    isPlaceholder: true,
    ...overrides,
  }
}

const SAMPLE_ARTICLES: readonly TreeArticleReference[] = [
  makeArticleRef({
    sourcePath: 'src/content/articles/raiz-uno.mdx',
    slug: 'raiz-uno',
    title: 'Primera raíz de prueba',
    summary: 'Resumen de la primera raíz pensado para evaluar la integridad referencial del árbol.',
    section: 'raiz',
  }),
  makeArticleRef({
    sourcePath: 'src/content/articles/tronco-uno.mdx',
    slug: 'tronco-uno',
    title: 'Primer hito de tronco',
    summary: 'Resumen del hito de tronco con suficiente contexto para RR. HH. y equipos técnicos.',
    section: 'tronco',
  }),
  makeArticleRef({
    sourcePath: 'src/content/articles/fruto-uno.mdx',
    slug: 'fruto-uno',
    title: 'Primer proyecto fruto',
    summary: 'Resumen del caso de estudio ficticio correspondiente a la banda de frutos del árbol.',
    section: 'fruto',
  }),
]

const SAMPLE_DATASET: TreeDataset = {
  viewBox: { minX: 0, minY: 0, width: 1000, height: 900 },
  nodes: [
    { id: 'node-raiz-uno', slug: 'raiz-uno', section: 'raiz', position: { x: 250, y: 740 } },
    { id: 'node-tronco-uno', slug: 'tronco-uno', section: 'tronco', position: { x: 500, y: 480 } },
    { id: 'node-fruto-uno', slug: 'fruto-uno', section: 'fruto', position: { x: 750, y: 200 } },
  ],
}

describe('datos e integridad del árbol (F015)', () => {
  describe('dataset real del repositorio y loader compartido', () => {
    it('resuelve todos los artículos publicados en TreeNodes tipados y válidos', () => {
      const tree = getTree()
      const nodes = getTreeNodes()
      const publishedArticles = getPublishedArticles()

      expect(tree.viewBox).toEqual(TREE_VIEWBOX)
      expect(getTreeViewBox()).toEqual(TREE_VIEWBOX)
      expect(tree.viewBoxAttr).toBe('0 0 1000 900')
      expect(nodes).toHaveLength(publishedArticles.length)
      expect(nodes).toHaveLength(10)

      expect(getTreeNodesBySection('raiz')).toHaveLength(3)
      expect(getTreeNodesBySection('tronco')).toHaveLength(4)
      expect(getTreeNodesBySection('fruto')).toHaveLength(3)

      for (const node of nodes) {
        const article = getArticleBySlug(node.slug)
        expect(article, `el nodo ${node.id} debe resolver un artículo publicado`).toBeDefined()
        if (!article) continue

        expect(node.title).toBe(article.frontmatter.title)
        expect(node.summary).toBe(article.frontmatter.summary)
        expect(node.section).toBe(article.frontmatter.section)
        expect(node.href).toBe(paths.article(node.slug))
        expect(node.isPlaceholder).toBe(article.frontmatter.isPlaceholder)
        expect(isPositionInsideViewBox(node.position, tree.viewBox)).toBe(true)

        expect(getTreeNodeById(node.id)).toBe(node)
        expect(getTreeNodeBySlug(node.slug)).toBe(node)
      }

      expect(getTreeNodeById('id-inexistente')).toBeUndefined()
      expect(getTreeNodeBySlug('slug-inexistente')).toBeUndefined()
    })

    it('mantiene las coordenadas dentro del viewBox con separación cómoda entre nodos', () => {
      const nodes = getTreeNodes()
      const viewBox = getTreeViewBox()

      for (const node of nodes) {
        expect(node.position.x).toBeGreaterThanOrEqual(viewBox.minX + 100)
        expect(node.position.x).toBeLessThanOrEqual(viewBox.minX + viewBox.width - 100)
        expect(node.position.y).toBeGreaterThanOrEqual(viewBox.minY + 100)
        expect(node.position.y).toBeLessThanOrEqual(viewBox.minY + viewBox.height - 80)
      }

      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i]
          const b = nodes[j]
          if (!a || !b) continue
          const distance = Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y)
          expect(
            distance,
            `nodos ${a.id} y ${b.id} no deben superponerse (${distance.toFixed(1)} unidades)`,
          ).toBeGreaterThanOrEqual(120)
        }
      }
    })

    it('comparte exactamente los mismos datos y destinos entre el árbol desktop y los grupos mobile', () => {
      const flatNodes = getTreeNodes()
      const sections = getTreeSections()

      expect(sections.map((group) => group.section)).toEqual([...TREE_SECTIONS])

      // Cada grupo hereda los metadatos editoriales desde prototypeHomeContent.bands
      for (const band of prototypeHomeContent.bands) {
        const group = sections.find((item) => item.section === band.section)
        expect(group).toBeDefined()
        expect(group?.label).toBe(band.label)
        expect(group?.headline).toBe(band.headline)
        expect(group?.summary).toBe(band.summary)
      }

      const groupedNodes = sections.flatMap((group) => group.nodes)
      expect(groupedNodes).toHaveLength(flatNodes.length)

      // Misma identidad de objetos y destinos sin duplicar contenido
      groupedNodes.forEach((node, index) => {
        expect(node).toBe(flatNodes[index])
        expect(node.href).toBe(flatNodes[index]?.href)
      })
    })

    it('el dataset crudo no duplica editorialmente título ni resumen cuando coincide con MDX', () => {
      for (const rawNode of treeDataset.nodes) {
        expect(rawNode.title).toBeUndefined()
        expect(rawNode.summary).toBeUndefined()
      }
    })
  })

  describe('validación de relaciones válidas y utilidades', () => {
    it('acepta relaciones válidas, overrides de título/resumen y borradores fuera del árbol', () => {
      const draftArticle = makeArticleRef({
        sourcePath: 'src/content/articles/borrador-pendiente.mdx',
        slug: 'borrador-pendiente',
        title: 'Borrador todavía en escritura',
        section: 'tronco',
        published: false,
      })

      const datasetWithOverride: TreeDataset = {
        ...SAMPLE_DATASET,
        nodes: [
          {
            id: 'node-raiz-uno',
            slug: 'raiz-uno',
            section: 'raiz',
            position: { x: 0, y: 900 },
            title: 'Raíz sintetizada',
            summary:
              'Síntesis alternativa pensada específicamente para el preview corto del árbol.',
          },
          ...SAMPLE_DATASET.nodes.slice(1),
        ],
      }

      const { tree, issues } = validateTreeData(
        datasetWithOverride,
        [...SAMPLE_ARTICLES, draftArticle],
        { requireAllSections: true },
      )

      expect(issues).toEqual([])
      expect(tree).not.toBeNull()
      expect(tree?.nodes[0]?.title).toBe('Raíz sintetizada')
      expect(tree?.nodes[0]?.summary).toBe(
        'Síntesis alternativa pensada específicamente para el preview corto del árbol.',
      )
      expect(tree?.sections.map((section) => section.label)).toEqual(['Raíces', 'Tronco', 'Frutos'])
    })

    it('soporta viewBox con origen distinto de cero y valida límites exactos', () => {
      const customViewBox = { minX: -100, minY: -50, width: 500, height: 400 } as const
      expect(formatTreeViewBox(customViewBox)).toBe('-100 -50 500 400')
      expect(isPositionInsideViewBox({ x: -100, y: -50 }, customViewBox)).toBe(true)
      expect(isPositionInsideViewBox({ x: 400, y: 350 }, customViewBox)).toBe(true)
      expect(isPositionInsideViewBox({ x: -101, y: 0 }, customViewBox)).toBe(false)
      expect(isPositionInsideViewBox({ x: 401, y: 0 }, customViewBox)).toBe(false)
      expect(isPositionInsideViewBox({ x: 0, y: -51 }, customViewBox)).toBe(false)
      expect(isPositionInsideViewBox({ x: 0, y: 351 }, customViewBox)).toBe(false)
      expect(isPositionInsideViewBox({ x: Number.NaN, y: 0 }, customViewBox)).toBe(false)
      expect(
        isPositionInsideViewBox({ x: 0, y: 0 }, { minX: 0, minY: 0, width: 0, height: 100 }),
      ).toBe(false)
    })

    it('groupTreeNodesBySection ordena por order dentro de cada banda usando etiquetas por defecto', () => {
      const nodes: readonly TreeNode[] = [
        {
          id: 'raiz-b',
          title: 'Segunda raíz',
          summary: 'Resumen suficientemente largo para la segunda raíz de prueba.',
          slug: 'raiz-b',
          section: 'raiz',
          position: { x: 400, y: 700 },
          href: '/articulos/raiz-b',
          order: 1,
          isPlaceholder: false,
        },
        {
          id: 'raiz-a',
          title: 'Primera raíz',
          summary: 'Resumen suficientemente largo para la primera raíz de prueba.',
          slug: 'raiz-a',
          section: 'raiz',
          position: { x: 200, y: 700 },
          href: '/articulos/raiz-a',
          order: 0,
          isPlaceholder: true,
        },
      ]

      const grouped = groupTreeNodesBySection(nodes)
      expect(grouped.map((g) => g.label)).toEqual(['Raíces', 'Tronco', 'Frutos'])
      expect(grouped[0]?.nodes.map((n) => n.id)).toEqual(['raiz-a', 'raiz-b'])
      expect(grouped[0]?.isPlaceholder).toBe(true)
      expect(grouped[1]?.nodes).toEqual([])
    })
  })

  describe('rechazo de huérfanos, duplicados, coordenadas fuera de rango e inconsistencias', () => {
    it('falla ante nodos huérfanos (destino inexistente) y nodos que enlazan a borradores', () => {
      const draft = makeArticleRef({
        slug: 'borrador-oculto',
        section: 'tronco',
        published: false,
      })

      const broken: TreeDataset = {
        ...SAMPLE_DATASET,
        nodes: [
          {
            id: 'node-inexistente',
            slug: 'articulo-que-no-existe',
            section: 'raiz',
            position: { x: 200, y: 700 },
          },
          {
            id: 'node-borrador',
            slug: 'borrador-oculto',
            section: 'tronco',
            position: { x: 500, y: 500 },
          },
          ...SAMPLE_DATASET.nodes.slice(2),
        ],
      }

      const { tree, issues } = validateTreeData(broken, [...SAMPLE_ARTICLES, draft])
      expect(tree).toBeNull()
      expect(
        issues.some(
          (issue) => issue.field === 'nodes[0].slug' && issue.message.includes('inexistente'),
        ),
      ).toBe(true)
      expect(
        issues.some(
          (issue) => issue.field === 'nodes[1].slug' && issue.message.includes('no publicado'),
        ),
      ).toBe(true)
    })

    it('falla cuando un artículo publicado queda huérfano sin ningún nodo en el árbol', () => {
      const orphanArticle = makeArticleRef({
        sourcePath: 'src/content/articles/fruto-huerfano.mdx',
        slug: 'fruto-huerfano',
        title: 'Proyecto publicado sin nodo',
        section: 'fruto',
        published: true,
      })

      const { tree, issues } = validateTreeData(SAMPLE_DATASET, [...SAMPLE_ARTICLES, orphanArticle])
      expect(tree).toBeNull()
      expect(
        issues.some(
          (issue) =>
            issue.source === 'src/content/articles/fruto-huerfano.mdx' &&
            issue.field === 'slug' &&
            issue.message.includes('huérfano'),
        ),
      ).toBe(true)
    })

    it('falla ante IDs duplicados, slugs duplicados y coordenadas exactamente repetidas', () => {
      const duplicated: TreeDataset = {
        ...SAMPLE_DATASET,
        nodes: [
          { id: 'node-repetido', slug: 'raiz-uno', section: 'raiz', position: { x: 250, y: 740 } },
          {
            id: 'node-repetido',
            slug: 'raiz-uno',
            section: 'raiz',
            position: { x: 250, y: 740 },
          },
          ...SAMPLE_DATASET.nodes.slice(1),
        ],
      }

      const { tree, issues } = validateTreeData(duplicated, SAMPLE_ARTICLES)
      expect(tree).toBeNull()
      expect(
        issues.some(
          (issue) => issue.field === 'nodes[1].id' && issue.message.includes('id duplicado'),
        ),
      ).toBe(true)
      expect(
        issues.some(
          (issue) => issue.field === 'nodes[1].slug' && issue.message.includes('slug duplicado'),
        ),
      ).toBe(true)
      expect(
        issues.some(
          (issue) =>
            issue.field === 'nodes[1].position' && issue.message.includes('Posición (250, 740)'),
        ),
      ).toBe(true)
    })

    it('falla cuando las coordenadas exceden los límites del viewBox', () => {
      const outOfBounds: TreeDataset = {
        viewBox: { minX: 0, minY: 0, width: 1000, height: 900 },
        nodes: [
          { id: 'node-raiz-uno', slug: 'raiz-uno', section: 'raiz', position: { x: -1, y: 740 } },
          {
            id: 'node-tronco-uno',
            slug: 'tronco-uno',
            section: 'tronco',
            position: { x: 1001, y: -5 },
          },
          {
            id: 'node-fruto-uno',
            slug: 'fruto-uno',
            section: 'fruto',
            position: { x: 500, y: 901 },
          },
        ],
      }

      const { tree, issues } = validateTreeData(outOfBounds, SAMPLE_ARTICLES)
      expect(tree).toBeNull()
      expect(issues.some((issue) => issue.field === 'nodes[0].position.x')).toBe(true)
      expect(issues.some((issue) => issue.field === 'nodes[1].position.x')).toBe(true)
      expect(issues.some((issue) => issue.field === 'nodes[1].position.y')).toBe(true)
      expect(issues.some((issue) => issue.field === 'nodes[2].position.y')).toBe(true)
    })

    it('falla cuando la sección del nodo contradice la del artículo o el resumen repite el título', () => {
      const mismatchedAndRepeated: TreeDataset = {
        ...SAMPLE_DATASET,
        nodes: [
          {
            id: 'node-raiz-uno',
            slug: 'raiz-uno',
            section: 'fruto',
            position: { x: 250, y: 740 },
            title: 'Título suficientemente largo para superar los cuarenta caracteres exigidos',
            summary: 'Título suficientemente largo para superar los cuarenta caracteres exigidos',
          },
          ...SAMPLE_DATASET.nodes.slice(1),
        ],
      }

      const { tree, issues } = validateTreeData(mismatchedAndRepeated, SAMPLE_ARTICLES)
      expect(tree).toBeNull()
      expect(
        issues.some(
          (issue) => issue.field === 'nodes[0].section' && issue.message.includes('no coincide'),
        ),
      ).toBe(true)
      expect(
        issues.some(
          (issue) => issue.field === 'nodes[0].summary' && issue.message.includes('repetir'),
        ),
      ).toBe(true)
    })

    it('rechaza viewBox inválido, campos desconocidos, IDs no kebab-case y secciones faltantes', () => {
      const badSchema = {
        viewBox: { minX: 0, minY: 0, width: -100, height: 0 },
        extra: true,
        nodes: [
          {
            id: 'ID Invalido',
            slug: 'raiz-uno',
            section: 'hoja',
            position: { x: Number.NaN, y: Number.POSITIVE_INFINITY },
          },
        ],
      }

      const schemaResult = validateTreeData(badSchema, SAMPLE_ARTICLES)
      expect(schemaResult.tree).toBeNull()
      expect(schemaResult.issues.some((issue) => issue.field === 'viewBox.width')).toBe(true)
      expect(schemaResult.issues.some((issue) => issue.field === 'viewBox.height')).toBe(true)
      expect(schemaResult.issues.some((issue) => issue.field === 'nodes[0].id')).toBe(true)
      expect(schemaResult.issues.some((issue) => issue.field === 'nodes[0].section')).toBe(true)
      expect(schemaResult.issues.some((issue) => issue.field === 'nodes[0].position.x')).toBe(true)

      const onlyRaizArticles = [SAMPLE_ARTICLES[0]!]
      const onlyRaizDataset: TreeDataset = {
        viewBox: SAMPLE_DATASET.viewBox,
        nodes: [SAMPLE_DATASET.nodes[0]!],
      }
      const missingSections = validateTreeData(onlyRaizDataset, onlyRaizArticles, {
        requireAllSections: true,
      })
      expect(missingSections.tree).toBeNull()
      expect(
        missingSections.issues.some((issue) => issue.message.includes('sección "tronco"')),
      ).toBe(true)
      expect(
        missingSections.issues.some((issue) => issue.message.includes('sección "fruto"')),
      ).toBe(true)
    })

    it('resolveTreeData lanza ContentValidationError con issues estructurados', () => {
      const broken: TreeDataset = {
        ...SAMPLE_DATASET,
        nodes: [
          {
            id: 'node-roto',
            slug: 'no-existe',
            section: 'raiz',
            position: { x: 200, y: 700 },
          },
        ],
      }

      expect(() => resolveTreeData(broken, SAMPLE_ARTICLES)).toThrowError(ContentValidationError)
    })
  })
})
