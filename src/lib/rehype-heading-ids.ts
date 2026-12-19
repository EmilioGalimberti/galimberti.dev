import { slugifyHeading } from './content-schema.ts'

type HastNode = {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

function textContent(node: HastNode): string {
  if (node.type === 'text' && typeof node.value === 'string') {
    return node.value
  }
  if (!Array.isArray(node.children)) return ''
  return node.children.map(textContent).join('')
}

/**
 * Plugin rehype minimalista que asigna `id` en kebab-case ASCII a cada `<h2>` y
 * `<h3>` generado por MDX usando el mismo `slugifyHeading()` que valida
 * `frontmatter.visuals[].sectionId`.
 *
 * Mantiene correspondencia exacta 1:1 entre encabezados con tildes (ej.
 * `## Reflexión`) y `sectionId: 'reflexion'` sin dependencias externas.
 */
export function rehypeAsciiHeadingIds() {
  return (tree: HastNode): void => {
    const seen = new Map<string, number>()

    const visit = (node: HastNode): void => {
      if (node.type === 'element' && (node.tagName === 'h2' || node.tagName === 'h3')) {
        const properties = (node.properties ??= {})
        if (typeof properties.id !== 'string' || properties.id.trim().length === 0) {
          const base = slugifyHeading(textContent(node))
          if (base.length > 0) {
            const count = seen.get(base) ?? 0
            seen.set(base, count + 1)
            properties.id = count === 0 ? base : `${base}-${count + 1}`
          }
        }
      }

      if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child)
      }
    }

    visit(tree)
  }
}
