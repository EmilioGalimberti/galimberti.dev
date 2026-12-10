import { Link } from 'react-router'
import { paths } from '../../app/paths'

/**
 * Encabezado del shell (F004): la marca, nada más.
 *
 * D012 prohíbe el header persistente y F022 es la feature que define la
 * navegación con anchors. Mientras esas secciones no existan, no hay enlaces que
 * ofrecer: la marca vuelve a home, que sí es una ruta real (criterio "no anchors
 * muertos"). Sin `fixed` ni `sticky`: sale de pantalla con el scroll.
 */
export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-(--page-max) items-center px-(--page-gutter) pt-8">
      <Link
        to={paths.home}
        className="font-mono text-xs tracking-label text-ink-faint no-underline transition-colors duration-(--duration-fast) ease-out hover:text-brand"
      >
        galimberti.dev
      </Link>
    </header>
  )
}
