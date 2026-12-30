import { Hero } from '../components/Hero'
import { Page } from '../components/layout/Page'
import { NarrativeTree } from '../components/tree/NarrativeTree'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home: el hero de F007/F044 ocupa el primer viewport completo, seguido del
 * árbol SVG por capas con nodos navegables en desktop/tablet (F016/F017), su
 * animación GSAP automática de una sola vez con resiliencia y soporte completo
 * de reduced motion (F019/F020) y su representación mobile simplificada con
 * lista agrupada equivalente (F018), mientras se completan las secciones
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
          Sitio en construcción: el hero, el árbol interactivo con soporte de movimiento reducido y
          su vista mobile ya están, pero todavía faltan las secciones definitivas de presentación.
        </p>
      </Page>
    </>
  )
}
