import { expect, test } from '@playwright/test'
import { heroVariants } from '../../src/data/hero'

/**
 * Los assets del hero en el build real (F005).
 *
 * No alcanza con que existan en `public/`: tienen que llegar al servidor estático
 * con el tipo MIME correcto, el peso declarado y las dimensiones que el navegador
 * decodifica — que son las que F007 va a escribir en el `<img>` para evitar CLS.
 */

const declaredType: Record<string, string> = {
  avif: 'image/avif',
  webp: 'image/webp',
  jpg: 'image/jpeg',
}

test('el build de producción incluye las 21 variantes', async ({ request }) => {
  expect(heroVariants).toHaveLength(21)

  for (const entry of heroVariants) {
    const response = await request.get(entry.src)
    expect(response.status(), `${entry.src} no está en dist/`).toBe(200)
    expect(response.headers()['content-type'], `${entry.src} MIME`).toContain(
      declaredType[entry.format] ?? entry.format,
    )

    const body = await response.body()
    expect(body.length, `${entry.src} peso`).toBe(entry.bytes)
  }
})

test('el navegador decodifica cada variante con las dimensiones del manifiesto', async ({
  page,
}) => {
  await page.goto('/')

  type Decoded = { name: string; width: number; height: number }

  const decoded = await page.evaluate<Decoded[], Array<{ name: string; src: string }>>(
    (entries) =>
      Promise.all(
        entries.map(
          (entry) =>
            new Promise<Decoded>((resolve) => {
              const image = new Image()
              image.onload = () =>
                resolve({
                  name: entry.name,
                  width: image.naturalWidth,
                  height: image.naturalHeight,
                })
              image.onerror = () => resolve({ name: entry.name, width: -1, height: -1 })
              image.src = entry.src
            }),
        ),
      ),
    heroVariants.map((entry) => ({ name: entry.name, src: entry.src })),
  )

  expect(decoded).toHaveLength(heroVariants.length)
  for (const result of decoded) {
    const declared = heroVariants.find((entry) => entry.name === result.name)
    expect(result.width, `${result.name} no decodifica`).toBeGreaterThan(0)
    expect([result.width, result.height], `${result.name} dimensiones`).toEqual([
      declared?.width,
      declared?.height,
    ])
  }
})

test('la home pide una sola variante del hero, no las veintiuna', async ({ page }) => {
  const imageRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/images/hero/')) imageRequests.push(request.url())
  })

  await page.goto('/')
  await page.waitForLoadState('networkidle')

  // F005 dejó el ladder commiteado; F007 lo conecta. El archivo de los ~957 kB que
  // llega al visitante es uno: si esto crece, el `<picture>` o el `preload` de
  // index.html están ofreciendo más de lo que corresponden al viewport.
  const files = [...new Set(imageRequests.map((url) => url.split('/').pop() ?? url))]
  expect(files).toHaveLength(1)

  const served = files[0] ?? ''
  expect(
    heroVariants.some((entry) => entry.src.endsWith(served)),
    `variante fuera del manifiesto: ${served}`,
  ).toBe(true)
})
