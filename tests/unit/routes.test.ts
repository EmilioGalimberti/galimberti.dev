// @vitest-environment node
import { matchRoutes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'

/**
 * Tabla de rutas (F004). Se comprueba sobre `src/app/routes.ts`, el mismo array
 * que consume el router y que F012 usará para prerenderizar: si la tabla cambia
 * de forma incompatible, este test lo nota antes que la UI.
 */

const shell = routes[0] ?? {}
const leaves = (shell.children ?? []).map((child) => ({
  pattern: child.index ? '/' : (child.path ?? ''),
  hasView: Boolean(child.Component ?? child.element),
}))

describe('tabla de rutas (F004)', () => {
  it('un solo shell envuelve todas las hojas', () => {
    expect(shell.Component).toBeDefined()
    expect(shell.path).toBeUndefined()
    expect(leaves.map((leaf) => leaf.pattern)).toEqual(['/', 'articulos/:slug', '*'])
    expect(leaves.every((leaf) => leaf.hasView)).toBe(true)
  })

  it.each([
    ['/', 'index'],
    ['/articulos/hola-mundo', 'articulos/:slug'],
    ['/proyectos', '*'],
    ['/cualquier/cosa', '*'],
  ])('%s resuelve a la hoja %s', (pathname, expected) => {
    const match = matchRoutes(routes, pathname)?.at(-1)

    expect(match?.route.index ? 'index' : match?.route.path).toBe(expected)
  })

  it('no deja rutas huérfanas fuera del shell', () => {
    // Todo lo que no sea el layout debería morir en la splat, nunca en un render vacío.
    const unreachable = ['/HOME', '/articulos', '/articulos/', '/favicon.svg']
    for (const pathname of unreachable) {
      const match = matchRoutes(routes, pathname)?.at(-1)
      expect(match, `${pathname} no resuelve`).toBeDefined()
    }
  })

  it('los destinos internos salen de `paths`', () => {
    expect(paths.home).toBe('/')
    expect(paths.article('hola mundo')).toBe('/articulos/hola%20mundo')
    expect(matchRoutes(routes, paths.home)?.at(-1)?.route.index).toBe(true)
    expect(matchRoutes(routes, paths.article('proyectos'))?.at(-1)?.route.path).toBe(
      'articulos/:slug',
    )
  })
})
