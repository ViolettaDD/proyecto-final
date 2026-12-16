// La barra de arriba lleva el logotipo; el lector de pantalla lee el nombre de la app.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import '../../../src/i18n'
import { BarraSuperior } from '../../../src/components/BarraSuperior'

describe('BarraSuperior', () => {
  it('muestra el logotipo con el nombre de la app como texto alternativo', () => {
    render(
      <MemoryRouter>
        <BarraSuperior titulo="USFQ Reserva COCOA" />
      </MemoryRouter>,
    )
    const logo = screen.getByRole('img', { name: 'USFQ Reserva COCOA' })
    expect(logo.getAttribute('src')).toMatch(/logotipo/)
  })
})
