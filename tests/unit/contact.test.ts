// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { contactSource } from '../../src/data/contact'
import {
  contactLabels,
  describeContactIssues,
  resolveContact,
  type ContactSource,
} from '../../src/lib/contact'

/**
 * Contacto data-driven (F006).
 *
 * Dos criterios se prueban acá: lo ausente no genera enlace, y lo presente pero mal
 * escrito no se descarta en silencio — tiene que aparecer en `describeContactIssues`
 * con una razón entendible. Eso es lo que pasó al cargar LinkedIn y el CV reales:
 * el validador los rechazaba y el footer no decía nada.
 */

const full: ContactSource = {
  email: 'hola@galimberti.dev',
  github: 'https://github.com/EmilioGalimberti',
  linkedin: 'https://www.linkedin.com/in/emilio-galimberti/',
  cv: '/cv/emilio-galimberti.pdf',
}

const hrefs = (source: ContactSource) => resolveContact(source).map((entry) => entry.href)

describe('resolveContact (F006)', () => {
  it('con datos completos devuelve las cuatro entradas, en orden', () => {
    const entries = resolveContact(full)

    expect(entries.map((entry) => entry.key)).toEqual(['email', 'github', 'linkedin', 'cv'])
    expect(entries.map((entry) => entry.label)).toEqual([
      contactLabels.email,
      contactLabels.github,
      contactLabels.linkedin,
      contactLabels.cv,
    ])
    expect(entries[0]?.href).toBe('mailto:hola@galimberti.dev')
    expect(entries[3]?.href).toBe('/cv/emilio-galimberti.pdf')
    expect(entries.map((entry) => entry.kind)).toEqual(['mail', 'external', 'external', 'file'])
  })

  it('con la config real muestra los tres datos aportados', () => {
    expect(resolveContact(contactSource)).toEqual([
      {
        key: 'github',
        label: 'GitHub',
        href: 'https://github.com/EmilioGalimberti',
        kind: 'external',
      },
      {
        key: 'linkedin',
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/emiliogalimberti',
        kind: 'external',
      },
      {
        key: 'cv',
        label: 'CV',
        href: 'https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view',
        kind: 'file',
      },
    ])
  })

  it('la config real no tiene valores rotos ni campos vacíos ambiguos', () => {
    // Si alguien escribe un dato mal formado en src/data/contact.ts, esto falla y
    // muestra la razón. Un campo vacío es intencional (todavía no existe).
    expect(describeContactIssues(contactSource)).toEqual([])
    expect(contactSource.email).toBe('')
  })

  it('un config vacío no produce ningún enlace', () => {
    expect(resolveContact({})).toEqual([])
    expect(resolveContact({ email: '', github: '', linkedin: '', cv: '' })).toEqual([])
    expect(resolveContact({ email: '   ', cv: '\t' })).toEqual([])
  })

  it('ningún enlace sale con href vacío o falso', () => {
    const hostile: ContactSource = { linkedin: 'linkedin.com', cv: 'cv' }

    const entries = resolveContact(hostile)
    for (const entry of entries) {
      expect(entry.href.trim()).not.toBe('')
      expect(entry.href).not.toBe('#')
    }
    // Ninguno de los dos es utilizable tal cual, y los dos se reportan.
    expect(entries).toEqual([])
    expect(
      describeContactIssues(hostile)
        .map((issue) => issue.key)
        .sort(),
    ).toEqual(['cv', 'linkedin'])
  })

  it.each([
    ['email sin dominio', { email: 'hola' }],
    ['email sin tld', { email: 'hola@dominio' }],
    ['email con espacios', { email: 'hola @dominio.dev' }],
    ['email de plantilla', { email: 'nombre@example.com' }],
    [
      'github con repo en vez de perfil',
      { github: 'https://github.com/EmilioGalimberti/galimberti.dev' },
    ],
    ['github por http', { github: 'http://github.com/EmilioGalimberti' }],
    ['github de otro host', { github: 'https://gitlab.com/EmilioGalimberti' }],
    ['github con query', { github: 'https://github.com/EmilioGalimberti?tab=repositories' }],
    ['linkedin que no es /in/', { linkedin: 'https://www.linkedin.com/company/algo' }],
    ['linkedin por http', { linkedin: 'http://linkedin.com/in/algo' }],
    ['cv que no es documento', { cv: 'https://drive.google.com/maps/place/abc' }],
    ['cv sin protocolo ni host', { cv: 'mi-cv' }],
    ['cv relativo raro', { cv: '../cv.pdf' }],
    ['texto suelto de TODO', { cv: 'TODO' }],
  ])('descarta %s', (_label, source) => {
    expect(resolveContact(source as ContactSource)).toEqual([])
  })

  it('cada descarte trae una razón legible', () => {
    const issues = describeContactIssues({
      github: 'https://gitlab.com/emilio',
      linkedin: 'https://www.linkedin.com/company/galimberti',
      cv: 'https://example.com/cv.docx',
      email: 'no-es-email',
    })

    expect(issues.map((issue) => issue.key).sort()).toEqual(['cv', 'email', 'github', 'linkedin'])
    expect(issues.find((issue) => issue.key === 'github')?.reason).toContain('github.com')
    expect(issues.find((issue) => issue.key === 'linkedin')?.reason).toContain('/in/')
    expect(issues.find((issue) => issue.key === 'cv')?.reason).toContain('plantilla')
    expect(issues.find((issue) => issue.key === 'email')?.reason).toContain('email')
  })

  it('normaliza el modo humano de escribir los datos', () => {
    // Sin protocolo (así llegó LinkedIn de Emilio).
    expect(hrefs({ linkedin: 'www.linkedin.com/in/emiliogalimberti' })).toEqual([
      'https://www.linkedin.com/in/emiliogalimberti',
    ])
    // Barra final de perfil.
    expect(hrefs({ github: 'https://github.com/EmilioGalimberti/' })).toEqual([
      'https://github.com/EmilioGalimberti',
    ])
    // GitHub sin protocolo.
    expect(hrefs({ github: 'github.com/emiliogalimberti' })).toEqual([
      'https://github.com/emiliogalimberti',
    ])
    // Link de Drive con parámetro de compartido (así llegó el CV).
    expect(
      hrefs({
        cv: 'https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view?usp=sharing',
      }),
    ).toEqual(['https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view'])
    // Drive en su forma canónica, ya limpia.
    expect(
      hrefs({ cv: 'https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view' }),
    ).toEqual(['https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view'])
    // mailto escrito a mano no duplica el prefijo.
    expect(hrefs({ email: 'MailTo:hola@galimberti.dev' })).toEqual(['mailto:hola@galimberti.dev'])
  })

  it('no inventa un host cuando el valor no parece una URL', () => {
    expect(hrefs({ github: 'EmilioGalimberti' })).toEqual([])
    expect(hrefs({ cv: 'cv.pdf' })).toEqual([])
  })

  it('admite un CV pdf remoto o del sitio', () => {
    expect(hrefs({ cv: 'https://galimberti.dev/cv/emilio.pdf' })).toEqual([
      'https://galimberti.dev/cv/emilio.pdf',
    ])
    expect(hrefs({ cv: '/cv/emilio.pdf' })).toEqual(['/cv/emilio.pdf'])
  })
})
