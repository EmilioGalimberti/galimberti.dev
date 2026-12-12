import type { ContactSource } from '../lib/contact'

/**
 * Datos de contacto del sitio (F006): única fuente editable.
 *
 * Regla de `docs/CONTENT.md`: los valores desconocidos quedan vacíos, nunca se
 * rellenan con URLs que parezcan reales. El footer lee este objeto y
 * `src/lib/contact.ts` decide qué es mostrable, así que agregar un contacto real
 * es escribir acá y nada más.
 *
 * Si un campo escrito acá no aparece en el footer, `npm run check` falla y dice por
 * qué (`describeContactIssues`): un valor mal formado no se descarta en silencio.
 *
 * Estado a 2026-12-12:
 * - `github`: confirmado. Es el dueño del remote `origin` de este repositorio y la
 *   cuenta existe como `User` en la API de GitHub (verificado 2026-12-12).
 * - `linkedin`: aportado por Emilio. LinkedIn responde 999 a clientes anónimos, así
 *   que no es verificable desde un script; el handle lo afirma el dueño.
 * - `cv`: aportado por Emilio, servido por Google Drive. Verificado público el
 *   2026-12-12 (HTTP 200, título `CVEmilioGalimbertiEspañol.pdf`). Se puede dejar el
 *   enlace sin protocolo o con `?usp=sharing`: la capa de contacto lo normaliza.
 * - `email`: pendiente. La casilla de `galimberti.dev` se define en F034.
 */
export const contactSource: ContactSource = {
  github: 'https://github.com/EmilioGalimberti',
  email: '',
  linkedin: 'www.linkedin.com/in/emiliogalimberti',
  cv: 'https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view?usp=sharing',
}

/** Nombre que firma el copyright del footer. */
export const siteOwner = 'Emilio Andrés Galimberti'
