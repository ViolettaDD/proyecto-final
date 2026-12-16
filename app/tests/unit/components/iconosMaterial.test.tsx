// Los íconos de los carriles y el menú usan los trazos de Material (equivalencias del cambio de íconos).
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactElement } from 'react'
import '../../../src/i18n'
import { RELLENOS, TRAZOS } from '../../../src/components/iconos-trazos'
import { MenuInferior } from '../../../src/components/MenuInferior'
import {
  IconoArticulo,
  IconoBuscar,
  IconoCalendario,
  IconoCheck,
  IconoEquis,
  IconoFlecha,
  type TipoIcono,
} from '../../../src/features/catalogo/Iconos'
import { Icono as IconoReservas, type NombreIcono } from '../../../src/features/reservas/Iconos'

const trazo = (el: ReactElement) => render(el).container.querySelector('path')?.getAttribute('d')

describe('catalogo/Iconos', () => {
  it.each([
    ['calendario', <IconoCalendario />, TRAZOS.calendar_month],
    ['flecha cerrada', <IconoFlecha />, TRAZOS.chevron_right],
    ['flecha abierta', <IconoFlecha abierta />, TRAZOS.expand_less],
    ['buscar', <IconoBuscar />, TRAZOS.search],
    ['equis', <IconoEquis />, TRAZOS.close],
    ['check', <IconoCheck />, TRAZOS.check],
  ])('%s', (_, el, esperado) => expect(trazo(el)).toBe(esperado))

  const categorias: [TipoIcono, string][] = [
    ['camara', TRAZOS.photo_camera],
    ['luz', TRAZOS.lightbulb],
    ['microfono', TRAZOS.mic],
    ['tripode', TRAZOS.videocam],
    ['caja', TRAZOS.inventory_2],
    ['kit', TRAZOS.home_repair_service],
    ['espacio', TRAZOS.meeting_room],
  ]
  it.each(categorias)('categoría %s', (tipo, esperado) => expect(trazo(<IconoArticulo tipo={tipo} />)).toBe(esperado))
})

describe('reservas/Iconos', () => {
  const nombres: [NombreIcono, string][] = [
    ['carrito', TRAZOS.shopping_cart],
    ['campana', TRAZOS.notifications],
    ['basurero', TRAZOS.delete],
    ['info', TRAZOS.info],
    ['reloj', TRAZOS.hourglass_empty],
    ['codigo', TRAZOS.description],
    ['descargar', TRAZOS.download],
  ]
  it.each(nombres)('%s', (nombre, esperado) => expect(trazo(<IconoReservas nombre={nombre} />)).toBe(esperado))
})

describe('MenuInferior', () => {
  const items = [
    { ruta: '/', claveTexto: 'common:nav.inicio' },
    { ruta: '/explorar', claveTexto: 'common:nav.explorar' },
    { ruta: '/reservas', claveTexto: 'common:nav.reservas' },
    { ruta: '/otra', claveTexto: 'common:nav.desconocida' },
  ]
  const trazoDe = (nombre: string) => screen.getByRole('link', { name: nombre }).querySelector('path')?.getAttribute('d')

  it('usa el ícono de Material de cada ítem; el activo va relleno y uno sin ícono propio usa la lista', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <MenuInferior items={items} />
      </MemoryRouter>,
    )
    expect(trazoDe('Inicio')).toBe(RELLENOS.home)
    expect(trazoDe('Explorar')).toBe(TRAZOS.search)
    expect(trazoDe('Reservas')).toBe(TRAZOS.calendar_month)
    expect(screen.getAllByRole('link')[3]?.querySelector('path')?.getAttribute('d')).toBe(TRAZOS.list)
  })

  it('con el atajo Kits puesto, Explorar cede el resaltado y no va relleno', () => {
    render(
      <MemoryRouter initialEntries={['/explorar?tipo=kit']}>
        <MenuInferior
          items={[
            { ruta: '/', claveTexto: 'common:nav.inicio' },
            { ruta: '/explorar', claveTexto: 'common:nav.explorar' },
            { ruta: '/explorar', claveTexto: 'common:nav.kits', destino: '/explorar?tipo=kit', tipo: 'kit' },
          ]}
        />
      </MemoryRouter>,
    )
    expect(trazoDe('Explorar')).toBe(TRAZOS.search)
    expect(trazoDe('Kits')).toBe(TRAZOS.stacks)
    expect(trazoDe('Inicio')).toBe(TRAZOS.home)
  })

  it('Solicitudes usa el documento, relleno cuando está activo', () => {
    render(
      <MemoryRouter initialEntries={['/admin/solicitudes']}>
        <MenuInferior items={[{ ruta: '/admin/solicitudes', claveTexto: 'common:nav.solicitudes' }]} />
      </MemoryRouter>,
    )
    expect(trazoDe('Solicitudes')).toBe(RELLENOS.description)
  })

  it('el activo sin versión rellena usa la normal', () => {
    render(
      <MemoryRouter initialEntries={['/explorar']}>
        <MenuInferior items={items} />
      </MemoryRouter>,
    )
    expect(trazoDe('Explorar')).toBe(TRAZOS.search)
    expect(trazoDe('Inicio')).toBe(TRAZOS.home)
  })
})
