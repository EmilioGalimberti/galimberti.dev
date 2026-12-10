// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { contrastRatio, hueDegrees, meetsMinimum, relativeLuminance } from '../../src/lib/contrast'

describe('matemática de contraste WCAG', () => {
  it('conoce los valores de referencia', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5)
    // Caso clásico documentado: #767676 sobre blanco marca el umbral AA de 4.5.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 1)
  })

  it('es simétrica y normaliza hex de tres dígitos', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(contrastRatio('#000000', '#ffffff'), 6)
  })

  it('usa luminancias válidas', () => {
    expect(relativeLuminance('#000000')).toBe(0)
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
  })

  it('aplica los mínimos por tipo de uso', () => {
    expect(meetsMinimum('#8494A8', '#080B10', 'body')).toBe(true)
    expect(meetsMinimum('#22303F', '#080B10', 'ui')).toBe(false)
  })

  it('rechaza colores mal formados', () => {
    expect(() => contrastRatio('nope', '#000000')).toThrow(TypeError)
    expect(() => contrastRatio('#12', '#000000')).toThrow(TypeError)
  })

  it('el hue coloca el acento en el rango azul', () => {
    expect(hueDegrees('#3E9BFF')).toBeGreaterThan(200)
    expect(hueDegrees('#3E9BFF')).toBeLessThan(230)
  })
})
