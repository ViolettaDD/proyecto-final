// Carril B. Acciones de cada equipo en Inventario (spec 02d CA-4, CA-5 y CA-7): agregar unidades (con número),
// cambiar la cantidad (sin número) y quitar del catálogo o volver a publicar. Avisa a la página para recargar.
import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import {
  agregarUnidades,
  cambiarCantidad,
  ErrorInventario,
  publicarEquipo,
  type EquipoInventario,
} from './inventarioApi'
import estilos from './PaginaInventario.module.css'

interface Props {
  equipo: EquipoInventario
  /** Se guardó algo: la página muestra el aviso y vuelve a cargar. */
  onGuardado: (aviso: string) => void
}

export function AccionesEquipo({ equipo, onGuardado }: Props) {
  const { t } = useTranslation('catalogo')
  const lotes = equipo.lotes ?? []
  const conNumero = lotes.length === 0
  return (
    <div className={estilos.acciones}>
      {conNumero ? (
        <AgregarUnidades productoId={equipo.id} onGuardado={onGuardado} />
      ) : (
        lotes.map((l) => <CantidadLote key={l.id} lote={l} onGuardado={onGuardado} />)
      )}
      <Publicar equipo={equipo} onGuardado={onGuardado} />
      {/* El texto acompaña al color: el estado nunca va solo con color (DESIGN.md §10). */}
      {equipo.publicado === false && <p className={estilos.noPublicado}>{t('inventario.noPublicado')}</p>}
    </div>
  )
}

/** Clave de i18n y opciones del mensaje de un error al guardar. */
function mensajeDe(err: unknown, contexto: 'unidad' | 'cantidad'): [string, Record<string, unknown>] {
  if (!(err instanceof ErrorInventario)) return ['inventario.errores.red', {}]
  if (err.codigo === 'in_use') {
    return contexto === 'cantidad'
      ? ['inventario.errores.in_use_cantidad', { reservado: err.reservado ?? 0 }]
      : ['inventario.errores.in_use_unidad', {}]
  }
  return [`inventario.errores.${err.codigo}`, {}]
}

function AgregarUnidades({ productoId, onGuardado }: { productoId: number; onGuardado: (aviso: string) => void }) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [cuantas, setCuantas] = useState('1')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const agregar = async () => {
    if (guardando) return
    const n = Number(cuantas)
    if (cuantas.trim() === '' || !Number.isInteger(n) || n < 1 || n > 50) return setError(t('inventario.errores.invalid_amount'))
    setGuardando(true)
    setError(null)
    try {
      await agregarUnidades(productoId, n)
      onGuardado(t('inventario.unidadesAgregadas'))
    } catch (err) {
      setError(t(...mensajeDe(err, 'unidad')))
      setGuardando(false)
    }
  }
  return (
    <div className={estilos.filaAccion}>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('inventario.cuantasUnidades')}</span>
        <input
          className={estilos.selectorEstado}
          type="number"
          inputMode="numeric"
          min={1}
          max={50}
          value={cuantas}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => setCuantas(e.target.value)}
        />
      </label>
      <Boton variante="secundario" cargando={guardando} textoCargando={t('inventario.guardando')} onClick={() => void agregar()}>
        {t('inventario.agregarUnidades')}
      </Boton>
      {error && (
        <p id={`${id}-error`} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  )
}

function CantidadLote({ lote, onGuardado }: { lote: { id: number; quantity: number }; onGuardado: (aviso: string) => void }) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [cantidad, setCantidad] = useState(String(lote.quantity))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const guardar = async () => {
    if (guardando) return
    const n = Number(cantidad)
    // Un campo vacío no es 0 (Number('') === 0).
    if (cantidad.trim() === '' || !Number.isInteger(n) || n < 0 || n > 999) return setError(t('inventario.errores.invalid_amount'))
    setGuardando(true)
    setError(null)
    try {
      await cambiarCantidad(lote.id, n)
      onGuardado(t('inventario.cantidadGuardada'))
    } catch (err) {
      setError(t(...mensajeDe(err, 'cantidad')))
      setGuardando(false)
    }
  }
  return (
    <div className={estilos.filaAccion}>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('inventario.cantidadLote')}</span>
        <input
          className={estilos.selectorEstado}
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          value={cantidad}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => setCantidad(e.target.value)}
        />
      </label>
      <Boton variante="secundario" cargando={guardando} textoCargando={t('inventario.guardando')} onClick={() => void guardar()}>
        {t('inventario.guardarCantidad')}
      </Boton>
      {error && (
        <p id={`${id}-error`} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  )
}

function Publicar({ equipo, onGuardado }: Props) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [confirmando, setConfirmando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Boton no recibe ref: el foco vuelve al primer botón de este contenedor.
  const refContenedor = useRef<HTMLDivElement>(null)
  const publicado = equipo.publicado !== false

  const guardar = async (valor: boolean) => {
    if (guardando) return
    setGuardando(true)
    setError(null)
    try {
      await publicarEquipo(equipo.id, valor)
      onGuardado(t(valor ? 'inventario.publicado' : 'inventario.despublicado'))
    } catch (err) {
      setError(t(...mensajeDe(err, 'unidad')))
      setGuardando(false)
      setConfirmando(false)
      refContenedor.current?.querySelector('button')?.focus()
    }
  }

  return (
    <div ref={refContenedor} className={estilos.filaAccion}>
      <Boton
        variante={publicado ? 'texto' : 'secundario'}
        cargando={guardando && !confirmando}
        textoCargando={t('inventario.guardando')}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (publicado ? setConfirmando(true) : void guardar(true))}
      >
        {t(publicado ? 'inventario.quitarCatalogo' : 'inventario.volverPublicar')}
      </Boton>
      {confirmando && (
        <div className={estilos.confirmar} role="alertdialog" aria-labelledby={`${id}-confirmar`}>
          <p id={`${id}-confirmar`}>{t('inventario.confirmarDespublicar', { nombre: equipo.name })}</p>
          <div className={estilos.botonesConfirmar}>
            <Boton variante="peligro" cargando={guardando} textoCargando={t('inventario.guardando')} onClick={() => void guardar(false)}>
              {t('inventario.siDespublicar')}
            </Boton>
            <Boton
              variante="secundario"
              autoFocus
              disabled={guardando}
              onClick={() => {
                setConfirmando(false)
                refContenedor.current?.querySelector('button')?.focus()
              }}
            >
              {t('inventario.cancelar')}
            </Boton>
          </div>
        </div>
      )}
      {error && (
        <p id={`${id}-error`} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  )
}
