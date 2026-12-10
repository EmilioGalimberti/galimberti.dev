import { useEffect } from 'react'

/**
 * Título del documento por ruta (F004).
 *
 * Solo lo mínimo para que la navegación sea predecible: cambiar de vista cambia
 * el título. Los metadatos, Open Graph y canonical corresponden a F025.
 */
const site = 'galimberti.dev'
const homeTitle = `Emilio Andrés Galimberti · ${site}`

export function siteTitle(section?: string): string {
  return section ? `${section} · ${site}` : homeTitle
}

export function useDocumentTitle(section?: string): void {
  const title = siteTitle(section)

  useEffect(() => {
    document.title = title
  }, [title])
}
