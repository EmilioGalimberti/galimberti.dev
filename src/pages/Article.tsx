import { Link, useParams } from 'react-router'
import { articlePathFromParams, paths } from '../app/paths'
import { Page } from '../components/layout/Page'
import { useDocumentTitle } from '../lib/use-document-title'

/**
 * Ruta de artículo (F004): existe, recibe su slug y todavía no tiene contenido.
 *
 * El frontmatter y el loader MDX son F011; el prerender y el alta de slugs, F012;
 * el layout de lectura con columna visual, F013. Acá solo está el shell: la ruta
 * está declarada, es navegable y refrescable. No se escribe ningún artículo de
 * relleno (regla 6 de AGENTS.md: cero contenido inventado) y los IDs internos de
 * las features no se muestran al visitante.
 */
export function Article() {
  const { slug } = useParams<'slug'>()
  useDocumentTitle('Artículo')

  return (
    <Page>
      <p className="break-words font-mono text-xs tracking-label text-ink-faint">
        {articlePathFromParams(slug)}
      </p>
      <h1 className="max-w-[30ch] break-words text-3xl font-semibold text-balance">{slug}</h1>

      <p className="max-w-(--measure-prose) border-l border-line-strong pl-4 font-mono text-xs tracking-label text-ink-faint">
        Esta ruta todavía no carga contenido: el pipeline de artículos y su layout de lectura llegan
        más adelante.
      </p>

      <Link to={paths.home} className="mt-4 text-base">
        Volver a la home
      </Link>
    </Page>
  )
}
