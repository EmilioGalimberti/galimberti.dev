import type { ContactSource } from '../lib/contact'

/**
 * Datos de contacto del sitio (F006): única fuente editable.
 *
 * Regla de `docs/CONTENT.md`: los valores desconocidos quedan vacíos, nunca se
 * rellenan con URLs que parezcan reales. El footer lee este objeto y
 * `src/lib/contact.ts` decide qué es mostrable, así que agregar un contacto real
 * es escribir acá y nada más.
 *
 * Estado a 2026-12-12:
 * - `github`: confirmado. Es el dueño del remote `origin` de este repositorio
 *   (https://github.com/EmilioGalimberti/galimberti.dev) y la cuenta existe como
 *   `User` en la API de GitHub, verificado el 2026-12-12.
 * - `email`: pendiente. La casilla de `galimberti.dev` se define en F034.
 * - `linkedin`: pendiente. Llega con F035.
 * - `cv`: pendiente. F035 decide si se publica; si es un PDF del sitio, una ruta
 *   tipo `/cv/emilio-galimberti.pdf` también es válida.
 */
export const contactSource: ContactSource = {
  github: 'https://github.com/EmilioGalimberti',
  email: '',
  linkedin: '',
  cv: '',
}

/** Nombre que firma el copyright del footer. */
export const siteOwner = 'Emilio Andrés Galimberti'
