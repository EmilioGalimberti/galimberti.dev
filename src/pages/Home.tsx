/**
 * Home mínima del scaffold (F001).
 *
 * Solo datos confirmados en docs/PROJECT_OVERVIEW.md: nombre y formación.
 * El texto visible deja claro que el sitio está en construcción; el sistema
 * visual llega con F003, el router con F004 y el contenido con sus features.
 * No se inventa biografía, métricas ni enlaces.
 */
export function Home() {
  return (
    <main className="page">
      <h1 className="name">Emilio Andrés Galimberti</h1>
      <p className="role">Estudiante de Ingeniería en Sistemas</p>
      <p className="scaffold-note">
        Sitio en construcción: todavía no están el diseño definitivo, la navegación ni el
        contenido. Esta página solo confirma que la aplicación funciona.
      </p>
    </main>
  )
}
