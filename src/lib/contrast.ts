/**
 * Contraste WCAG 2.2 sobre colores hex (F003).
 *
 * Se usa para verificar los tokens de `src/styles/tokens.css` en los tests:
 * docs/VISUAL_DESIGN.md pide un azul elegido y validado por contraste, y
 * docs/ACCESSIBILITY.md exige contraste verificado en texto, acento, bordes
 * funcionales y estados.
 */

export type ContrastUse = 'body' | 'large' | 'ui'

/** Mínimos de WCAG 2.2 AA según el tipo de contenido. */
export const wcagMinimum: Record<ContrastUse, number> = {
  body: 4.5,
  large: 3,
  ui: 3,
}

const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export function normalizeHex(hex: string): string {
  const value = hex.trim()
  if (!HEX_PATTERN.test(value)) {
    throw new TypeError(`Color hex inválido: "${hex}"`)
  }
  const digits = value.slice(1)
  const full =
    digits.length === 3
      ? digits
          .split('')
          .map((part) => part + part)
          .join('')
      : digits
  return full.toLowerCase()
}

export function hexToRgb(hex: string): [number, number, number] {
  const digits = normalizeHex(hex)
  return [
    Number.parseInt(digits.slice(0, 2), 16),
    Number.parseInt(digits.slice(2, 4), 16),
    Number.parseInt(digits.slice(4, 6), 16),
  ]
}

function channelLuminance(channel: number): number {
  const srgb = channel / 255
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
}

/** Luminancia relativa según la definición de WCAG. */
export function relativeLuminance(hex: string): number {
  const [red, green, blue] = hexToRgb(hex)
  return (
    0.2126 * channelLuminance(red) +
    0.7152 * channelLuminance(green) +
    0.0722 * channelLuminance(blue)
  )
}

/** Razón de contraste (1 a 21) entre dos colores. */
export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first)
  const b = relativeLuminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export function meetsMinimum(first: string, second: string, use: ContrastUse): boolean {
  return contrastRatio(first, second) >= wcagMinimum[use]
}

/** Teórico del canal dominante: sirve para afirmar que el acento sigue siendo azul. */
export function hueDegrees(hex: string): number {
  const [redChannel, greenChannel, blueChannel] = hexToRgb(hex)
  const r = redChannel / 255
  const g = greenChannel / 255
  const b = blueChannel / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta === 0) return 0
  let hue: number
  if (max === r) {
    hue = ((g - b) / delta) % 6
  } else if (max === g) {
    hue = (b - r) / delta + 2
  } else {
    hue = (r - g) / delta + 4
  }
  return Math.round(((hue * 60 + 360) % 360) * 10) / 10
}
