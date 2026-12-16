// Spec 01 §5 (cierre por inactividad), H-2, CA-9 [PROVISIONAL P-07, P-33].
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import {
  CLAVE_ULTIMA_ACTIVIDAD,
  LIMITE_INACTIVIDAD_MS,
  inactivo,
  ultimaActividad,
  useCierrePorInactividad,
} from '../../../src/features/acceso/inactividad'

const MIN = 60_000
const INICIO = new Date('2026-12-16T15:00:00Z').getTime()

describe('cálculo puro', () => {
  it('la última actividad es la más reciente entre lo guardado y el inicio de sesión', () => {
    expect(ultimaActividad(String(INICIO), new Date(INICIO - 5 * MIN).toISOString())).toBe(INICIO)
    expect(ultimaActividad(String(INICIO - 90 * MIN), new Date(INICIO).toISOString())).toBe(INICIO)
    expect(ultimaActividad(null, null)).toBeNull()
    expect(ultimaActividad('basura', undefined)).toBeNull()
  })

  it('se cierra a los 60 min justos, no antes', () => {
    expect(LIMITE_INACTIVIDAD_MS).toBe(60 * MIN)
    expect(inactivo(INICIO, INICIO + 59 * MIN)).toBe(false)
    expect(inactivo(INICIO, INICIO + 60 * MIN)).toBe(true)
    expect(inactivo(null, INICIO + 600 * MIN)).toBe(false)
  })
})

describe('useCierrePorInactividad', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(INICIO)
    localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const montar = (inicioSesion: string | null = new Date(INICIO).toISOString(), activa = true) => {
    const alCerrar = vi.fn().mockResolvedValue(undefined)
    const hook = renderHook((p: { activa: boolean }) => useCierrePorInactividad({ activa: p.activa, inicioSesion, alCerrar }), {
      initialProps: { activa },
    })
    return { alCerrar, ...hook }
  }

  it('a los 59 min sigue y a los 60 cierra (CA-9)', () => {
    const { alCerrar } = montar()
    act(() => vi.advanceTimersByTime(59 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1 * MIN))
    expect(alCerrar).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(10 * MIN))
    expect(alCerrar).toHaveBeenCalledTimes(1)
  })

  it('tocar o escribir cuenta como actividad', () => {
    const { alCerrar } = montar()
    act(() => vi.advanceTimersByTime(50 * MIN))
    act(() => window.dispatchEvent(new Event('keydown')))
    act(() => vi.advanceTimersByTime(50 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(11 * MIN))
    expect(alCerrar).toHaveBeenCalledTimes(1)
  })

  it('la actividad en otra pestaña mantiene la sesión abierta', () => {
    const { alCerrar } = montar()
    act(() => vi.advanceTimersByTime(55 * MIN))
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now()))
    act(() => vi.advanceTimersByTime(30 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
  })

  it('volver a la pestaña después de más de 1 h cierra en vez de contar como actividad', () => {
    const { alCerrar } = montar()
    // Con la pestaña oculta el navegador puede frenar los intervalos: se simula moviendo solo el reloj.
    vi.setSystemTime(INICIO + 2 * 60 * MIN)
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(alCerrar).toHaveBeenCalledTimes(1)
  })

  it('un inicio de sesión nuevo no se cierra por una marca vieja de otra sesión', () => {
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(INICIO - 5 * 60 * MIN))
    const { alCerrar } = montar(new Date(INICIO).toISOString())
    act(() => vi.advanceTimersByTime(30 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
  })

  it('una sesión guardada que lleva más de 1 h sin uso se cierra al abrir la página', () => {
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(INICIO - 2 * 60 * MIN))
    const { alCerrar } = montar(new Date(INICIO - 3 * 60 * MIN).toISOString())
    expect(alCerrar).toHaveBeenCalledTimes(1)
  })

  it('sin localStorage la actividad en esta pestaña igual mantiene la sesión', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    const { alCerrar } = montar()
    for (let i = 0; i < 3; i++) {
      act(() => vi.advanceTimersByTime(50 * MIN))
      act(() => window.dispatchEvent(new Event('pointerdown')))
    }
    expect(alCerrar).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(60 * MIN))
    expect(alCerrar).toHaveBeenCalledTimes(1)
    getItem.mockRestore()
    setItem.mockRestore()
  })

  it('al cerrar la sesión o desmontar ya no revisa', () => {
    const { alCerrar, rerender, unmount } = montar()
    rerender({ activa: false })
    act(() => vi.advanceTimersByTime(120 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
    unmount()
    act(() => vi.advanceTimersByTime(120 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
  })

  it('sin sesión no hace nada', () => {
    const { alCerrar } = montar(null, false)
    act(() => vi.advanceTimersByTime(120 * MIN))
    expect(alCerrar).not.toHaveBeenCalled()
  })
})
