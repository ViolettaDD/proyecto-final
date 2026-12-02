// Carril B. Partes comunes del detalle de equipo y de kit: "Volver a Explorar" (la barra de arriba
// es de app/ y no se edita), la franja elegida con "Cambiar fecha" o "Elegir fecha" (D-30), y el
// botón principal "Agregar al carrito" con su motivo y el aviso de 4 s.
import { useCallback, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { agregarAlCarrito, type ArticuloParaCarrito } from './carrito'
import { conFranja, leerFranja, type Franja } from './fechaUrl'
import { formatearFranja, idiomaDe } from './formato'
import { Aviso } from './Aviso'
import { IconoCalendario } from './Iconos'
import { SelectorFecha } from './SelectorFecha'
import estilos from './MarcoDetalle.module.css'

/** Franja de la URL y cómo cambiarla sin perder los demás parámetros. */
export function useFranjaUrl(): [Franja | null, (f: Franja) => void] {
  const [params, setParams] = useSearchParams()
  const franja = leerFranja(params)
  const cambiar = useCallback(
    (f: Franja) => {
      setParams(
        (previos) => {
          const nuevos = new URLSearchParams(previos)
          nuevos.set('inicio', f.inicio.toISOString())
          nuevos.set('fin', f.fin.toISOString())
          return nuevos
        },
        { replace: true },
      )
    },
    [setParams],
  )
  return [franja, cambiar]
}

export function EnlaceVolver({ franja }: { franja: Franja | null }) {
  const { t } = useTranslation('catalogo')
  return (
    <Link className={estilos.volver} to={conFranja('/explorar', franja)}>
      <span aria-hidden="true">←</span> {t('detalle.volver')}
    </Link>
  )
}

export function FranjaDetalle({
  franja,
  onCambiar,
  fueraDeHorario = false,
}: {
  franja: Franja | null
  onCambiar: (f: Franja) => void
  fueraDeHorario?: boolean
}) {
  const { t, i18n } = useTranslation('catalogo')
  const [abierto, setAbierto] = useState(false)
  return (
    <div className={estilos.franja}>
      <div className={estilos.filaFranja}>
        {franja && (
          <p className={`numeros ${estilos.textoFranja}`}>
            <IconoCalendario tamano={20} />
            <span>{formatearFranja(franja, idiomaDe(i18n.resolvedLanguage), t)}</span>
          </p>
        )}
        <Boton variante={franja ? 'texto' : 'secundario'} aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
          {franja ? t('fecha.cambiar') : t('detalle.elegirFecha')}
        </Boton>
      </div>
      {abierto && (
        <SelectorFecha
          franja={franja}
          fueraDeHorario={fueraDeHorario}
          textoBoton={t('fecha.aplicar')}
          onElegir={(f) => {
            onCambiar(f)
            setAbierto(false)
          }}
        />
      )}
    </div>
  )
}

/** Botón principal "Agregar al carrito". Si no se puede, dice por qué (DESIGN.md §7). */
export function BotonAgregar({ articulo, motivo }: { articulo: ArticuloParaCarrito | null; motivo: string | null }) {
  const { t } = useTranslation('catalogo')
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState(false)
  const [error, setError] = useState(false)
  const cerrarAviso = useCallback(() => setAviso(false), [])

  const agregar = async () => {
    if (!articulo) return
    setEnviando(true)
    setError(false)
    try {
      await agregarAlCarrito(articulo)
      setAviso(true)
    } catch {
      setError(true)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className={estilos.agregar}>
      {error && (
        <p className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t('detalle.errorCarrito')}
        </p>
      )}
      <Boton
        ancho
        disabled={!articulo || motivo !== null}
        motivoDesactivado={motivo ?? undefined}
        cargando={enviando}
        textoCargando={t('detalle.agregando')}
        onClick={() => void agregar()}
      >
        {t('detalle.agregar')}
      </Boton>
      {aviso && <Aviso mensaje={t('detalle.agregado')} onCerrar={cerrarAviso} />}
    </div>
  )
}

export function Cabecera({ nombre, estado, children }: { nombre: string; estado: ReactNode; children?: ReactNode }) {
  return (
    <header className={estilos.cabecera}>
      <h1 className={estilos.nombre}>{nombre}</h1>
      {estado}
      {children}
    </header>
  )
}
