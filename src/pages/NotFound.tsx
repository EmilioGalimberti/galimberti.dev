import { Link, useLocation } from 'react-router'
import { paths } from '../app/paths'
import { Page } from '../components/layout/Page'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Fallback 404 del shell (F004, prerenderizado en `dist/404.html` por F012).
 *
 * Cubre cualquier ruta no declarada y los slugs inexistentes de `/articulos/:slug`.
 * La página 404 diseñada con navegación ampliada pertenece a F023.
 */
export function NotFound() {
  const location = useLocation()
  useDocumentTitle('Página no encontrada')

  const showPath = location.pathname !== '/404' && location.pathname !== '/404.html'

  return (
    <Page align="center">
      <p className="font-mono text-xs tracking-label text-ink-faint">404</p>
      <h1 className="max-w-[24ch] text-3xl font-semibold text-balance">Página no encontrada</h1>

      <p className="max-w-(--measure-prose) text-lg text-ink-muted">
        {showPath ? (
          <>
            No hay nada en{' '}
            <span className="break-words font-mono text-base text-ink">{location.pathname}</span>.
          </>
        ) : (
          'No encontramos la página que buscabas.'
        )}{' '}
        Podés volver al inicio para seguir recorriendo el sitio.
      </p>

      <Link to={paths.home} className="mt-4 text-base">
        Volver a la home
      </Link>
    </Page>
  )
}
