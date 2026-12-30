import type { PrototypeHomeContent } from '../../lib/prototype-content'

/**
 * Aviso visible de contenido de prototipo (F021, D013).
 *
 * Lee directamente `prototypeHomeContent.placeholderBanner`. Cuando el release
 * reemplace todos los fixtures por contenido real (`isPlaceholder: false`), no
 * se renderiza y no requiere tocar la plantilla de la home.
 */
export type PrototypeNoticeProps = {
  banner: PrototypeHomeContent['placeholderBanner']
}

export function PrototypeNotice({ banner }: PrototypeNoticeProps) {
  if (!banner.isPlaceholder || !banner.message.trim()) return null

  return (
    <aside
      data-prototype-notice
      aria-label={banner.label}
      className="border border-line border-l-2 border-l-brand bg-surface/75 px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-4">
        <p className="m-0 max-w-full min-w-0 break-words font-mono text-xs tracking-label text-brand sm:shrink-0">
          {banner.label}
        </p>
        <p className="m-0 max-w-(--measure-prose) min-w-0 break-words text-sm leading-relaxed text-ink-muted">
          {banner.message}
        </p>
      </div>
    </aside>
  )
}
