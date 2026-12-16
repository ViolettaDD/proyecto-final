// Carril B. El administrador descarga el comprobante electrónico de una solicitud aprobada (o en curso,
// atrasada o finalizada), el mismo PDF que ve el estudiante (spec 02b CA-5c; spec 03 §7).
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icono } from '../../components/Icono'
import { armarComprobante } from '../reservas/comprobanteDatos'
import { descargarComprobante } from '../reservas/comprobantePdf'
import { idiomaDe } from './formato'
import type { SolicitudAdmin } from './solicitudes'
import estilos from './Solicitudes.module.css'

export function BotonComprobante({ solicitud: s }: { solicitud: SolicitudAdmin }) {
  const { t, i18n } = useTranslation(['reservas', 'common'])
  const [estado, setEstado] = useState<'listo' | 'generando' | 'error'>('listo')

  const descargar = async () => {
    if (estado === 'generando') return
    setEstado('generando')
    try {
      const datos = armarComprobante(t, idiomaDe(i18n.language), { ...s, articulos: s.items }, {
        nombre: s.full_name ?? '',
        correo: s.email,
      })
      await descargarComprobante(datos)
      setEstado('listo')
    } catch {
      setEstado('error')
    }
  }

  return (
    <>
      <button
        type="button"
        className={estilos.botonComprobante}
        aria-busy={estado === 'generando' || undefined}
        aria-describedby={estado === 'error' ? 'comprobante-error' : undefined}
        onClick={() => void descargar()}
      >
        <Icono nombre="description" />
        <span>{t('reservas:comprobante.titulo')}</span>
        <Icono nombre="download" />
      </button>
      {estado === 'error' && (
        <p id="comprobante-error" className={estilos.error} role="alert">
          {t('reservas:comprobante.error')}
        </p>
      )}
    </>
  )
}
