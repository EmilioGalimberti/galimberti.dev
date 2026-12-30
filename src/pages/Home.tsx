import { HomeAboutSection } from '../components/home/HomeAboutSection'
import { HomeProjectsSection } from '../components/home/HomeProjectsSection'
import { Hero } from '../components/Hero'
import { Page } from '../components/layout/Page'
import { NarrativeTree } from '../components/tree/NarrativeTree'
import { prototypeHomeContent } from '../data/prototype-home'
import {
  getConfirmedProfileFacts,
  getFeaturedProjects,
  getHomeSectionsMap,
} from '../lib/home-sections'
import type { PrototypeHomeContent } from '../lib/prototype-content'
import { getTree } from '../lib/tree'
import type { ResolvedTree } from '../lib/tree-schema'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Home del portafolio (F007–F009, F016–F021, D024).
 *
 * Recorrido editorial orientado a RR. HH. y equipos:
 * 1. Hero de primer viewport con fotografía LED dot-matrix y campo azul reactivo.
 * 2. `#trayectoria`: el árbol interactivo directamente con su título, dejando que
 *    la metáfora visual hable por sí misma sin sobre-explicaciones.
 * 3. `#proyectos`: acceso directo a los casos de estudio (`fruto`) sin duplicar
 *    contenido editorial.
 * 4. `#sobre-mi`: presentación clara para RR. HH. junto a ficha de datos
 *    confirmados del perfil.
 * 5. `#contacto`: vive directamente en `SiteFooter` (`<footer id="contacto">`),
 *    concentrando los canales confirmados sin duplicar enlaces al final de la home.
 */
export type HomeProps = {
  content?: PrototypeHomeContent
  tree?: ResolvedTree
}

export function Home({ content = prototypeHomeContent, tree = getTree() }: HomeProps) {
  useDocumentTitle()

  const sections = getHomeSectionsMap(content)
  const featuredProjects = getFeaturedProjects(tree)
  const confirmedFacts = getConfirmedProfileFacts()

  return (
    <>
      <Hero />

      <Page padding="section" className="gap-(--section-gap)">
        <NarrativeTree
          id="trayectoria"
          title={sections.trayectoria.title}
          tree={tree}
          headingLevel={2}
        />

        <HomeProjectsSection section={sections.proyectos} projects={featuredProjects} />

        <HomeAboutSection section={sections['sobre-mi']} facts={confirmedFacts} />
      </Page>
    </>
  )
}
