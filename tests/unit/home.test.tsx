import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Home } from '../../src/pages/Home'

describe('Home del scaffold', () => {
  it('muestra nombre y formación como encabezado principal', () => {
    render(<Home />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Emilio Andrés Galimberti')
    expect(screen.getByText('Estudiante de Ingeniería en Sistemas')).toBeVisible()
  })

  it('declara que el sitio sigue en construcción', () => {
    render(<Home />)

    // Desde F004 el `<main>` pertenece al shell: la home solo aporta contenido.
    expect(screen.getByText(/^Sitio en construcción/)).toBeVisible()
  })

  it('no publica enlaces ni contactos inventados', () => {
    const { container } = render(<Home />)

    // Regla 6 de AGENTS.md: sin email, LinkedIn, GitHub o CV ficticios.
    expect(container.querySelector('a')).toBeNull()
    expect(container.textContent).not.toMatch(/mailto:|linkedin\.com|github\.com|\.pdf/i)
  })
})
