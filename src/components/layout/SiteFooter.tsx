import { contactSource, siteOwner } from '../../data/contact'
import type { ContactEntry, ContactSource } from '../../lib/contact'
import { resolveContact } from '../../lib/contact'

/**
 * Footer del shell y cierre `#contacto` (F006, F021).
 *
 * `docs/VISUAL_DESIGN.md` le asigna un papel concreto: concentrar el contacto sin
 * duplicar la navegación del header (F022) ni repetir una sección aparte al pie de
 * la home. Por eso lleva el anchor `#contacto` y presenta los canales validados por
 * `resolveContact` con presencia clara, contraste AA y targets cómodos. Un campo
 * vacío, mal escrito o de plantilla no genera enlace; nunca `href=""` ni perfiles
 * inventados.
 */
type SiteFooterProps = {
  /** Permite probar el pie con otras configuraciones sin tocar el estado global. */
  source?: ContactSource
  year?: number
}

// Sin `transition-colors`: esa utilidad de Tailwind v4 también anima
// outline-color, y un anillo de foco que aparece de a poco no es confirmación
// inmediata (docs/ACCESSIBILITY.md).
const linkClass =
  'group inline-flex min-h-11 max-w-full items-center gap-2 rounded-(--radius-sm) border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink no-underline touch-manipulation transition-[border-color,background-color,color] duration-(--duration-fast) ease-(--ease-out) hover:border-brand hover:bg-raised hover:text-brand-hover'

function ContactLink({ entry }: { entry: ContactEntry }) {
  // Sin `target`: el enlace se abre en la misma pestaña y el usuario decide. Tampoco
  // hace falta `rel="noopener"` sin ventana nueva; mejor no cargar atributos vacíos.
  return (
    <a href={entry.href} className={linkClass} data-contact={entry.key}>
      <span>{entry.label}</span>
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
        className="shrink-0 text-brand transition-[color] duration-(--duration-fast) ease-(--ease-out) group-hover:text-brand-hover"
      >
        <path d="M5 11 11 5m0 0H6.25M11 5v4.75" />
      </svg>
    </a>
  )
}

export function SiteFooter({ source, year }: SiteFooterProps) {
  const entries = resolveContact(source ?? contactSource)
  const currentYear = year ?? new Date().getFullYear()
  const hasContacts = entries.length > 0

  return (
    <footer
      id="contacto"
      className="mx-auto w-full max-w-(--page-max) scroll-mt-8 px-(--page-gutter) pb-8 sm:scroll-mt-10 sm:pb-10"
    >
      <div
        className={
          hasContacts ? 'border-t border-line pt-12 sm:pt-16' : 'border-t border-line pt-8'
        }
      >
        {hasContacts ? (
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-12">
            <div className="flex min-w-0 flex-col gap-2 lg:col-span-4">
              <span className="font-mono text-xs tracking-label text-ink-faint">Contacto</span>
            </div>

            <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
              <div className="flex max-w-(--measure-prose) min-w-0 flex-col gap-2">
                <h2
                  id="contacto-heading"
                  className="m-0 break-words text-xl font-medium tracking-tight text-balance text-ink sm:text-2xl"
                >
                  Canales directos
                </h2>
                <p className="m-0 break-words text-sm leading-relaxed text-ink-muted sm:text-base">
                  Para oportunidades laborales, proyectos o consultas sobre mi perfil.
                </p>
              </div>

              <nav aria-label="Contacto" className="flex min-w-0 flex-wrap items-center gap-3">
                {entries.map((entry) => (
                  <ContactLink key={entry.key} entry={entry} />
                ))}
              </nav>
            </div>
          </div>
        ) : null}

        <div
          className={
            hasContacts
              ? 'mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line/60 pt-6'
              : 'flex flex-wrap items-center justify-between gap-x-6 gap-y-2'
          }
        >
          <p className="m-0 font-mono text-xs tracking-label text-ink-faint">
            © {currentYear} {siteOwner}
          </p>
        </div>
      </div>
    </footer>
  )
}
