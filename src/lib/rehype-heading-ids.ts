import { slugifyHeading } from './content-schema.ts'

export type ArticleHeading = {
  readonly id: string
  readonly text: string
  readonly depth: 2 | 3
}

type HastNode = {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
  data?: Record<string, unknown>
}

function textContent(node: HastNode): string {
  if (node.type === 'text' && typeof node.value === 'string') {
    return node.value
  }
  if (!Array.isArray(node.children)) return ''
  return node.children.map(textContent).join('')
}

function createHeadingsExportNode(headings: readonly ArticleHeading[]): HastNode {
  return {
    type: 'mdxjsEsm',
    value: `export const headings = ${JSON.stringify(headings)}`,
    data: {
      estree: {
        type: 'Program',
        sourceType: 'module',
        body: [
          {
            type: 'ExportNamedDeclaration',
            declaration: {
              type: 'VariableDeclaration',
              kind: 'const',
              declarations: [
                {
                  type: 'VariableDeclarator',
                  id: { type: 'Identifier', name: 'headings' },
                  init: {
                    type: 'ArrayExpression',
                    elements: headings.map((heading) => ({
                      type: 'ObjectExpression',
                      properties: [
                        {
                          type: 'Property',
                          method: false,
                          shorthand: false,
                          computed: false,
                          kind: 'init',
                          key: { type: 'Identifier', name: 'id' },
                          value: { type: 'Literal', value: heading.id },
                        },
                        {
                          type: 'Property',
                          method: false,
                          shorthand: false,
                          computed: false,
                          kind: 'init',
                          key: { type: 'Identifier', name: 'text' },
                          value: { type: 'Literal', value: heading.text },
                        },
                        {
                          type: 'Property',
                          method: false,
                          shorthand: false,
                          computed: false,
                          kind: 'init',
                          key: { type: 'Identifier', name: 'depth' },
                          value: { type: 'Literal', value: heading.depth },
                        },
                      ],
                    })),
                  },
                },
              ],
            },
            specifiers: [],
            source: null,
          },
        ],
      },
    },
  }
}

/**
 * Plugin rehype minimalista que asigna `id` en kebab-case ASCII a cada `<h2>` y
 * `<h3>` generado por MDX usando el mismo `slugifyHeading()` que valida
 * `frontmatter.visuals[].sectionId`, y exporta `headings` como constante
 * estática del módulo MDX para el índice de secciones y los visuales (F013/F014).
 *
 * Mantiene correspondencia exacta 1:1 entre encabezados con tildes (ej.
 * `## Reflexión`) y `sectionId: 'reflexion'` sin dependencias externas.
 */
export function rehypeAsciiHeadingIds() {
  return (tree: HastNode): void => {
    const seen = new Map<string, number>()
    const headings: ArticleHeading[] = []

    const visit = (node: HastNode): void => {
      if (node.type === 'element' && (node.tagName === 'h2' || node.tagName === 'h3')) {
        const properties = (node.properties ??= {})
        const rawText = textContent(node).trim()
        let id = typeof properties.id === 'string' ? properties.id.trim() : ''

        if (id.length === 0) {
          const base = slugifyHeading(rawText)
          if (base.length > 0) {
            const count = seen.get(base) ?? 0
            seen.set(base, count + 1)
            id = count === 0 ? base : `${base}-${count + 1}`
            properties.id = id
          }
        }

        if (id.length > 0 && rawText.length > 0) {
          headings.push({
            id,
            text: rawText,
            depth: node.tagName === 'h2' ? 2 : 3,
          })
        }
      }

      if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child)
      }
    }

    visit(tree)

    if (Array.isArray(tree.children)) {
      tree.children.unshift(createHeadingsExportNode(headings))
    }
  }
}
