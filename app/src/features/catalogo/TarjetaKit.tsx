// Carril B. Detalle de un kit o espacio en Inventario (spec 02e CA-1 a CA-6): qué incluye o su capacidad,
// piezas (solo kits), cambiar nombre, publicar o quitar del catálogo y borrar (si nunca se reservó).
// Rediseño: panel a la derecha en la compu (h2) o pantalla propia en el celular (h1); confirmaciones en diálogo.
// El estado "No publicado" va con texto, nunca solo con color (DESIGN.md §10).
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Dialogo } from '../../components/Dialogo'
import { Icono } from '../../components/Icono'
import { ErrorInventario, type EquipoInventario } from './inventarioApi'
import { borrarKit, claveErrorKit, publicarKit, renombrarKit, type KitInventario } from './kitsApi'
import { PiezasKit } from './PiezasKit'
import { useResumenKit } from './resumenKit'
import estilos from './PaginaInventario.module.css'

interface Props {
  kit: KitInventario
  equipos: EquipoInventario[]
  /** En el panel de la compu el nombre es h2; solo en el celular, h1. */
  enPanel?: boolean
  onGuardado: (aviso: string) => void
  /** Se borró: el detalle desaparece y la sección mueve el foco. */
  onBorrado: (aviso: string) => void
}

type Confirmar = 'despublicar' | 'borrar'
type Accion = 'nombre' | 'publicar' | 'borrar' | 'campoNombre'
const accionDe = (c: Confirmar | null): Accion => (c === 'borrar' ? 'borrar' : 'publicar')
// Boton no recibe ref: el foco vuelve al botón que abrió la acción, marcado con data-accion.
const enfocarEn = (raiz: HTMLElement | null, accion: Accion) =>
  raiz?.querySelector<HTMLButtonElement>(`[data-accion="${accion}"]`)?.focus()

export function TarjetaKit({ kit, equipos, enPanel = false, onGuardado, onBorrado }: Props) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const resumen = useResumenKit()
  const refTitulo = useRef<HTMLHeadingElement>(null)
  const refDetalle = useRef<HTMLElement>(null)
  const refCampoNombre = useRef<HTMLInputElement>(null)
  const [renombrando, setRenombrando] = useState(false)
  const [nombre, setNombre] = useState(kit.name)
  const [confirmar, setConfirmar] = useState<Confirmar | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const idError = `${id}-error`
  // Al cerrar el campo del nombre (guardar o cancelar) el foco vuelve a "Cambiar nombre".
  const cerroNombre = useRef(false)
  useEffect(() => {
    if (!renombrando && cerroNombre.current) {
      cerroNombre.current = false
      enfocarEn(refDetalle.current, 'nombre')
    }
  }, [renombrando])
  // Al terminar de guardar (bien o mal) el foco vuelve a su botón, ya habilitado, o al campo del nombre si falló.
  const focoPendiente = useRef<Accion | null>(null)
  useEffect(() => {
    if (!guardando && focoPendiente.current) {
      if (focoPendiente.current === 'campoNombre') refCampoNombre.current?.focus()
      else enfocarEn(refDetalle.current, focoPendiente.current)
      focoPendiente.current = null
    }
  }, [guardando])

  const ejecutar = async (accion: () => Promise<void>, alTerminar: () => void) => {
    if (guardando) return // sin doble toque
    setGuardando(true)
    setError(null)
    try {
      await accion()
      setConfirmar(null)
      alTerminar()
    } catch (err) {
      setError(err)
      focoPendiente.current = renombrando ? 'campoNombre' : accionDe(confirmar)
      setConfirmar(null)
    } finally {
      setGuardando(false)
    }
  }

  const guardarNombre = (e: FormEvent) => {
    e.preventDefault()
    const limpio = nombre.trim()
    void ejecutar(
      () => renombrarKit(kit.id, limpio),
      () => {
        cerroNombre.current = true
        setRenombrando(false)
        onGuardado(t('kits.nombreGuardado'))
      },
    )
  }

  const nombreConError =
    error instanceof ErrorInventario && (error.codigo === 'invalid_name' || error.codigo === 'duplicate_name')
  /** Publicar o quitar del catálogo salió bien: el foco vuelve a ese botón. */
  const publicado = (aviso: string) => {
    focoPendiente.current = 'publicar'
    onGuardado(aviso)
  }
  const Titulo = enPanel ? 'h2' : 'h1'

  return (
    <section ref={refDetalle} className={estilos.detalle} aria-labelledby={`${id}-nombre`}>
      <div className={estilos.cabeceraDetalle}>
        <div className={estilos.textoDetalle}>
          <Titulo id={`${id}-nombre`} ref={refTitulo} tabIndex={-1} className={estilos.nombre}>
            {kit.name}
          </Titulo>
          <p className={estilos.categoria}>
            {resumen(kit)}
            {!kit.publicado && <span className={estilos.noPublicado}>{t('kits.noPublicado')}</span>}
          </p>
        </div>
        <Boton
          variante={kit.publicado ? 'texto' : 'secundario'}
          data-accion="publicar"
          cargando={guardando && confirmar === null && !renombrando}
          textoCargando={t('kits.guardando')}
          aria-describedby={error !== null ? idError : undefined}
          onClick={() =>
            kit.publicado
              ? setConfirmar('despublicar')
              : void ejecutar(() => publicarKit(kit.id, true), () => publicado(t('kits.publicado')))
          }
        >
          {t(kit.publicado ? 'kits.quitarCatalogo' : 'kits.publicar')}
        </Boton>
      </div>

      {renombrando ? (
        <form className={estilos.filaAccion} onSubmit={guardarNombre} noValidate>
          <label className={estilos.campoEstado}>
            <span className={estilos.etiquetaEstado}>{t('kits.nombreKit')}</span>
            <input
              ref={refCampoNombre}
              className={estilos.selectorEstado}
              value={nombre}
              maxLength={120}
              autoFocus
              aria-invalid={nombreConError || undefined}
              aria-describedby={error !== null ? idError : undefined}
              onChange={(e) => setNombre(e.target.value)}
            />
          </label>
          <Boton type="submit" variante="secundario" cargando={guardando} textoCargando={t('kits.guardando')}>
            {t('kits.guardarNombre')}
          </Boton>
          <Boton
            variante="texto"
            disabled={guardando}
            onClick={() => {
              setNombre(kit.name)
              setError(null)
              cerroNombre.current = true
              setRenombrando(false)
            }}
          >
            {t('kits.cancelar')}
          </Boton>
        </form>
      ) : (
        <div className={estilos.accionesKit}>
          <Boton
            variante="texto"
            data-accion="nombre"
            onClick={() => {
              setNombre(kit.name)
              setError(null)
              setRenombrando(true)
            }}
          >
            <span className={estilos.conIcono}>
              <Icono nombre="edit" tamano={20} />
              {t('kits.cambiarNombre')}
            </span>
          </Boton>
          <Boton variante="secundario" data-accion="borrar" disabled={guardando} onClick={() => setConfirmar('borrar')}>
            <span className={estilos.conIcono}>
              <Icono nombre="delete" tamano={20} />
              {t('kits.borrar')}
            </span>
          </Boton>
        </div>
      )}

      {error !== null && (
        <p id={idError} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(claveErrorKit(error))}
        </p>
      )}

      {kit.kind === 'kit' && (
        <div className={estilos.bloqueUnidades}>
          <h3 className={estilos.subtitulo}>{t('kits.piezasTitulo')}</h3>
          <PiezasKit kit={kit} equipos={equipos} onGuardado={onGuardado} onPiezaQuitada={() => refTitulo.current?.focus()} />
        </div>
      )}

      {confirmar && (
        <Dialogo
          titulo={t(confirmar === 'borrar' ? 'kits.borrar' : 'kits.quitarCatalogo')}
          onCerrar={() => {
            if (guardando) return
            setConfirmar(null)
          }}
        >
          <p>{t(confirmar === 'borrar' ? 'kits.confirmarBorrar' : 'kits.confirmarDespublicar', { nombre: kit.name })}</p>
          <div className={estilos.botonesConfirmar}>
            <Boton
              variante="peligro"
              cargando={guardando}
              textoCargando={t('kits.guardando')}
              onClick={() =>
                confirmar === 'borrar'
                  ? void ejecutar(() => borrarKit(kit.id), () => onBorrado(t('kits.borrado')))
                  : void ejecutar(() => publicarKit(kit.id, false), () => publicado(t('kits.despublicado')))
              }
            >
              {t(confirmar === 'borrar' ? 'kits.siBorrar' : 'kits.siDespublicar')}
            </Boton>
            <Boton variante="secundario" data-autofocus disabled={guardando} onClick={() => setConfirmar(null)}>
              {t('kits.cancelar')}
            </Boton>
          </div>
        </Dialogo>
      )}
    </section>
  )
}
