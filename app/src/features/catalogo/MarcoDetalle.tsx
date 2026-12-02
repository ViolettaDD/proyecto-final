// Carril B. Partes comunes del detalle de equipo y de kit: "Volver a Explorar" (la barra de arriba
// es de app/ y no se edita), la franja elegida con "Cambiar fecha" o "Elegir fecha" (D-30), y el
// botón principal "Agregar al carrito" con su motivo; al agregar, vuelve a Explorar, que muestra el aviso de 4 s.
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { agregarAlCarrito, type ArticuloParaCarrito } from './carrito'
import { conFranja, type Franja } from './fechaUrl'
import { formatearFranja, idiomaDe } from './formato'
import { IconoCalendario } from './Iconos'
import { SelectorFecha } from './SelectorFecha'
import estilos from './MarcoDetalle.module.css'

/** Explorar con la franja y los filtros que traía la URL (vista, categoria, tipo, q). */
function useRutaExplorar(franja: Franja | null): string {
  const [params] = useSearchParams()
  const filtros: Record<string, string> = {}
  for (const clave of ['vista', 'categoria', 'tipo', 'q']) {
    const valor = params.get(clave)
    if (valor) filtros[clave] = valor
  }
  return conFranja('/explorar', franja, filtros)
}

export function EnlaceVolver({ franja }: { franja: Franja | null }) {
  const { t } = useTranslation('catalogo')
  const ruta = useRutaExplorar(franja)
  return (
    <Link className={estilos.volver} to={ruta}>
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
  const [error, setError] = useState(false)
  const navegar = useNavigate()
  const rutaExplorar = useRutaExplorar(articulo && { inicio: new Date(articulo.inicio), fin: new Date(articulo.fin) })

  const agregar = async () => {
    if (!articulo) return
    setEnviando(true)
    setError(false)
    try {
      await agregarAlCarrito(articulo)
      await navegar(rutaExplorar, { state: { agregado: true } })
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
