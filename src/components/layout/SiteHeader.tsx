import { Link } from 'react-router'
import { paths } from '../../app/paths'

/**
 * Encabezado del shell (F004): la marca, nada más.
 *
 * D012 prohíbe el header persistente y F022 es la feature que define la
 * navegación con anchors. Mientras esas secciones no existan, no hay enlaces que
 * ofrecer: la marca vuelve a home, que sí es una ruta real (criterio "no anchors
 * muertos"). Sin `fixed` ni `sticky`: sale de pantalla con el scroll.
 *
 * Desde F007 su alto es el token `--shell-header` en lugar de un padding: el hero
 * descuenta esa banda de `100dvh` para cubrir el resto del primer viewport, y las
 * dos medidas no pueden desincronizarse.
 */
export function SiteHeader() {
  return (
    <header className="mx-auto flex h-(--shell-header) w-full max-w-(--page-max) items-center px-(--page-gutter)">
      <Link
        to={paths.home}
        className="font-mono text-xs tracking-label text-ink-faint no-underline hover:text-brand"
      >
        galimberti.dev
      </Link>
    </header>
  )
}
