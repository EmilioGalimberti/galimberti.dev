/**
 * Modelo y validación del contacto (F006).
 *
 * El footer no decide qué es un dato real: lo hace esta capa, para que una config
 * incompleta o mal escrita simplemente omita el enlace en vez de producir un
 * `href=""`, un `mailto:` vacío o una URL ficticia que parezca cierta
 * (docs/CONTENT.md, docs/VISUAL_DESIGN.md y la regla 6 de AGENTS.md).
 */

export type ContactKey = 'email' | 'github' | 'linkedin' | 'cv'

/** Configuración cruda. Cada campo vacío, ausente o inválido se descarta. */
export type ContactSource = Partial<Record<ContactKey, string>>

export type ContactEntry = {
  key: ContactKey
  label: string
  href: string
  /** `external` es un perfil, `mail` compone un mailto, `file` apunta a un PDF. */
  kind: 'external' | 'mail' | 'file'
}

export const contactLabels: Record<ContactKey, string> = {
  email: 'Email',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  cv: 'CV',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/

/** Marcadores de plantilla: si aparecen, el valor no es un dato de Emilio. */
const PLACEHOLDER_MARKERS = ['example.', 'dominio.', 'tu-', 'tucorreo', 'todo', 'pendiente', 'xxx']

function looksLikePlaceholder(value: string): boolean {
  const lower = value.toLowerCase()
  return PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker))
}

function parseHttps(value: string): URL | undefined {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.search || url.hash) return undefined
    return url
  } catch {
    return undefined
  }
}

/** Perfil: https, host permitido y path exacto, sin query ni hash. */
function profileHref(value: string, hosts: string[], pathPattern: RegExp): string | undefined {
  const url = parseHttps(value)
  if (!url || !hosts.includes(url.hostname)) return undefined
  if (!pathPattern.test(url.pathname)) return undefined
  return url.toString().replace(/\/+$/, '')
}

/** CV: documento remoto https o ruta propia del sitio, siempre .pdf. */
function fileHref(value: string): string | undefined {
  const trimmed = value.trim()
  if (/^\/[\w./-]+\.pdf$/.test(trimmed)) return trimmed

  const url = parseHttps(trimmed)
  if (!url || !/^\/.+\.pdf$/.test(url.pathname)) return undefined
  return url.toString()
}

/**
 * Deja solo las entradas mostrables, en el orden pedido. Un campo ausente, en
 * blanco, mal formado o de plantilla no genera enlace.
 */
export function resolveContact(
  source: ContactSource,
  order: ContactKey[] = ['email', 'github', 'linkedin', 'cv'],
): ContactEntry[] {
  const entries: ContactEntry[] = []

  for (const key of order) {
    const raw = source[key]?.trim()
    if (!raw || looksLikePlaceholder(raw)) continue

    let href: string | undefined
    let kind: ContactEntry['kind'] = 'external'

    if (key === 'email') {
      // Se acepta tanto `hola@dominio.dev` como `mailto:hola@dominio.dev` escrito en la
      // config: se normaliza y se valida una sola vez, sin duplicar el prefijo.
      const address = raw.replace(/^mailto:/i, '').trim()
      if (EMAIL_PATTERN.test(address) && !looksLikePlaceholder(address)) {
        href = `mailto:${address}`
        kind = 'mail'
      }
    } else if (key === 'github') {
      href = profileHref(raw, ['github.com', 'www.github.com'], /^\/[\w.-]+\/?$/)
    } else if (key === 'linkedin') {
      href = profileHref(raw, ['linkedin.com', 'www.linkedin.com'], /^\/in\/[\w%-]+\/?$/)
    } else {
      href = fileHref(raw)
      kind = 'file'
    }

    if (href) entries.push({ key, label: contactLabels[key], href, kind })
  }

  return entries
}
