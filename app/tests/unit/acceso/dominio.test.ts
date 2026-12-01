import { describe, expect, it } from 'vitest'
import { DOMINIOS_POR_DEFECTO, esCorreoInstitucional, leerDominios, normalizarCorreo } from '../../../src/features/acceso/dominio'

const dominios = ['usfq.edu.ec', 'estud.usfq.edu.ec']

describe('normalizarCorreo', () => {
  it('quita espacios y pasa a minúsculas', () => {
    expect(normalizarCorreo('  Ana.Perez@USFQ.edu.ec ')).toBe('ana.perez@usfq.edu.ec')
  })
})

describe('esCorreoInstitucional (RN-01, P-30)', () => {
  it('acepta los dominios configurados, sin importar mayúsculas', () => {
    expect(esCorreoInstitucional('ana@usfq.edu.ec', dominios)).toBe(true)
    expect(esCorreoInstitucional(' ANA@Estud.USFQ.edu.ec', dominios)).toBe(true)
  })
  it('rechaza correos personales', () => {
    expect(esCorreoInstitucional('ana@gmail.com', dominios)).toBe(false)
    expect(esCorreoInstitucional('ana@outlook.com', dominios)).toBe(false)
  })
  it('rechaza subdominios no listados y dominios que solo terminan igual', () => {
    expect(esCorreoInstitucional('ana@otro.usfq.edu.ec', dominios)).toBe(false)
    expect(esCorreoInstitucional('ana@falsousfq.edu.ec', dominios)).toBe(false)
  })
  it('rechaza texto que no es un correo', () => {
    expect(esCorreoInstitucional('', dominios)).toBe(false)
    expect(esCorreoInstitucional('usfq.edu.ec', dominios)).toBe(false)
    expect(esCorreoInstitucional('a b@usfq.edu.ec', dominios)).toBe(false)
    expect(esCorreoInstitucional('a@b@usfq.edu.ec', dominios)).toBe(false)
  })
})

describe('leerDominios', () => {
  it('lee una lista separada por comas', () => {
    expect(leerDominios(' USFQ.edu.ec, estud.usfq.edu.ec ,')).toEqual(['usfq.edu.ec', 'estud.usfq.edu.ec'])
  })
  it('sin variable usa los dominios provisionales', () => {
    expect(leerDominios(undefined)).toEqual(DOMINIOS_POR_DEFECTO)
    expect(leerDominios('  ')).toEqual(DOMINIOS_POR_DEFECTO)
  })
})
