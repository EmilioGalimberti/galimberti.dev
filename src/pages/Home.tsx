/**
 * Home mínima del scaffold (F001) sobre el sistema visual de F003.
 *
 * Solo datos confirmados en docs/PROJECT_OVERVIEW.md: nombre y formación.
 * El texto visible deja claro que el sitio está en construcción; el hero llega
 * con F007, la navegación con F004 y F022, y el contenido con sus features.
 * No se inventa biografía, métricas ni enlaces.
 */
export function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-(--page-max) flex-col justify-center px-(--page-gutter) py-(--section-gap)">
      <div className="flex flex-col gap-3">
        <h1 className="max-w-[24ch] text-display font-semibold text-balance">
          Emilio Andrés Galimberti
        </h1>
        <p className="text-lg text-ink-muted">Estudiante de Ingeniería en Sistemas</p>
      </div>

      <p className="mt-(--section-gap) max-w-(--measure-prose) border-l border-line-strong pl-4 font-mono text-xs tracking-label text-ink-faint">
        Sitio en construcción: todavía no están la navegación, el árbol ni los artículos. Esta
        página solo confirma que la aplicación funciona.
      </p>
    </main>
  )
}
