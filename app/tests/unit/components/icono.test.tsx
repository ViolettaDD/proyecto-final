// Ícono compartido con los trazos de Material Symbols Outlined (DESIGN.md §7).
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Icono } from '../../../src/components/Icono'
import { RELLENOS, TRAZOS } from '../../../src/components/iconos-trazos'

const svgDe = (contenedor: HTMLElement) => contenedor.querySelector('svg')!
const trazoDe = (contenedor: HTMLElement) => contenedor.querySelector('path')?.getAttribute('d')

describe('Icono', () => {
  it('dibuja el trazo de Material con su viewBox, el tamaño pedido y el color del texto', () => {
    const { container } = render(<Icono nombre="shopping_cart" tamano={32} />)
    const svg = svgDe(container)
    expect(svg).toHaveAttribute('viewBox', '0 -960 960 960')
    expect(svg).toHaveAttribute('width', '32')
    expect(svg).toHaveAttribute('height', '32')
    expect(svg).toHaveAttribute('fill', 'currentColor')
    expect(trazoDe(container)).toBe(TRAZOS.shopping_cart)
  })

  it('mide 24 por defecto', () => {
    const { container } = render(<Icono nombre="home" />)
    expect(svgDe(container)).toHaveAttribute('width', '24')
  })

  it('queda oculto para el lector de pantalla y fuera del orden de foco', () => {
    const { container } = render(<Icono nombre="home" />)
    expect(svgDe(container)).toHaveAttribute('aria-hidden', 'true')
    expect(svgDe(container)).toHaveAttribute('focusable', 'false')
  })

  it('relleno usa la versión rellena', () => {
    const { container } = render(<Icono nombre="home" relleno />)
    expect(trazoDe(container)).toBe(RELLENOS.home)
    expect(RELLENOS.home).not.toBe(TRAZOS.home)
  })

  it('relleno sin versión rellena usa la normal', () => {
    const { container } = render(<Icono nombre="search" relleno />)
    expect(trazoDe(container)).toBe(TRAZOS.search)
  })

  it('pasa la clase al svg', () => {
    const { container } = render(<Icono nombre="home" className="x" />)
    expect(svgDe(container)).toHaveClass('x')
  })
  it('tiene los íconos de Hoy', () => {
    for (const n of ['input', 'output', 'warning']) expect(TRAZOS).toHaveProperty(n)
  })
})
