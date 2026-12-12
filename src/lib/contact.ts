/**
 * Modelo y validación del contacto (F006).
 *
 * El footer no decide qué es un dato real: lo hace esta capa, para que un valor
 * incompleto o mal escrito no produzca un `href=""`, un `mailto:` vacío o una URL
 * ficticia que parezca cierta (docs/CONTENT.md, docs/VISUAL_DESIGN.md, regla 6 de
 * AGENTS.md).
 *
 * Dos salidas de la misma evaluación:
 * - `resolveContact`: lo que se puede mostrar.
 * - `describeContactIssues`: por qué lo demás no. Sin esto, escribir un dato en la
 *   config y ver el footer vacío no te dice nada (pasó con LinkedIn y el CV).
 */

export type ContactKey = 'email' | 'github' | 'linkedin' | 'cv'

/** Configuración cruda. Cada campo vacío, ausente o inválido se descarta. */
export type ContactSource = Partial<Record<ContactKey, string>>

export type ContactEntry = {
  key: ContactKey
  label: string
  href: string
  /** `external` es un perfil, `mail` compone un mailto, `file` sirve un documento. */
  kind: 'external' | 'mail' | 'file'
}

export type ContactIssue = { key: ContactKey; value: string; reason: string }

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

/**
 * URL absoluta sobre la que decidir. Se acepta el modo humano de escribir
 * `www.linkedin.com/in/...` sin protocolo, pero el host tiene que ser un dominio
 * real: nada de `..`, `localhost` o rutas relativas que `URL` normaliza a algo raro.
 */
function toUrl(value: string): URL | undefined {
  const trimmed = value.trim()
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, '')}`
  try {
    const url = new URL(candidate)
    // https obligatorio: un perfil por http se degrada y un `javascript:` no es dato.
    if (url.protocol !== 'https:') return undefined
    // Host con dominio real: `new URL('https://../cv.pdf')` da hostname "..", y
    // `localhost` tampoco es un destino público.
    return /^[\w-]+(?:\.[\w-]+)+$/.test(url.hostname) ? url : undefined
  } catch {
    return undefined
  }
}

/** Perfil: host permitido y path exacto, sin query ni hash. */
function profileHref(
  url: URL | undefined,
  hosts: string[],
  pathPattern: RegExp,
): string | undefined {
  if (!url || !hosts.includes(url.hostname)) return undefined
  if (url.search || url.hash) return undefined
  if (!pathPattern.test(url.pathname)) return undefined
  return url.toString().replace(/\/+$/, '')
}

/**
 * Documento del CV: PDF servido por el sitio, PDF remoto, o archivo de Google
 * Drive (lo que Emilio usa hoy). De Drive se conserva solo el enlace canónico de
 * vista, sin el `?usp=sharing` de rastreo.
 */
function fileHref(value: string, url: URL | undefined): string | undefined {
  const trimmed = value.trim()
  if (/^\/[\w./-]+\.pdf$/.test(trimmed)) return trimmed

  if (!url) return undefined

  const drive = /^\/file\/d\/([\w-]{20,})\/(?:view|preview)?\/?$/.exec(url.pathname)
  if (url.hostname === 'drive.google.com' && drive?.[1]) {
    return `https://drive.google.com/file/d/${drive[1]}/view`
  }
  if (url.search || url.hash) return undefined
  return /^\/.+\.pdf$/.test(url.pathname) ? url.toString() : undefined
}

type Evaluation = { entry: ContactEntry } | { reason: string }

function evaluate(key: ContactKey, raw: string): Evaluation {
  if (looksLikePlaceholder(raw)) {
    return { reason: 'parece una plantilla, no un dato real' }
  }

  if (key === 'email') {
    const address = raw.replace(/^mailto:/i, '').trim()
    if (!EMAIL_PATTERN.test(address)) return { reason: 'no es una dirección de email válida' }
    if (looksLikePlaceholder(address)) return { reason: 'el dominio parece una plantilla' }
    return { entry: { key, label: contactLabels[key], href: `mailto:${address}`, kind: 'mail' } }
  }

  const url = toUrl(raw)

  if (key === 'github') {
    const href = profileHref(url, ['github.com', 'www.github.com'], /^\/[\w.-]+\/?$/)
    return href
      ? { entry: { key, label: contactLabels[key], href, kind: 'external' } }
      : { reason: 'se espera https://github.com/<usuario> (perfil, sin repo, query ni hash)' }
  }

  if (key === 'linkedin') {
    const href = profileHref(url, ['linkedin.com', 'www.linkedin.com'], /^\/in\/[\w%-]+\/?$/)
    return href
      ? { entry: { key, label: contactLabels[key], href, kind: 'external' } }
      : { reason: 'se espera https://www.linkedin.com/in/<usuario>' }
  }

  const href = fileHref(raw, url)
  return href
    ? { entry: { key, label: contactLabels[key], href, kind: 'file' } }
    : { reason: 'se espera un .pdf del sitio o remoto, o un archivo de Google Drive' }
}

const DEFAULT_ORDER: ContactKey[] = ['email', 'github', 'linkedin', 'cv']

function settled(source: ContactSource, order: ContactKey[]) {
  const entries: ContactEntry[] = []
  const issues: ContactIssue[] = []

  for (const key of order) {
    const raw = source[key]?.trim()
    if (!raw) continue

    const result = evaluate(key, raw)
    if ('entry' in result) entries.push(result.entry)
    else issues.push({ key, value: raw, reason: result.reason })
  }

  return { entries, issues }
}

/** Solo las entradas mostrables, en el orden pedido. */
export function resolveContact(
  source: ContactSource,
  order: ContactKey[] = DEFAULT_ORDER,
): ContactEntry[] {
  return settled(source, order).entries
}

/**
 * Campos escritos con valor pero inutilizables, con la razón en texto claro.
 * Un valor vacío no es un problema: significa "todavía no lo tenemos" y el campo
 * se omite a propósito.
 */
export function describeContactIssues(
  source: ContactSource,
  order: ContactKey[] = DEFAULT_ORDER,
): ContactIssue[] {
  return settled(source, order).issues
}
