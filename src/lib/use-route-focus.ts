import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/**
 * Foco predecible al cambiar de ruta (F004).
 *
 * En una SPA el navegador no mueve el foco cuando la URL cambia sin recarga, así
 * que el lector de pantalla y el siguiente Tab se quedaban donde estaba la vista
 * anterior. Al navegar, el foco pasa al contenedor del contenido nuevo.
 *
 * Detalles que importan:
 * - `preventScroll: true`: la posición de scroll la gobierna React Router
 *   (`<ScrollRestoration />`), no el foco.
 * - Solo en cambio de `pathname`: un `?` o `#` adicional no reubica el foco.
 * - En el primer render no se roba el foco: la carga directa debe respetar el
 *   orden natural del documento.
 */
export function useRouteFocus<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T>(null)
  const { pathname } = useLocation()
  const previousPathname = useRef(pathname)

  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    ref.current?.focus({ preventScroll: true })
  }, [pathname])

  return ref
}
