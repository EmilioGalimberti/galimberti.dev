// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { contactSource } from '../../src/data/contact'
import { contactLabels, resolveContact, type ContactSource } from '../../src/lib/contact'

/**
 * Contacto data-driven (F006).
 *
 * El criterio que se prueba acá es "campos ausentes no producen links vacíos o
 * ficticios": cada caso inválido tiene que desaparecer en silencio, y ninguno puede
 * generar un href vacío, relativo o de plantilla.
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

  it('con la config real solo muestra lo confirmado', () => {
    const entries = resolveContact(contactSource)

    // GitHub está confirmado por el remote del repo; el resto llega con F034/F035.
    expect(entries.map((entry) => entry.key)).toEqual(['github'])
    expect(entries[0]?.href).toBe('https://github.com/EmilioGalimberti')
  })

  it('un config vacío no produce ningún enlace', () => {
    expect(resolveContact({})).toEqual([])
    expect(resolveContact({ email: '', github: '', linkedin: '', cv: '' })).toEqual([])
    expect(resolveContact({ email: '   ', cv: '\t' })).toEqual([])
  })

  it('ningún enlace sale con href vacío o falso', () => {
    const hostile: ContactSource = {
      github: 'github.com/alguien',
      linkedin: 'linkedin.com',
      cv: 'cv',
    }

    const entries = resolveContact(hostile)
    for (const entry of entries) {
      expect(entry.href.trim()).not.toBe('')
      expect(entry.href).not.toBe('#')
    }
    expect(entries).toEqual([])
  })

  it('normaliza un mailto escrito en la config sin duplicar el prefijo', () => {
    expect(hrefs({ email: 'mailto:hola@galimberti.dev' })).toEqual(['mailto:hola@galimberti.dev'])
    expect(hrefs({ email: 'MailTo:hola@galimberti.dev' })).toEqual(['mailto:hola@galimberti.dev'])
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
    ['cv que no es pdf', { cv: 'https://drive.google.com/file/1' }],
    ['cv sin protocolo', { cv: 'ftp://galimberti.dev/cv.pdf' }],
    ['cv relativo raro', { cv: '../cv.pdf' }],
    ['texto suelto de TODO', { cv: 'TODO' }],
  ])('descarta %s', (_label, source) => {
    expect(resolveContact(source as ContactSource)).toEqual([])
  })

  it('normaliza la barra final y el host de LinkedIn', () => {
    expect(hrefs({ github: 'https://github.com/EmilioGalimberti/' })).toEqual([
      'https://github.com/EmilioGalimberti',
    ])
    expect(hrefs({ linkedin: 'https://www.linkedin.com/in/emilio-g/' })).toEqual([
      'https://www.linkedin.com/in/emilio-g',
    ])
    expect(hrefs({ linkedin: 'https://linkedin.com/in/emilio-g' })).toEqual([
      'https://linkedin.com/in/emilio-g',
    ])
  })

  it('admite un CV remoto https', () => {
    expect(hrefs({ cv: 'https://galimberti.dev/cv/emilio.pdf' })).toEqual([
      'https://galimberti.dev/cv/emilio.pdf',
    ])
  })

  it('la config pública no trae datos inventados', () => {
    const values = Object.values(contactSource).filter(Boolean)
    for (const value of values) {
      expect(value).toMatch(/^https:\/\/github\.com\/[\w.-]+$/)
    }
    expect(contactSource.email ?? '').toBe('')
    expect(contactSource.linkedin ?? '').toBe('')
    expect(contactSource.cv ?? '').toBe('')
  })
})
