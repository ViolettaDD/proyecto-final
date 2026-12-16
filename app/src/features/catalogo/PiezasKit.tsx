// Carril B. Piezas de un kit en Inventario (spec 02e CA-2 y CA-3): lista, quitar con confirmación y agregar.
// Una pieza es una unidad concreta o "cualquier unidad" de un equipo con cantidad 1 a 20 [PROVISIONAL P-18].
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Dialogo } from '../../components/Dialogo'
import { Icono } from '../../components/Icono'
import { numeroDeUnidad } from './estadoArticulo'
import { ErrorInventario, ESTADOS_QUE_SACAN, type EquipoInventario } from './inventarioApi'
import { agregarPieza, claveErrorKit, quitarPieza, type KitInventario, type PiezaKit } from './kitsApi'
import estilos from './PaginaInventario.module.css'

interface Props {
  kit: KitInventario
  equipos: EquipoInventario[]
  onGuardado: (aviso: string) => void
  /** Al quitar una pieza su fila desaparece: la tarjeta recibe el foco. */
  onPiezaQuitada: () => void
}

export function PiezasKit({ kit, equipos, onGuardado, onPiezaQuitada }: Props) {
  const { t } = useTranslation('catalogo')
  return (
    <>
      {kit.piezas.length === 0 ? (
        <p className={estilos.ayuda}>{t('kits.sinPiezas')}</p>
      ) : (
        <ul className={estilos.piezas}>
          {kit.piezas.map((p) => (
            <FilaPieza key={p.id} pieza={p} onGuardado={onGuardado} onQuitada={onPiezaQuitada} />
          ))}
        </ul>
      )}
      <AgregarPieza kitId={kit.id} equipos={equipos} onGuardado={onGuardado} />
    </>
  )
}

function FilaPieza({
  pieza,
  onGuardado,
  onQuitada,
}: {
  pieza: PiezaKit
  onGuardado: (aviso: string) => void
  onQuitada: () => void
}) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const texto =
    pieza.unidadId === null
      ? t('kits.piezaCualquiera', {
          producto: pieza.producto,
          cantidad: pieza.cantidad,
        })
      : t('kits.piezaUnidad', {
          producto: pieza.producto,
          numero: numeroDeUnidad(pieza.unidad ?? '', 0),
        })
  const [estado, setEstado] = useState<'confirmar' | 'guardando' | null>(null)
  const [error, setError] = useState<unknown>(null)
  const refQuitar = useRef<HTMLDivElement>(null)
  // Si falla, la confirmación se cierra y el foco vuelve a "Quitar" cuando ya está habilitado.
  const devolverFoco = useRef(false)
  useEffect(() => {
    if (devolverFoco.current && estado === null) {
      devolverFoco.current = false
      refQuitar.current?.querySelector('button')?.focus()
    }
  }, [estado])

  const quitar = async () => {
    if (estado === 'guardando') return
    setEstado('guardando')
    setError(null)
    try {
      await quitarPieza(pieza.id)
      onGuardado(t('kits.piezaQuitada'))
      onQuitada()
    } catch (err) {
      setError(err)
      devolverFoco.current = true
      setEstado(null)
    }
  }

  return (
    <li className={estilos.pieza}>
      <div className={estilos.filaAccion}>
        <span className={estilos.textoPieza}>{texto}</span>
        <div ref={refQuitar}>
          <Boton
            variante="secundario"
            aria-label={t('kits.quitarPieza', { pieza: texto })}
            aria-describedby={error !== null ? `${id}-error` : undefined}
            disabled={estado === 'guardando'}
            onClick={() => setEstado('confirmar')}
          >
            <span className={estilos.conIcono}>
              <Icono nombre="delete" tamano={20} />
              {t('kits.quitar')}
            </span>
          </Boton>
        </div>
      </div>
      {estado && (
        <Dialogo titulo={t('kits.tituloQuitarPieza')} onCerrar={() => estado !== 'guardando' && setEstado(null)}>
          <p>{t('kits.confirmarQuitarPieza', { pieza: texto })}</p>
          <div className={estilos.botonesConfirmar}>
            <Boton
              variante="peligro"
              cargando={estado === 'guardando'}
              textoCargando={t('kits.guardando')}
              onClick={() => void quitar()}
            >
              {t('kits.siQuitar')}
            </Boton>
            <Boton variante="secundario" data-autofocus disabled={estado === 'guardando'} onClick={() => setEstado(null)}>
              {t('kits.cancelar')}
            </Boton>
          </div>
        </Dialogo>
      )}
      {error !== null && (
        <p id={`${id}-error`} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(claveErrorKit(error))}
        </p>
      )}
    </li>
  )
}

function AgregarPieza({
  kitId,
  equipos,
  onGuardado,
}: {
  kitId: number
  equipos: EquipoInventario[]
  onGuardado: (aviso: string) => void
}) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [equipoId, setEquipoId] = useState('')
  const [unidadId, setUnidadId] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const equipo = equipos.find((e) => String(e.id) === equipoId)
  // Dañada o Extraviada no se ofrece: está fuera del catálogo (RN-38).
  const unidades = (equipo?.unidades ?? []).filter((u) => !(ESTADOS_QUE_SACAN as readonly string[]).includes(u.status))
  const cualquiera = unidadId === ''
  // Cada error se conecta al campo que lo causó (DESIGN.md §10); los demás, a "Equipo".
  const codigo = error instanceof ErrorInventario ? error.codigo : null
  const campoConError =
    error === null
      ? null
      : codigo === 'invalid_amount'
        ? 'cantidad'
        : (codigo === 'invalid_piece' || codigo === 'duplicate_piece') && !cualquiera
          ? 'unidad'
          : 'equipo'
  const describir = (campo: 'equipo' | 'unidad' | 'cantidad') => (campoConError === campo ? `${id}-error` : undefined)
  // Al agregar, el formulario se vacía y el botón se desactiva: el foco vuelve a "Equipo".
  const refEquipo = useRef<HTMLSelectElement>(null)
  const enfocarEquipo = useRef(false)
  useEffect(() => {
    if (!guardando && enfocarEquipo.current) {
      enfocarEquipo.current = false
      refEquipo.current?.focus()
    }
  }, [guardando])

  const agregar = async () => {
    if (guardando || !equipo) return
    const n = Number(cantidad)
    if (cualquiera && (cantidad.trim() === '' || !Number.isInteger(n) || n < 1 || n > 20)) {
      // Mismo mensaje que da la base (catalogo.invalid_amount).
      return setError(new ErrorInventario('invalid_amount'))
    }
    setGuardando(true)
    setError(null)
    try {
      await agregarPieza(kitId, equipo.id, cualquiera ? null : Number(unidadId), cualquiera ? n : 1)
      setEquipoId('')
      setUnidadId('')
      setCantidad('1')
      enfocarEquipo.current = true
      onGuardado(t('kits.piezaAgregada'))
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <fieldset className={estilos.grupoPieza}>
      <legend className={estilos.etiquetaEstado}>{t('kits.pieza.titulo')}</legend>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('kits.pieza.equipo')}</span>
        <select
          ref={refEquipo}
          className={estilos.selectorEstado}
          value={equipoId}
          aria-invalid={campoConError === 'equipo' || undefined}
          aria-describedby={describir('equipo')}
          onChange={(e) => {
            setEquipoId(e.target.value)
            setUnidadId('')
          }}
        >
          <option value="">{t('kits.pieza.elegir')}</option>
          {equipos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </label>
      <div className={estilos.filaPieza}>
        {unidades.length > 0 && (
          <label className={estilos.campoEstado}>
            <span className={estilos.etiquetaEstado}>{t('kits.pieza.unidad')}</span>
            <select
              className={estilos.selectorEstado}
              value={unidadId}
              aria-invalid={campoConError === 'unidad' || undefined}
              aria-describedby={describir('unidad')}
              onChange={(e) => setUnidadId(e.target.value)}
            >
              <option value="">{t('kits.pieza.cualquiera')}</option>
              {unidades.map((u, i) => (
                <option key={u.id} value={u.id}>
                  {t('kits.pieza.unidadN', {
                    numero: numeroDeUnidad(u.name, i),
                  })}
                </option>
              ))}
            </select>
          </label>
        )}
        {cualquiera && (
          <label className={estilos.campoEstado}>
            <span className={estilos.etiquetaEstado}>{t('kits.pieza.cantidad')}</span>
            <input
              className={estilos.selectorEstado}
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              value={cantidad}
              aria-invalid={campoConError === 'cantidad' || undefined}
              aria-describedby={describir('cantidad')}
              onChange={(e) => setCantidad(e.target.value)}
            />
          </label>
        )}
      </div>
      <div>
        <Boton
          variante="secundario"
          disabled={!equipo}
          cargando={guardando}
          textoCargando={t('kits.guardando')}
          onClick={() => void agregar()}
        >
          <span className={estilos.conIcono}>
            <Icono nombre="add" tamano={20} />
            {t('kits.pieza.agregar')}
          </span>
        </Boton>
      </div>
      {error !== null && (
        <p id={`${id}-error`} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(claveErrorKit(error, 'cantidad'))}
        </p>
      )}
    </fieldset>
  )
}
