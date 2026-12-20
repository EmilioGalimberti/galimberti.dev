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
  formatTocIndex,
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

function renderArticleInRouter(article: LoadedArticle, activeSectionId?: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/articulos/:slug',
        element: <ArticleLayout article={article} activeSectionId={activeSectionId} />,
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

describe('metadatos de headings y helpers de layout de artículos (F013, D022)', () => {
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

  it('mantiene los originales intactos y las variantes públicas de video y poster de valores', () => {
    expect(existsSync(path.join(rootDir, 'assets/values/be_kindanimated(1).mp4'))).toBe(true)
    expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.src))).toBe(true)
    if (defaultValueVisual.webp) {
      expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.webp))).toBe(true)
    }
    if (defaultValueVisual.avif) {
      expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.avif))).toBe(true)
    }
    expect(defaultValueVisual.video).toBeDefined()
    expect(existsSync(path.join(rootDir, 'public', defaultValueVisual.video!.mp4))).toBe(true)
  })

  it('formatea fechas UTC, índice numerado, assets y selección de visuales inline', () => {
    expect(formatArticleDate('2026-12-18')).toMatch(/18.+diciembre.+2026/i)
    expect(formatArticleDate('2026-01-01')).toMatch(/1.+enero.+2026/i)
    expect(formatTocIndex(0)).toBe('01')
    expect(formatTocIndex(4)).toBe('05')
    expect(formatTocIndex(9)).toBe('10')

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

    // Fallback al visual de valores por defecto y exclusión del asset ya mostrado en portada
    expect(resolveArticleVisualAsset(visuals[0])).toEqual(defaultValueVisual)
    expect(selectInlineMobileVisuals(visuals, { excludeSource: defaultValueVisual.src }).size).toBe(
      0,
    )

    // Cuando una sección posterior declara su propia imagen distinta de la portada, se integra inline
    const distinctInline = selectInlineMobileVisuals(
      [
        {
          sectionId: 'contexto',
          image: '/images/values/be-kind-poster.jpg',
          alt: 'Valor 1',
          caption: 'Primera reflexión editorial con imagen de portada.',
        },
        {
          sectionId: 'reflexion',
          image: '/images/hero/hero-desktop-1280.webp',
          alt: 'Valor 2',
          caption: 'Segunda reflexión editorial con imagen propia de sección.',
        },
      ],
      { excludeSource: '/images/values/be-kind-poster.jpg' },
    )
    expect(distinctInline.size).toBe(1)
    expect(distinctInline.has('reflexion')).toBe(true)
  })

  it('los pares de color usados en portada, índice, lectura y ficha cumplen WCAG AA (>= 4.5)', () => {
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

describe('ArticleLayout editorial en dos bloques (F013, D022)', () => {
  it('renderiza portada split arriba y cuerpo en 3 columnas abajo con índice numerado y ficha de metadatos', () => {
    const article = getArticleBySlug('fruto-agenda-taller-demo')
    expect(article).toBeDefined()
    const { container } = renderArticleInRouter(article!, 'decisiones-y-criterios')

    // Bloque 1: portada de apertura sin badge de categoría, con h1 único, summary, invitación y visual vertical
    const hero = container.querySelector('[data-article-hero]')
    expect(hero).not.toBeNull()
    expect(within(hero as HTMLElement).queryByText('Frutos')).not.toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(within(hero as HTMLElement).getByRole('heading', { level: 1 })).toHaveTextContent(
      article!.frontmatter.title,
    )
    expect(within(hero as HTMLElement).getByText(article!.frontmatter.summary)).toBeInTheDocument()
    expect(
      within(hero as HTMLElement).getByRole('link', { name: 'Leer el artículo' }),
    ).toHaveAttribute('href', '#cuerpo-articulo')

    const heroVisual = hero?.querySelector('[data-article-visual="hero"]')
    expect(heroVisual).not.toBeNull()
    const heroPicture = heroVisual?.querySelector('picture')
    expect(heroPicture).not.toBeNull()
    expect(heroPicture?.className).toContain('motion-safe:hidden')

    const heroImg = within(heroVisual as HTMLElement).getByRole('img', {
      name: defaultValueVisual.alt,
    })
    expect(heroImg).toHaveAttribute('src', defaultValueVisual.src)
    expect(heroImg).toHaveAttribute('width', String(defaultValueVisual.width))
    expect(heroImg).toHaveAttribute('height', String(defaultValueVisual.height))

    const heroVideo = heroVisual?.querySelector<HTMLVideoElement>('[data-article-hero-video]')
    expect(heroVideo).not.toBeNull()
    expect(heroVideo?.className).toContain('hidden')
    expect(heroVideo?.className).toContain('motion-safe:block')
    expect(heroVideo).toHaveAttribute('poster', defaultValueVisual.webp)
    expect(heroVideo).toHaveAttribute('aria-hidden', 'true')
    expect(heroVideo).toHaveAttribute('loop')
    expect(heroVideo).toHaveAttribute('playsinline')
    expect(heroVideo?.querySelector('source[type="video/mp4"]')).toHaveAttribute(
      'src',
      defaultValueVisual.video!.mp4,
    )

    // Bloque 2: destino del ancla y grilla de tres columnas en desktop
    const bodySection = document.getElementById('cuerpo-articulo')
    expect(bodySection).not.toBeNull()
    const bodyGrid = container.querySelector('[data-article-body-grid]')
    expect(bodyGrid).not.toBeNull()

    // Columna izquierda desktop: índice numerado con enlaces reales y hook activeSectionId para F014
    const desktopToc = container.querySelector('[data-article-toc="desktop"]')
    expect(desktopToc).not.toBeNull()
    const tocNav = within(desktopToc as HTMLElement).getByRole('navigation', { name: 'Contenido' })
    const tocLinks = within(tocNav).getAllByRole('link')
    expect(tocLinks).toHaveLength(article!.headings.length)
    article!.headings.forEach((heading, index) => {
      const link = tocLinks[index]!
      expect(link).toHaveAttribute('href', `#${heading.id}`)
      expect(link).toHaveTextContent(formatTocIndex(index))
      expect(link).toHaveTextContent(heading.text)
      expect(document.getElementById(heading.id)).not.toBeNull()
    })
    expect(within(tocNav).getByRole('link', { name: /Decisiones y criterios/i })).toHaveAttribute(
      'aria-current',
      'location',
    )

    // Alternativa colapsable compacta para mobile/tablet
    const mobileToc = container.querySelector('[data-article-toc="mobile"]')
    expect(mobileToc).not.toBeNull()
    expect(mobileToc?.tagName).toBe('DETAILS')

    // Columna derecha desktop: ficha de metadatos estática (sin sticky) con separadores finos
    const desktopMeta = container.querySelector('[data-article-meta="desktop"]')
    expect(desktopMeta).not.toBeNull()
    expect(desktopMeta?.innerHTML).not.toContain('sticky')
    expect(within(desktopMeta as HTMLElement).getByText('Publicado')).toBeInTheDocument()
    expect(within(desktopMeta as HTMLElement).getByText(/18.+diciembre.+2026/i)).toBeInTheDocument()
    expect(within(desktopMeta as HTMLElement).getByText('Sección')).toBeInTheDocument()
    expect(within(desktopMeta as HTMLElement).getByText('Frutos')).toBeInTheDocument()
    expect(within(desktopMeta as HTMLElement).getByText('Temas')).toBeInTheDocument()
    for (const tag of article!.frontmatter.tags) {
      expect(within(desktopMeta as HTMLElement).getByText(tag)).toBeInTheDocument()
    }

    // Un único enlace de retorno a la home
    expect(screen.getByRole('link', { name: 'Volver a la home' })).toHaveAttribute(
      'href',
      paths.home,
    )
  })

  it('integra en mobile visuales propios de sección sin duplicar la imagen ya mostrada en la portada', () => {
    const baseArticle = getArticleBySlug('raiz-curiosidad-por-los-sistemas')
    expect(baseArticle).toBeDefined()

    const articleWithImages: LoadedArticle = {
      ...baseArticle!,
      frontmatter: {
        ...baseArticle!.frontmatter,
        visuals: [
          {
            sectionId: 'contexto',
            image: '/images/values/be-kind-poster.jpg',
            alt: 'Visual de portada de valores',
            caption: 'Entender las piezas de un sistema antes de elegir herramientas.',
          },
          {
            sectionId: 'aprendizaje',
            image: '/images/hero/hero-desktop-1280.webp',
            alt: 'Visual propio de la sección de aprendizaje',
            caption: 'Cada bloque técnico se vuelve claro cuando se conecta con un caso real.',
          },
          ...baseArticle!.frontmatter.visuals.slice(2),
        ],
      },
    }

    const { container } = renderArticleInRouter(articleWithImages)

    // La portada muestra el primer visual (imagen propia, sin superponer video por defecto ni ocultarse)
    const heroEl = container.querySelector('[data-article-hero]') as HTMLElement
    const heroImg = within(heroEl).getByRole('img', { name: 'Visual de portada de valores' })
    expect(heroImg).toHaveAttribute('src', '/images/values/be-kind-poster.jpg')
    expect(heroEl.querySelector('[data-article-hero-video]')).toBeNull()
    expect(heroEl.querySelector('picture')?.className).not.toContain('motion-safe:hidden')

    // En el cuerpo mobile solo aparece el visual distinto de "aprendizaje" junto a su heading
    const inlineVisuals = container.querySelectorAll('[data-article-visual="inline"]')
    expect(inlineVisuals).toHaveLength(1)
    expect(inlineVisuals[0]).toHaveAttribute('data-visual-section', 'aprendizaje')
    expect(
      within(inlineVisuals[0] as HTMLElement).getByRole('img', {
        name: 'Visual propio de la sección de aprendizaje',
      }),
    ).toHaveAttribute('src', '/images/hero/hero-desktop-1280.webp')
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
    expect(container.querySelectorAll('article footer')).toHaveLength(1)
  })
})
