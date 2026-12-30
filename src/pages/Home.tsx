import { Hero } from '../components/Hero'
import { HomeAboutSection } from '../components/home/HomeAboutSection'
import { HomeContactSection } from '../components/home/HomeContactSection'
import { HomeProjectsSection } from '../components/home/HomeProjectsSection'
import { HomeSectionShell } from '../components/home/HomeSectionShell'
import { PrototypeNotice } from '../components/home/PrototypeNotice'
import { Page } from '../components/layout/Page'
import { NarrativeTree } from '../components/tree/NarrativeTree'
import { contactSource } from '../data/contact'
import { prototypeHomeContent } from '../data/prototype-home'
import type { ContactSource } from '../lib/contact'
import {
  getConfirmedProfileFacts,
  getFeaturedProjects,
  getHomeContactChannels,
  getHomeSectionsMap,
  hasPrototypeContent,
} from '../lib/home-sections'
import type { PrototypeHomeContent } from '../lib/prototype-content'
import { getTree } from '../lib/tree'
import type { ResolvedTree } from '../lib/tree-schema'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home del portafolio (F007–F009, F016–F021).
 *
 * Recorrido editorial completo orientado a RR. HH. y equipos:
 * 1. Hero de primer viewport con fotografía LED dot-matrix y campo azul reactivo.
 * 2. Aviso transparente de prototipo (solo mientras haya fixtures activos).
 * 3. `#trayectoria`: introducción al perfil en formato árbol + `NarrativeTree`
 *    (SVG interactivo con GSAP en desktop/tablet y diagrama + lista en mobile).
 * 4. `#proyectos`: acceso directo a los casos de estudio (`fruto`) sin duplicar
 *    contenido editorial.
 * 5. `#sobre-mi`: presentación clara para RR. HH. junto a ficha de datos
 *    estrictamente confirmados.
 * 6. `#contacto`: canales directos validados desde `src/data/contact.ts`, sin
 *    formularios ni enlaces inventados.
 */
export type HomeProps = {
  content?: PrototypeHomeContent
  tree?: ResolvedTree
  contact?: ContactSource
}

export function Home({
  content = prototypeHomeContent,
  tree = getTree(),
  contact = contactSource,
}: HomeProps) {
  useDocumentTitle()

  const sections = getHomeSectionsMap(content)
  const featuredProjects = getFeaturedProjects(tree)
  const contactChannels = getHomeContactChannels(contact)
  const isPrototype = hasPrototypeContent(content, featuredProjects)
  const confirmedFacts = getConfirmedProfileFacts(isPrototype)

  return (
    <>
      <Hero />

      <Page padding="compact" className="gap-10 pb-(--section-gap) sm:gap-12">
        <PrototypeNotice banner={content.placeholderBanner} />

        <div className="flex min-w-0 flex-col gap-(--section-gap)">
          <HomeSectionShell
            section={sections.trayectoria}
            below={<NarrativeTree tree={tree} headingLevel={3} />}
          />

          <HomeProjectsSection section={sections.proyectos} projects={featuredProjects} />

          <HomeAboutSection section={sections['sobre-mi']} facts={confirmedFacts} />

          <HomeContactSection section={sections.contacto} channels={contactChannels} />
        </div>
      </Page>
    </>
  )
}
