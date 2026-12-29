import { Hero } from '../components/Hero'
import { Page } from '../components/layout/Page'
import { NarrativeTree } from '../components/tree/NarrativeTree'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home: el hero de F007/F044 ocupa el primer viewport completo, seguido del
 * árbol SVG estático por capas (F016) y el aviso de construcción mientras se
 * completan los nodos navegables (F017), la lista mobile (F018) y las secciones
 * editoriales definitivas (F021).
 */
export function Home() {
  useDocumentTitle()

  return (
    <>
      <Hero />

      <Page className="gap-12 sm:gap-16">
        <NarrativeTree />

        <p className="max-w-(--measure-prose) border-l border-line-strong pl-4 font-mono text-xs tracking-label text-ink-faint">
          Sitio en construcción: el hero y la estructura estática del árbol ya están, pero todavía
          faltan los nodos navegables, la lista mobile y las secciones definitivas de presentación.
        </p>
      </Page>
    </>
  )
}
