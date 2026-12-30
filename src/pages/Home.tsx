import { Hero } from '../components/Hero'
import { Page } from '../components/layout/Page'
import { NarrativeTree } from '../components/tree/NarrativeTree'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home: el hero de F007/F044 ocupa el primer viewport completo, seguido del
 * árbol SVG por capas con nodos navegables y previews (F016/F017) y el aviso
 * de construcción mientras se completan la lista mobile (F018), la animación
 * GSAP (F019) y las secciones editoriales definitivas (F021).
 */
export function Home() {
  useDocumentTitle()

  return (
    <>
      <Hero />

      <Page className="gap-12 sm:gap-16">
        <NarrativeTree />

        <p className="max-w-(--measure-prose) border-l border-line-strong pl-4 font-mono text-xs tracking-label text-ink-faint">
          Sitio en construcción: el hero y los nodos navegables del árbol ya están, pero todavía
          faltan la lista mobile, la animación de entrada y las secciones definitivas de
          presentación.
        </p>
      </Page>
    </>
  )
}
