import type { HomeContactChannel } from '../../lib/home-sections'
import type { HomeSectionFixture } from '../../lib/prototype-content'
import { HomeSectionShell } from './HomeSectionShell'

/**
 * Sección `#contacto` de la home (F021).
 *
 * Reutiliza exactamente la configuración validada de `src/data/contact.ts` vía
 * `getHomeContactChannels()`: nunca muestra formularios (fuera del MVP), ni
 * campos vacíos, ni correos o perfiles ficticios. Cada canal ofrece un área de
 * interacción cómoda y un destino explícito para RR. HH.
 */
export type HomeContactSectionProps = {
  section: HomeSectionFixture
  channels: readonly HomeContactChannel[]
}

export function HomeContactSection({ section, channels }: HomeContactSectionProps) {
  const aside = (
    <div className="flex flex-col gap-2 border-t border-line/70 pt-4 text-sm text-ink-muted">
      <p className="m-0 font-mono text-xs tracking-label text-ink-faint">Canales verificados</p>
      <p className="m-0 max-w-[30ch] leading-relaxed">
        Sin formularios intermedios: cada enlace abre un canal real y confirmado del perfil.
      </p>
    </div>
  )

  return (
    <HomeSectionShell section={section} aside={aside}>
      {channels.length > 0 ? (
        <ul
          data-home-contact-list
          className="m-0 list-none divide-y divide-line border-y border-line p-0"
        >
          {channels.map((channel) => (
            <li key={channel.key} className="m-0">
              <a
                href={channel.href}
                data-home-contact={channel.key}
                className="group flex min-h-16 min-w-0 flex-col justify-between gap-2 rounded-(--radius-sm) px-0 py-4 text-ink no-underline touch-manipulation transition-[background-color,color] duration-(--duration-fast) ease-(--ease-out) hover:bg-surface/85 sm:-mx-3 sm:flex-row sm:items-center sm:gap-6 sm:px-3"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="text-base font-medium text-ink transition-[color] duration-(--duration-fast) ease-(--ease-out) group-hover:text-brand">
                      {channel.label}
                    </span>
                    <span className="break-words font-mono text-xs tracking-label text-ink-faint">
                      {channel.subtitle}
                    </span>
                  </span>
                  <span className="break-words text-sm leading-relaxed text-ink-muted">
                    {channel.description}
                  </span>
                </div>

                <span className="inline-flex max-w-full min-w-0 items-center gap-2 font-mono text-xs tracking-label text-brand transition-[color] duration-(--duration-fast) ease-(--ease-out) group-hover:text-brand-hover sm:shrink-0">
                  <span translate="no" className="break-all sm:break-normal">
                    {channel.displayTarget}
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    width={14}
                    height={14}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <path d="M5 11 11 5m0 0H6.25M11 5v4.75" />
                  </svg>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p data-home-contact-empty className="m-0 border-t border-line pt-4 text-sm text-ink-muted">
          Los canales de contacto confirmados se publicarán en este bloque cuando estén disponibles.
        </p>
      )}
    </HomeSectionShell>
  )
}
