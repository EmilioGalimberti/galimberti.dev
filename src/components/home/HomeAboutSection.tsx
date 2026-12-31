import type { ConfirmedProfileFact } from '../../lib/home-sections'
import type { HomeSectionFixture } from '../../lib/prototype-content'
import { HomeSectionShell } from './HomeSectionShell'

/**
 * Sección `#sobre-mi` de la home (F021, D024).
 *
 * Presenta el perfil de Emilio orientado a RR. HH. y equipos junto a una ficha
 * sobria con los datos confirmados en el carril izquierdo, sin notas de
 * prototipo ni afirmaciones no verificadas.
 */
export type HomeAboutSectionProps = {
  section: HomeSectionFixture
  facts: readonly ConfirmedProfileFact[]
}

export function HomeAboutSection({ section, facts }: HomeAboutSectionProps) {
  const aside = (
    <div className="flex flex-col gap-3 border-t border-line/70 pt-4">
      <p className="m-0 font-mono text-xs tracking-label text-ink-faint">Perfil en síntesis</p>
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

  return <HomeSectionShell section={section} aside={aside} />
}
