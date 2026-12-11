import { Outlet, ScrollRestoration } from 'react-router'
import { useRouteFocus } from '../../lib/use-route-focus'
import { SiteHeader } from './SiteHeader'

/**
 * Shell compartido de todas las rutas (F004).
 *
 * - El encabezado no es `fixed` ni `sticky` (D012): sube con el contenido.
 * - `<main>` es el foco del documento: recibe el foco programático al navegar y
 *   por eso Tab y los lectores de pantalla arrancan en la vista nueva.
 * - `<ScrollRestoration />` guarda y restaura la posición: arriba en una ruta
 *   nueva, donde estaba al volver con el botón del navegador.
 */
export function RootLayout() {
  const contentRef = useRouteFocus<HTMLElement>()

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="contenido"
        data-route-focus
        tabIndex={-1}
        ref={contentRef}
        className="flex flex-1 flex-col"
      >
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}
