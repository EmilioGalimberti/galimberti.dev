import type { ReactNode } from 'react'

/**
 * Contenedor común de las páginas (F004).
 *
 * Mide el ancho de lectura y la retícula vertical con tokens; `align="center"`
 * se usa solo en la home, que hoy ocupa el primer viewport. F021 y F013 definen
 * la composición definitiva de home y artículos sobre este mismo shell.
 */
type PageProps = {
  children: ReactNode
  align?: 'top' | 'center'
  padding?: 'section' | 'compact'
  className?: string
}

export function Page({ children, align = 'top', padding = 'section', className }: PageProps) {
  const classes = [
    'mx-auto flex w-full max-w-(--page-max) flex-1 flex-col gap-(--block-gap) px-(--page-gutter)',
    padding === 'section' ? 'py-(--section-gap)' : 'py-10 sm:py-14 lg:py-16',
    align === 'center' && 'justify-center',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return <div className={classes}>{children}</div>
}
