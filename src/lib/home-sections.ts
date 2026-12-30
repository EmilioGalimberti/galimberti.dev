import { contactSource, siteOwner } from '../data/contact'
import { prototypeHomeContent } from '../data/prototype-home'
import { getArticleBySlug } from './articles'
import { resolveContact, type ContactEntry, type ContactKey, type ContactSource } from './contact'
import {
  HOME_SECTION_IDS,
  type HomeSectionFixture,
  type HomeSectionId,
  type PrototypeHomeContent,
} from './prototype-content'
import { getTree } from './tree'
import type { ResolvedTree } from './tree-schema'

/**
 * Capa de datos y presentación para las secciones de la home (F021).
 *
 * Mantiene desacoplados los textos de prototipo (`src/data/prototype-home.ts`),
 * los artículos del árbol (`src/lib/tree.ts` + `src/lib/articles.ts`) y los
 * canales de contacto confirmados (`src/data/contact.ts`) respecto de los
 * componentes visuales de `src/components/home/`.
 */

export const HOME_SECTION_NAV_LABELS: Record<HomeSectionId, string> = {
  trayectoria: 'Trayectoria',
  proyectos: 'Proyectos',
  'sobre-mi': 'Sobre mí',
  contacto: 'Contacto',
}

export type FeaturedProjectItem = {
  readonly id: string
  readonly slug: string
  readonly title: string
  readonly summary: string
  readonly href: string
  readonly tags: readonly string[]
  readonly isPlaceholder: boolean
  readonly order: number
}

export type HomeContactChannel = ContactEntry & {
  readonly subtitle: string
  readonly description: string
  readonly displayTarget: string
}

export type ConfirmedProfileFact = {
  readonly label: string
  readonly value: string
}

const META_TAGS_HIDDEN_ON_CARDS = new Set(['proyecto-demo', 'prototipo'])

const TOPIC_TAG_LABELS: Record<string, string> = {
  accesibilidad: 'Accesibilidad',
  aprendizaje: 'Aprendizaje',
  busqueda: 'Búsqueda',
  calidad: 'Calidad',
  datos: 'Datos',
  documentacion: 'Documentación',
  equipo: 'Trabajo en equipo',
  estudio: 'Estudio',
  interfaz: 'Interfaz',
  modelado: 'Modelado',
  organizacion: 'Organización',
  producto: 'Producto',
  pruebas: 'Pruebas',
  sistemas: 'Sistemas',
  web: 'Web',
}

const CONTACT_CHANNEL_COPY: Record<
  ContactKey,
  { readonly subtitle: string; readonly description: string }
> = {
  email: {
    subtitle: 'Correo directo',
    description: 'Canal principal para consultas de selección, entrevistas o propuestas.',
  },
  github: {
    subtitle: 'Código y proyectos',
    description: 'Repositorios públicos, historial de commits y documentación técnica.',
  },
  linkedin: {
    subtitle: 'Perfil profesional',
    description: 'Recorrido académico, contexto profesional y mensajería directa.',
  },
  cv: {
    subtitle: 'Currículum vitae',
    description: 'Resumen del perfil en formato PDF listo para leer o compartir.',
  },
}

/** Formatea una etiqueta técnica de frontmatter en texto claro para RR. HH. */
export function formatTopicTag(tag: string): string {
  const normalized = tag.trim().toLowerCase()
  const known = TOPIC_TAG_LABELS[normalized]
  if (known) return known

  const spaced = normalized.replace(/[-_]+/g, ' ').trim()
  if (!spaced) return ''
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/** Devuelve la sección de home pedida por ID, fallando temprano si falta en datos. */
export function getHomeSection(
  id: HomeSectionId,
  content: PrototypeHomeContent = prototypeHomeContent,
): HomeSectionFixture {
  const match = content.sections.find((section) => section.id === id)
  if (!match) {
    throw new Error(`Falta la definición de la sección de home "${id}".`)
  }
  return match
}

/** Mapa tipado con las cuatro secciones canónicas de la home en orden narrativo. */
export function getHomeSectionsMap(
  content: PrototypeHomeContent = prototypeHomeContent,
): Record<HomeSectionId, HomeSectionFixture> {
  return {
    trayectoria: getHomeSection('trayectoria', content),
    proyectos: getHomeSection('proyectos', content),
    'sobre-mi': getHomeSection('sobre-mi', content),
    contacto: getHomeSection('contacto', content),
  }
}

/**
 * Proyectos destacados para `#proyectos`: deriva directamente de la banda
 * `fruto` del árbol (`getTree()`) y enriquece con los temas legibles del MDX
 * sin duplicar títulos, resúmenes ni slugs en componentes visuales.
 */
export function getFeaturedProjects(
  tree: ResolvedTree = getTree(),
): readonly FeaturedProjectItem[] {
  const frutoGroup = tree.sections.find((group) => group.section === 'fruto')
  if (!frutoGroup) return []

  return frutoGroup.nodes.map((node) => {
    const article = getArticleBySlug(node.slug)
    const rawTags = article?.frontmatter.tags ?? []
    const visibleTags = rawTags
      .filter((tag) => !META_TAGS_HIDDEN_ON_CARDS.has(tag.toLowerCase()))
      .map(formatTopicTag)
      .filter((label) => label.length > 0)

    return {
      id: node.id,
      slug: node.slug,
      title: node.title,
      summary: node.summary,
      href: node.href,
      tags: visibleTags,
      isPlaceholder: node.isPlaceholder || Boolean(article?.frontmatter.isPlaceholder),
      order: node.order,
    }
  })
}

/** Texto compacto y verificable del destino de cada canal de contacto. */
export function formatContactDisplayTarget(entry: ContactEntry): string {
  if (entry.kind === 'mail') {
    return entry.href.replace(/^mailto:/i, '')
  }

  if (entry.href.startsWith('/')) {
    return entry.href
  }

  try {
    const url = new URL(entry.href)
    if (entry.key === 'cv' && url.hostname === 'drive.google.com') {
      return 'PDF en Google Drive'
    }
    const cleanHost = url.hostname.replace(/^www\./, '')
    const cleanPath = url.pathname.replace(/\/+$/, '')
    return cleanPath && cleanPath !== '/' ? `${cleanHost}${cleanPath}` : cleanHost
  } catch {
    return entry.href
  }
}

/** Canales reales de `#contacto`, filtrados y validados desde `resolveContact()`. */
export function getHomeContactChannels(
  source: ContactSource = contactSource,
): readonly HomeContactChannel[] {
  return resolveContact(source).map((entry) => {
    const copy = CONTACT_CHANNEL_COPY[entry.key]
    return {
      ...entry,
      subtitle: copy.subtitle,
      description: copy.description,
      displayTarget: formatContactDisplayTarget(entry),
    }
  })
}

/**
 * Datos estrictamente confirmados para la ficha de `#sobre-mi`.
 * No agrega universidad, año de cursada, ciudad, clientes ni experiencia no
 * confirmada por Emilio (regla 6 de `AGENTS.md` y `docs/decisions/D013-demo-content.md`).
 */
export function getConfirmedProfileFacts(
  hasPlaceholders: boolean,
): readonly ConfirmedProfileFact[] {
  return [
    { label: 'Nombre', value: siteOwner },
    { label: 'Carrera', value: 'Ingeniería en Sistemas (en curso)' },
    { label: 'Audiencia', value: 'RR. HH. y equipos de desarrollo' },
    {
      label: 'Estado editorial',
      value: hasPlaceholders
        ? 'Prototipo con textos de ejemplo identificados'
        : 'Contenido confirmado',
    },
  ]
}

/** Indica si la home incluye actualmente algún bloque o proyecto de prototipo. */
export function hasPrototypeContent(
  content: PrototypeHomeContent = prototypeHomeContent,
  projects: readonly FeaturedProjectItem[] = getFeaturedProjects(),
): boolean {
  return (
    content.placeholderBanner.isPlaceholder ||
    content.sections.some((section) => section.isPlaceholder) ||
    content.bands.some((band) => band.isPlaceholder) ||
    projects.some((project) => project.isPlaceholder)
  )
}

export { HOME_SECTION_IDS }
export type { HomeSectionId }
