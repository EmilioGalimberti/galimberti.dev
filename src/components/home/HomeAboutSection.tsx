import type { ConfirmedProfileFact } from '../../lib/home-sections'
import type { HomeSectionFixture } from '../../lib/prototype-content'
import { HomeSectionShell } from './HomeSectionShell'

/**
 * Sección `#sobre-mi` de la home (F021).
 *
 * Separa de forma transparente los datos confirmados de Emilio (ficha sobria en
 * el carril izquierdo: nombre, carrera, propósito del sitio y estado editorial)
 * de los párrafos de prototipo orientados a RR. HH. (columna principal), sin
 * inventar años de cursada, experiencia laboral ni métricas.
 */
export type HomeAboutSectionProps = {
  section: HomeSectionFixture
  facts: readonly ConfirmedProfileFact[]
}

export function HomeAboutSection({ section, facts }: HomeAboutSectionProps) {
  const aside = (
    <div className="flex flex-col gap-3 border-t border-line/70 pt-4">
      <p className="m-0 font-mono text-xs tracking-label text-ink-faint">Datos confirmados</p>
      <dl
        data-confirmed-profile-facts
        className="m-0 flex flex-col divide-y divide-line/60 border-y border-line/60"
      >
        {facts.map((fact) => (
          <div key={fact.label} className="flex min-w-0 flex-col gap-1 py-3">
            <dt className="break-words font-mono text-xs tracking-label text-ink-faint">
              {fact.label}
            </dt>
            <dd className="m-0 break-words text-sm text-ink">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )

  return (
    <HomeSectionShell section={section} aside={aside}>
      {section.isPlaceholder ? (
        <p className="m-0 max-w-(--measure-prose) break-words border-l-2 border-line-strong pl-4 text-sm leading-relaxed text-ink-faint">
          Nota de prototipo: esta presentación sirve para validar el tono y la lectura; será
          reemplazada por la biografía definitiva confirmada por Emilio antes del lanzamiento.
        </p>
      ) : null}
    </HomeSectionShell>
  )
}
