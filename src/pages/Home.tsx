import { Page } from '../components/layout/Page'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home mínima del scaffold (F001) sobre los tokens de F003 y el shell de F004.
 *
 * Solo datos confirmados en docs/PROJECT_OVERVIEW.md: nombre y formación. El
 * texto visible sigue aclarando que el sitio está en construcción; el hero llega
 * con F007, las secciones de presentación con F021 y la navegación del header con
 * F022. No se inventa biografía, métricas ni enlaces.
 */
export function Home() {
  useDocumentTitle()

  return (
    <Page align="center">
      <div className="flex flex-col gap-3">
        <h1 className="max-w-[24ch] text-display font-semibold text-balance">
          Emilio Andrés Galimberti
        </h1>
        <p className="text-lg text-ink-muted">Estudiante de Ingeniería en Sistemas</p>
      </div>

      <p className="mt-(--section-gap) max-w-(--measure-prose) border-l border-line-strong pl-4 font-mono text-xs tracking-label text-ink-faint">
        Sitio en construcción: todavía no están el hero, el árbol ni los artículos. Esta página solo
        confirma que la aplicación y su navegación funcionan.
      </p>
    </Page>
  )
}
