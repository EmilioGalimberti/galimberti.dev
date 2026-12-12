import { Hero } from '../components/Hero'
import { Page } from '../components/layout/Page'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home: el hero de F007 ocupa el primer viewport completo y debajo queda el
 * aviso de construcción.
 *
 * El aviso sigue existiendo porque el sitio todavía no está: faltan el árbol, las
 * secciones de presentación (F021) y los artículos. Va debajo del hero, no
 * encima: `docs/HERO.md` pide que el primer viewport sea la fotografía, y la
 * regla 5 de `AGENTS.md` no permite mostrar la home como si estuviera completa.
 * Los datos visibles siguen siendo los confirmados en `docs/PROJECT_OVERVIEW.md`;
 * no se inventa biografía ni enlaces.
 */
export function Home() {
  useDocumentTitle()

  return (
    <>
      <Hero />

      <Page>
        <p className="max-w-(--measure-prose) border-l border-line-strong pl-4 font-mono text-xs tracking-label text-ink-faint">
          Sitio en construcción: el hero ya está, pero todavía no están el árbol, las secciones de
          presentación ni los artículos.
        </p>
      </Page>
    </>
  )
}
