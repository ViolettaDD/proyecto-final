import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Boton } from '../../../src/components/Boton'
import { Campo } from '../../../src/components/Campo'
import { EtiquetaEstado } from '../../../src/components/EtiquetaEstado'
import { ErrorPantalla, Vacio } from '../../../src/components/EstadosPantalla'
import i18n from '../../../src/i18n'

describe('EtiquetaEstado', () => {
  it('muestra el nombre exacto del estado, no solo color (RN-35)', () => {
    render(<EtiquetaEstado estado="no_retirada" />)
    expect(screen.getByText('No retirada')).toBeInTheDocument()
  })
  it('cambia de idioma completo', async () => {
    await i18n.changeLanguage('en')
    render(<EtiquetaEstado estado="en_espera" />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
    await i18n.changeLanguage('es')
  })
})

describe('Boton', () => {
  it('mientras carga no deja tocar dos veces', async () => {
    const onClick = vi.fn()
    render(
      <Boton cargando onClick={onClick}>
        Continuar solicitud
      </Boton>,
    )
    const boton = screen.getByRole('button', { name: 'Enviando...' })
    expect(boton).toBeDisabled()
    await userEvent.click(boton)
    expect(onClick).not.toHaveBeenCalled()
  })
  it('desactivado explica por qué', () => {
    render(
      <Boton disabled motivoDesactivado="Selecciona una unidad">
        Agregar al carrito
      </Boton>,
    )
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Selecciona una unidad')
  })
})

describe('Campo', () => {
  it('tiene etiqueta y conecta el error', () => {
    render(<Campo etiqueta="Correo institucional" error="Usa tu correo de la USFQ." />)
    const entrada = screen.getByLabelText('Correo institucional')
    expect(entrada).toHaveAttribute('aria-invalid', 'true')
    expect(entrada).toHaveAccessibleDescription(/Usa tu correo de la USFQ\./)
  })
})

describe('Vacío y Error', () => {
  it('vacío tiene frase y botón', async () => {
    const onAccion = vi.fn()
    render(<Vacio mensaje="Todavía no tienes reservas." textoAccion="Explorar equipos" onAccion={onAccion} />)
    await userEvent.click(screen.getByRole('button', { name: 'Explorar equipos' }))
    expect(onAccion).toHaveBeenCalledOnce()
  })
  it('error usa un mensaje sin códigos y permite reintentar', () => {
    render(<ErrorPantalla onReintentar={() => {}} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa tu conexión')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
