import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { paths } from '../../src/app/paths'
import { routes } from '../../src/app/routes'
import { ArticleLayout } from '../../src/components/article/ArticleLayout'
import {
  buildArticleVisualMap,
  formatArticleDate,
  getInitialArticleVisual,
  resolveVisualSectionTitle,
} from '../../src/lib/article-layout'
import { getArticleBySlug, getPublishedArticles, type LoadedArticle } from '../../src/lib/articles'
import { contrastRatio } from '../../src/lib/contrast'

const tokensPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/styles/tokens.css',
)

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

  it('formatea fechas ISO de manera determinista en UTC y resuelve títulos de sección', () => {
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
  })

  it('los pares de color usados en paneles y etiquetas del artículo cumplen WCAG AA (>= 4.5)', () => {
    const colors = readColorTokens()
    const pairs: Array<[string, string, number]> = [
      ['--color-ink', '--color-surface', 4.5],
      ['--color-ink-muted', '--color-surface', 4.5],
      ['--color-ink-faint', '--color-surface', 4.5],
      ['--color-brand', '--color-surface', 4.5],
      ['--color-ink', '--color-tint', 4.5],
    ]

    for (const [fg, bg, minRatio] of pairs) {
      const ratio = contrastRatio(colors[fg]!, colors[bg]!)
      expect(ratio, `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(minRatio)
    }
  })
})

describe('ArticleLayout responsive (F013)', () => {
  it('renderiza encabezado, lectura, columna visual desktop y visuales inline por sección', () => {
    const article = getArticleBySlug('fruto-agenda-taller-demo')
    expect(article).toBeDefined()
    const { container } = renderArticleInRouter(article!)

    // Encabezado editorial y un único h1
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article!.frontmatter.title)
    expect(screen.getByText(article!.frontmatter.summary)).toBeInTheDocument()
    expect(screen.getByText('Frutos')).toBeInTheDocument()

    // Columna visual lateral de desktop con visual inicial e índice de encabezados
    const desktopPanel = container.querySelector('[data-article-visual-panel="desktop"]')
    expect(desktopPanel).not.toBeNull()
    expect(desktopPanel?.className).toContain('hidden')
    expect(desktopPanel?.className).toContain('lg:block')

    const sidebarVisual = desktopPanel?.querySelector('[data-article-visual="sidebar"]')
    expect(sidebarVisual).not.toBeNull()
    expect(sidebarVisual).toHaveAttribute('data-visual-section', 'contexto-y-problema')
    expect(sidebarVisual).toHaveTextContent(article!.frontmatter.visuals[0]!.caption)
    expect(sidebarVisual).toHaveTextContent('01/03')

    const desktopNav = within(desktopPanel as HTMLElement).getByRole('navigation', {
      name: 'En este artículo',
    })
    const tocLinks = within(desktopNav).getAllByRole('link')
    expect(tocLinks).toHaveLength(article!.headings.length)
    for (const heading of article!.headings) {
      const link = within(desktopNav).getByRole('link', { name: heading.text })
      expect(link).toHaveAttribute('href', `#${heading.id}`)
      expect(document.getElementById(heading.id)).not.toBeNull()
    }

    // Visuales inline integrados junto a cada sección para mobile/tablet (sin sticky)
    const inlineVisuals = Array.from(
      container.querySelectorAll<HTMLElement>('[data-article-visual="inline"]'),
    )
    expect(inlineVisuals).toHaveLength(article!.frontmatter.visuals.length)

    for (const visual of article!.frontmatter.visuals) {
      const headingEl = document.getElementById(visual.sectionId)
      expect(headingEl).not.toBeNull()
      const wrapper = headingEl?.nextElementSibling
      expect(wrapper?.className).toContain('lg:hidden')
      expect(wrapper?.className).not.toContain('sticky')
      const card = wrapper?.querySelector(`[data-visual-section="${visual.sectionId}"]`)
      expect(card).not.toBeNull()
      expect(card).toHaveTextContent(visual.caption)
    }

    // Un único enlace de retorno a la home
    expect(screen.getByRole('link', { name: 'Volver a la home' })).toHaveAttribute(
      'href',
      paths.home,
    )
  })

  it('soporta visuales con imagen verificada manteniendo alt y frase en HTML real', () => {
    const baseArticle = getArticleBySlug('raiz-curiosidad-por-los-sistemas')
    expect(baseArticle).toBeDefined()

    const articleWithImage: LoadedArticle = {
      ...baseArticle!,
      frontmatter: {
        ...baseArticle!.frontmatter,
        visuals: [
          {
            sectionId: 'contexto',
            image: '/images/hero/hero-wide-1280.webp',
            alt: 'Diagrama ilustrativo del recorrido de sistemas',
            caption: 'Entender las piezas de un sistema antes de elegir herramientas.',
          },
          ...baseArticle!.frontmatter.visuals.slice(1),
        ],
      },
    }

    const { container } = renderArticleInRouter(articleWithImage)
    const sidebarCard = container.querySelector('[data-article-visual="sidebar"]')
    expect(sidebarCard).not.toBeNull()

    const img = within(sidebarCard as HTMLElement).getByRole('img', {
      name: 'Diagrama ilustrativo del recorrido de sistemas',
    })
    expect(img).toHaveAttribute('src', '/images/hero/hero-wide-1280.webp')
    expect(img).toHaveAttribute('width')
    expect(img).toHaveAttribute('height')
    expect(sidebarCard).toHaveTextContent(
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
    expect(container.querySelectorAll('article > header')).toHaveLength(1)
    expect(container.querySelectorAll('article > footer')).toHaveLength(1)
  })
})
