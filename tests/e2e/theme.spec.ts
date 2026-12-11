import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Verificación del tema oscuro y las fuentes (F003) sobre el build real.
 * Los colores esperados se leen de tokens.css para que el test no se pueda
 * desincronizar de los tokens.
 */

const specDir = path.dirname(fileURLToPath(import.meta.url))
const tokensSource = readFileSync(path.resolve(specDir, '../../src/styles/tokens.css'), 'utf8')

function tokenHex(name: string): string {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-f]{3,8})`, 'i').exec(tokensSource)
  const hex = match?.[1]
  if (!hex) throw new Error(`No se encontró --${name} en tokens.css`)
  const digits = hex.replace('#', '')
  const full =
    digits.length === 3
      ? digits
          .split('')
          .map((part) => part + part)
          .join('')
      : digits
  const channels = [0, 2, 4].map((index) => Number.parseInt(full.slice(index, index + 2), 16))
  return `rgb(${channels.join(', ')})`
}

const canvas = tokenHex('color-canvas')
const ink = tokenHex('color-ink')
const brand = tokenHex('color-brand')

test('el documento pinta el carbón y la tinta de los tokens', async ({ page }) => {
  await page.goto('/')

  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body)
    const html = getComputedStyle(document.documentElement)
    return {
      htmlBackground: html.backgroundColor,
      bodyBackground: body.backgroundColor,
      bodyColor: body.color,
      colorScheme: html.colorScheme,
    }
  })

  expect(styles.bodyBackground).toBe(canvas)
  expect(styles.htmlBackground).toBe(canvas)
  expect(styles.bodyColor).toBe(ink)
  expect(styles.colorScheme).toBe('dark')
})

test('Geist carga como fuente principal y JetBrains Mono solo en la etiqueta técnica', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)

  const fonts = await page.evaluate(() => {
    const loaded = new Set(
      Array.from(document.fonts).map((face) => `${face.family}:${face.status}`),
    )
    return {
      geistLoaded: loaded.has('Geist Variable:loaded'),
      monoLoaded: loaded.has('JetBrains Mono Variable:loaded'),
      headingFamily: getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily,
      noteFamily: getComputedStyle(document.querySelector('p.font-mono') ?? document.body)
        .fontFamily,
      baseFamily: getComputedStyle(document.body).fontFamily,
    }
  })

  expect(fonts.geistLoaded).toBe(true)
  expect(fonts.monoLoaded).toBe(true)
  expect(fonts.headingFamily).toContain('Geist Variable')
  expect(fonts.baseFamily).toContain('Geist Variable')
  expect(fonts.noteFamily).toContain('JetBrains Mono Variable')
})

test('el foco por teclado es visible con el azul de acento', async ({ page }) => {
  await page.goto('/')

  // Sonda efímera en lugar de un enlace del shell: mide el `:focus-visible` de
  // base.css sobre los tokens sin acoplarse a la navegación, que cambia con F022.
  await page.evaluate(() => {
    const probe = document.createElement('a')
    probe.href = '#'
    probe.id = 'focus-probe'
    probe.textContent = 'probe'
    document.body.prepend(probe)
  })
  await page.keyboard.press('Tab')

  const focus = await page.evaluate(() => {
    const element = document.activeElement
    if (!element) return null
    const styles = getComputedStyle(element)
    return {
      id: element.id,
      visible: element.matches(':focus-visible'),
      style: styles.outlineStyle,
      width: styles.outlineWidth,
      color: styles.outlineColor,
    }
  })

  expect(focus?.id).toBe('focus-probe')
  expect(focus?.visible).toBe(true)
  expect(focus?.style).toBe('solid')
  expect(focus?.width).toBe('2px')
  expect(focus?.color).toBe(brand)
})

test('la jerarquía tipográfica se ve sin desbordes', async ({ page }) => {
  await page.goto('/')

  const type = await page.evaluate(() => {
    const h1 = document.querySelector('h1')
    const body = document.body
    if (!h1) return null
    return {
      headingSize: Number.parseFloat(getComputedStyle(h1).fontSize),
      bodySize: Number.parseFloat(getComputedStyle(body).fontSize),
      headingWeight: Number.parseInt(getComputedStyle(h1).fontWeight, 10),
    }
  })

  expect(type).not.toBeNull()
  expect(type?.headingSize).toBeGreaterThan((type?.bodySize ?? 0) * 1.8)
  expect(type?.headingWeight).toBeGreaterThanOrEqual(600)
})
