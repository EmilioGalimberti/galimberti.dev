import { Link, useLocation } from 'react-router'
import { paths } from '../app/paths'
import { Page } from '../components/layout/Page'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Fallback 404 básico del shell (F004).
 *
 * Cubre cualquier ruta no declarada con la splat de `routes.ts`: dice que la ruta
 * no existe y devuelve a home. La página 404 diseñada (con navegación y visual
 * propio) es F023, y el estado HTTP real de una ruta inexistente depende del
 * prerender y del hosting: ver docs/ARCHITECTURE.md y F012.
 */
export function NotFound() {
  const location = useLocation()
  useDocumentTitle('Página no encontrada')

  return (
    <Page align="center">
      <p className="font-mono text-xs tracking-label text-ink-faint">404</p>
      <h1 className="max-w-[24ch] text-3xl font-semibold text-balance">Página no encontrada</h1>

      <p className="max-w-(--measure-prose) text-lg text-ink-muted">
        No hay nada en{' '}
        <span className="break-words font-mono text-base text-ink">{location.pathname}</span>. Esta
        página es provisoria: la versión 404 con diseño propio llega más adelante.
      </p>

      <Link to={paths.home} className="mt-4 text-base">
        Volver a la home
      </Link>
    </Page>
  )
}
