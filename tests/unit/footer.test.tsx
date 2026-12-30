import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SiteFooter } from '../../src/components/layout/SiteFooter'
import { contactSource } from '../../src/data/contact'

/**
 * Footer (F006) renderizado con distintas configuraciones, que es la verificación
 * que pide la feature: datos completos y datos ausentes, sin links vacíos ni
 * navegación duplicada del header.
 */

const completos = {
  email: 'hola@galimberti.dev',
  github: 'https://github.com/EmilioGalimberti',
  linkedin: 'https://www.linkedin.com/in/emilio-galimberti',
  cv: '/cv/emilio-galimberti.pdf',
}

function footerLinks() {
  return Array.from(document.querySelectorAll('footer a[href]')).map((anchor) => ({
    text: anchor.textContent?.trim() ?? '',
    href: anchor.getAttribute('href') ?? '',
  }))
}

describe('SiteFooter (F006)', () => {
  it('firma con el año y el nombre confirmados', () => {
    render(<SiteFooter year={2026} />)

    expect(screen.getByRole('contentinfo')).toHaveTextContent('© 2026 Emilio Andrés Galimberti')
  })

  it('con config real muestra lo aportado y ningún contacto inventado', () => {
    render(<SiteFooter />)

    expect(footerLinks()).toEqual([
      { text: 'GitHub', href: 'https://github.com/EmilioGalimberti' },
      { text: 'LinkedIn', href: 'https://www.linkedin.com/in/emiliogalimberti' },
      {
        text: 'CV',
        href: 'https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view',
      },
    ])

    // Email sigue pendiente (F034): no aparece como enlace ni como texto suelto.
    const footer = screen.getByRole('contentinfo')
    expect(footer.querySelector('a[data-contact="email"]')).toBeNull()
    expect(footer.textContent).not.toMatch(/mailto:|hola@|emilio@/i)
  })

  it('con datos completos muestra los cuatro, cada uno con su destino', () => {
    render(<SiteFooter source={completos} year={2026} />)

    expect(footerLinks()).toEqual([
      { text: 'Email', href: 'mailto:hola@galimberti.dev' },
      { text: 'GitHub', href: 'https://github.com/EmilioGalimberti' },
      { text: 'LinkedIn', href: 'https://www.linkedin.com/in/emilio-galimberti' },
      { text: 'CV', href: '/cv/emilio-galimberti.pdf' },
    ])
  })

  it('con campos ausentes no deja enlaces vacíos ni region de nav hueca', () => {
    render(
      <SiteFooter source={{ email: '', github: '   ', linkedin: 'no-es-url', cv: 'pendiente' }} />,
    )

    expect(document.querySelectorAll('footer a')).toHaveLength(0)
    expect(screen.queryByRole('navigation', { name: 'Contacto' })).toBeNull()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('©')
  })

  it('no duplica la navegación del header', () => {
    render(<SiteFooter source={completos} />)

    const hrefs = footerLinks().map((link) => link.href)
    // Nada interno: el footer solo contacto. La navegación es del header (F022).
    expect(hrefs.filter((href) => href === '/' || href.startsWith('/#'))).toEqual([])
    expect(screen.queryByRole('link', { name: 'galimberti.dev' })).toBeNull()
    expect(screen.queryByRole('link', { name: /Volver a la home/i })).toBeNull()
  })

  it('los enlaces de contacto tienen nombre legible y target táctil', () => {
    render(<SiteFooter source={completos} />)

    for (const label of ['Email', 'GitHub', 'LinkedIn', 'CV']) {
      const link = screen.getByRole('link', { name: label })
      expect(link).toHaveAttribute('href')
      expect(link.getAttribute('href')).not.toBe('')
      // ACCESSIBILITY.md: targets touch cómodos.
      expect(link.className).toContain('min-h-11')
    }
  })

  it('el pie queda como landmark contentinfo único con anchor #contacto', () => {
    render(<SiteFooter />)

    const footer = screen.getByRole('contentinfo')
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1)
    expect(footer).toHaveAttribute('id', 'contacto')
    expect(footer.className).toContain('scroll-mt-')
    expect(screen.getByRole('heading', { level: 2, name: 'Canales directos' })).toBeVisible()
    expect(contactSource.github).toBe('https://github.com/EmilioGalimberti')
  })
})
