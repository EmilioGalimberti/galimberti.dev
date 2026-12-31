import { contactSource, siteOwner } from '../../data/contact'
import type { ContactEntry, ContactSource } from '../../lib/contact'
import { resolveContact } from '../../lib/contact'

/**
 * Footer del shell (F006) y destino `#contacto` (F021): contacto y copyright, data-driven.
 *
 * `docs/VISUAL_DESIGN.md` le asigna un papel concreto: concentrar el contacto sin
 * duplicar la navegación del header (F022) ni repetir una sección de contacto aparte
 * en la home. Por eso lleva `id="contacto"` y solo muestra lo que `resolveContact`
 * valida. Un campo vacío, mal escrito o de plantilla no genera enlace; nunca
 * `href=""` ni perfiles inventados.
 */
type SiteFooterProps = {
  /** Permite probar el pie con otras configuraciones sin tocar el estado global. */
  source?: ContactSource
  year?: number
}

// Sin `transition-colors`: esa utilidad de Tailwind v4 también anima
// outline-color, y un anillo de foco que aparece de a poco no es confirmación
// inmediata (docs/ACCESSIBILITY.md). El color del enlace sí transiciona, por la
// regla de `a` en base.css.
const linkClass =
  'inline-flex min-h-11 items-center font-mono text-xs tracking-label text-ink-faint no-underline hover:text-brand'

function ContactLink({ entry }: { entry: ContactEntry }) {
  // Sin `target`: el enlace se abre en la misma pestaña y el usuario decide. Tampoco
  // hace falta `rel="noopener"` sin ventana nueva; mejor no cargar atributos vacíos.
  return (
    <a href={entry.href} className={linkClass} data-contact={entry.key}>
      {entry.label}
    </a>
  )
}

export function SiteFooter({ source, year }: SiteFooterProps) {
  const entries = resolveContact(source ?? contactSource)
  const currentYear = year ?? new Date().getFullYear()

  return (
    <footer
      id="contacto"
      className="mx-auto w-full max-w-(--page-max) scroll-mt-8 border-t border-line px-(--page-gutter) py-8 sm:scroll-mt-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="font-mono text-xs tracking-label text-ink-faint">
          © {currentYear} {siteOwner}
        </p>

        {entries.length > 0 && (
          <nav aria-label="Contacto" className="flex flex-wrap items-center gap-x-6">
            {entries.map((entry) => (
              <ContactLink key={entry.key} entry={entry} />
            ))}
          </nav>
        )}
      </div>
    </footer>
  )
}
