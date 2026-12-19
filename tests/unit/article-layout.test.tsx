import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { ArticleLayout } from '../../src/components/article/ArticleLayout'
import { defaultValueVisual } from '../../src/data/value-visuals'
import {
  buildArticleVisualMap,
  formatArticleDate,
  getInitialArticleVisual,
  resolveArticleVisualAsset,
  resolveVisualSectionTitle,
  selectInlineMobileVisuals,
} from '../../src/lib/article-layout'
import { getArticleBySlug, getPublishedArticles, type LoadedArticle } from '../../src/lib/articles'
import { contrastRatio } from '../../src/lib/contrast'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const tokensPath = path.join(rootDir, 'src/styles/tokens.css')

function readColorTokens(): Record<string, string> {
  const css = readFileSync(tokensPath, 'utf8')
  const tokens: Record<string, string> = {}
  for (const match of css.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    const [, name, value] = match
    if (name && value) tokens[name] = value
  }
  return tokens
}

function renderArticleInRouter(article: LoadedArticle) {
  const router = createMemoryRouter(
    [
      {
        path: '/articulos/:slug',
        element: <ArticleLayout article={article} />,
      },
      {
        path: '/',
        element: <p>Home</p>,
      },
    ],
    { initialEntries: [paths.article(article.slug)] },
  )
  return render(<RouterProvider router={router} />)
}

describe('metadatos de headings y helpers de layout de artículos (F013)', () => {
  it('cada artículo publicado exporta headings ordenados y sincronizados con visuals[].sectionId', () => {
    const articles = getPublishedArticles()
    expect(articles.length).toBeGreaterThanOrEqual(10)

    for (const article of articles) {
      expect(article.headings.length).toBeGreaterThanOrEqual(3)
      const headingIds = new Set(article.headings.map((heading) => heading.id))
      for (const visual of article.frontmatter.visuals) {
        expect(headingIds.has(visual.sectionId)).toBe(true)
      }
    }

    const raizArticle = getArticleBySlug('raiz-curiosidad-por-los-sistemas')
    expect(raizArticle?.headings).toContainEqual({
      id: 'reflexion',
      text: 'Reflexión',
      depth: 2,
    })
  })

  it('mantiene el original intacto y las variantes públicas del visual de valores', () => {
    expect(existsSync(path.join(rootDir, 'assets/values/be_kind.jpg'))).toBe(true)
    expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.src))).toBe(true)
    if (defaultValueVisual.webp) {
      expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.webp))).toBe(true)
    }
    if (defaultValueVisual.avif) {
      expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.avif))).toBe(true)
    }
  })

  it('formatea fechas ISO de manera determinista en UTC, resuelve assets y deduplica visuales inline', () => {
    expect(formatArticleDate('2026-12-18')).toMatch(/18.+diciembre.+2026/i)
    expect(formatArticleDate('2026-01-01')).toMatch(/1.+enero.+2026/i)

    const headings = [
      { id: 'contexto', text: 'Contexto', depth: 2 as const },
      { id: 'reflexion', text: 'Reflexión', depth: 2 as const },
    ]
    const visuals = [
      { sectionId: 'contexto', caption: 'Una frase editorial clara para el contexto.' },
      { sectionId: 'reflexion', caption: 'Una frase editorial clara para la reflexión.' },
    ]

    expect(resolveVisualSectionTitle(visuals[1]!, headings)).toBe('Reflexión')
    expect(
      resolveVisualSectionTitle(
        { sectionId: 'decisiones-clave', caption: 'Otra frase clara de prueba editorial.' },
        headings,
      ),
    ).toBe('Decisiones clave')

    const map = buildArticleVisualMap(visuals)
    expect(map.get('reflexion')?.caption).toContain('reflexión')
    expect(getInitialArticleVisual(visuals)?.sectionId).toBe('contexto')
    expect(getInitialArticleVisual(visuals, 'reflexion')?.sectionId).toBe('reflexion')
    expect(getInitialArticleVisual(visuals, 'inexistente')?.sectionId).toBe('contexto')

    // Fallback al visual de valores por defecto y deduplicación en mobile
    expect(resolveArticleVisualAsset(visuals[0]!)).toEqual(defaultValueVisual)
    const deduped = selectInlineMobileVisuals(visuals)
    expect(deduped.size).toBe(1)
    expect(deduped.has('contexto')).toBe(true)

    // Cuando cada sección tiene su propia imagen, todas se mantienen en mobile
    const distinctInline = selectInlineMobileVisuals([
      {
        sectionId: 'contexto',
        image: '/images/values/be-kind.jpg',
        alt: 'Valor 1',
        caption: 'Primera reflexión editorial con imagen propia.',
      },
      {
        sectionId: 'reflexion',
        image: '/images/hero/hero-desktop-1280.webp',
        alt: 'Valor 2',
        caption: 'Segunda reflexión editorial con otra imagen.',
      },
    ])
    expect(distinctInline.size).toBe(2)
  })

  it('los pares de color usados en lectura y enlaces cumplen WCAG AA (>= 4.5)', () => {
    const colors = readColorTokens()
    const pairs: Array<[string, string, number]> = [
      ['--color-ink', '--color-canvas', 4.5],
      ['--color-ink-muted', '--color-canvas', 4.5],
      ['--color-ink-faint', '--color-canvas', 4.5],
      ['--color-brand', '--color-canvas', 4.5],
    ]

    for (const [fg, bg, minRatio] of pairs) {
      const ratio = contrastRatio(colors[fg]!, colors[bg]!)
      expect(ratio, `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(minRatio)
    }
  })
})

describe('ArticleLayout minimalista 50/50 (F013)', () => {
  it('renderiza solo título y texto a la izquierda, imagen de valores a la derecha y visual inline en mobile', () => {
    const article = getArticleBySlug('fruto-agenda-taller-demo')
    expect(article).toBeDefined()
    const { container } = renderArticleInRouter(article!)

    // Encabezado minimalista: únicamente el título h1, sin metadatos ni etiquetas
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article!.frontmatter.title)
    expect(screen.queryByText(article!.frontmatter.summary)).not.toBeInTheDocument()
    expect(screen.queryByText('Frutos')).not.toBeInTheDocument()
    expect(screen.queryByText(/18 de diciembre de 2026/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Etiquetas del artículo' })).not.toBeInTheDocument()
    expect(screen.queryByText(/En este artículo/i)).not.toBeInTheDocument()
    expect(screen.queryByText('01/03')).not.toBeInTheDocument()

    // Grilla 50/50 a ancho completo en desktop
    const grid = container.querySelector('[data-article-grid]')
    expect(grid?.className).toContain('lg:grid-cols-2')

    // Mitad visual derecha en desktop con imagen de valores sticky
    const desktopPanel = container.querySelector('[data-article-visual-panel="desktop"]')
    expect(desktopPanel).not.toBeNull()
    expect(desktopPanel?.className).toContain('hidden')
    expect(desktopPanel?.className).toContain('lg:block')

    const sidebarVisual = desktopPanel?.querySelector('[data-article-visual="sidebar"]')
    expect(sidebarVisual).not.toBeNull()
    expect(sidebarVisual).toHaveAttribute('data-visual-section', 'contexto-y-problema')

    const sidebarImg = within(sidebarVisual as HTMLElement).getByRole('img', {
      name: defaultValueVisual.alt,
    })
    expect(sidebarImg).toHaveAttribute('src', defaultValueVisual.src)
    expect(sidebarImg).toHaveAttribute('width', String(defaultValueVisual.width))
    expect(sidebarImg).toHaveAttribute('height', String(defaultValueVisual.height))

    // Cada heading conserva su id sincronizado para deep-linking y F014
    for (const heading of article!.headings) {
      expect(document.getElementById(heading.id)).not.toBeNull()
    }

    // Visual inline integrado junto a su sección para mobile/tablet (sin duplicar ni sticky)
    const inlineVisuals = Array.from(
      container.querySelectorAll<HTMLElement>('[data-article-visual="inline"]'),
    )
    expect(inlineVisuals).toHaveLength(1)

    const firstVisual = article!.frontmatter.visuals[0]!
    const headingEl = document.getElementById(firstVisual.sectionId)
    expect(headingEl).not.toBeNull()
    const wrapper = headingEl?.nextElementSibling
    expect(wrapper?.className).toContain('lg:hidden')
    expect(wrapper?.className).not.toContain('sticky')
    const inlineFigure = wrapper?.querySelector(`[data-visual-section="${firstVisual.sectionId}"]`)
    expect(inlineFigure).not.toBeNull()

    // Un único enlace de retorno a la home
    expect(screen.getByRole('link', { name: 'Volver a la home' })).toHaveAttribute(
      'href',
      paths.home,
    )
  })

  it('soporta visuales con imagen verificada en frontmatter manteniendo alt y caption accesible', () => {
    const baseArticle = getArticleBySlug('raiz-curiosidad-por-los-sistemas')
    expect(baseArticle).toBeDefined()

    const articleWithImage: LoadedArticle = {
      ...baseArticle!,
      frontmatter: {
        ...baseArticle!.frontmatter,
        visuals: [
          {
            sectionId: 'contexto',
            image: '/images/hero/hero-desktop-1280.webp',
            alt: 'Diagrama ilustrativo del recorrido de sistemas',
            caption: 'Entender las piezas de un sistema antes de elegir herramientas.',
          },
          ...baseArticle!.frontmatter.visuals.slice(1),
        ],
      },
    }

    const { container } = renderArticleInRouter(articleWithImage)
    const sidebarFigure = container.querySelector('[data-article-visual="sidebar"]')
    expect(sidebarFigure).not.toBeNull()

    const img = within(sidebarFigure as HTMLElement).getByRole('img', {
      name: 'Diagrama ilustrativo del recorrido de sistemas',
    })
    expect(img).toHaveAttribute('src', '/images/hero/hero-desktop-1280.webp')
    expect(img).toHaveAttribute('width')
    expect(img).toHaveAttribute('height')
    expect(sidebarFigure).toHaveTextContent(
      'Entender las piezas de un sistema antes de elegir herramientas.',
    )
  })

  it('montado en el shell completo conserva un único main, header estático y pie de sitio único', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: [paths.article('fruto-agenda-taller-demo')],
    })
    const { container } = render(<RouterProvider router={router} />)

    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByRole('main')).toHaveLength(1)

    // El header de nivel de sitio es hermano anterior de <main> y nunca fixed/sticky (D012).
    const main = screen.getByRole('main')
    const siteHeader = main.previousElementSibling
    expect(siteHeader?.tagName).toBe('HEADER')
    expect(siteHeader?.className).not.toMatch(/\b(fixed|sticky)\b/)

    // El footer de nivel de sitio es hermano posterior de <main>.
    const siteFooter = main.nextElementSibling
    expect(siteFooter?.tagName).toBe('FOOTER')
    expect(container.querySelectorAll('article header')).toHaveLength(1)
    expect(container.querySelectorAll('article footer')).toHaveLength(1)
  })
})
