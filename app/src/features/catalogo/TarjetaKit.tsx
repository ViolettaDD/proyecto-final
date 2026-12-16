// Carril B. Tarjeta de un kit o espacio en Inventario (spec 02e CA-1 a CA-6): qué incluye o su capacidad,
// piezas (solo kits), cambiar nombre, publicar o quitar del catálogo y borrar (si nunca se reservó).
// El estado "No publicado" va con texto, nunca solo con color (DESIGN.md §10).
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import type { EquipoInventario } from './inventarioApi'
import { borrarKit, claveErrorKit, contarPiezas, publicarKit, renombrarKit, type KitInventario } from './kitsApi'
import { PiezasKit } from './PiezasKit'
import estilos from './PaginaInventario.module.css'

interface Props {
  kit: KitInventario
  equipos: EquipoInventario[]
  onGuardado: (aviso: string) => void
  /** Se borró: la tarjeta desaparece y la sección mueve el foco. */
  onBorrado: (aviso: string) => void
}

type Confirmar = 'despublicar' | 'borrar'
type Accion = 'nombre' | 'publicar' | 'borrar'
const accionDe = (c: Confirmar | null): Accion => (c === 'borrar' ? 'borrar' : 'publicar')

export function TarjetaKit({ kit, equipos, onGuardado, onBorrado }: Props) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const refTitulo = useRef<HTMLHeadingElement>(null)
  const refAcciones = useRef<HTMLDivElement>(null)
  const [renombrando, setRenombrando] = useState(false)
  const [nombre, setNombre] = useState(kit.name)
  const [confirmar, setConfirmar] = useState<Confirmar | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const idError = `${id}-error`
  // Boton no recibe ref: el foco vuelve al botón que abrió la acción, marcado con data-accion.
  const enfocar = (accion: Accion) =>
    refAcciones.current?.querySelector<HTMLButtonElement>(`[data-accion="${accion}"]`)?.focus()
  // Al cerrar el campo del nombre (guardar o cancelar) el foco vuelve a "Cambiar nombre".
  const cerroNombre = useRef(false)
  useEffect(() => {
    if (!renombrando && cerroNombre.current) {
      cerroNombre.current = false
      refAcciones.current?.querySelector<HTMLButtonElement>('[data-accion="nombre"]')?.focus()
    }
  }, [renombrando])
  // Si falla una acción confirmada, el foco vuelve a su botón cuando ya está habilitado otra vez.
  const focoPendiente = useRef<Accion | null>(null)
  useEffect(() => {
    if (!guardando && focoPendiente.current) {
      refAcciones.current?.querySelector<HTMLButtonElement>(`[data-accion="${focoPendiente.current}"]`)?.focus()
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
      focoPendiente.current = accionDe(confirmar)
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

  const resumen =
    kit.kind === 'kit'
      ? t('kits.piezas', { count: contarPiezas(kit) })
      : kit.capacity
        ? t('kits.espacio', { count: kit.capacity })
        : t('kits.espacioSinCapacidad')

  return (
    <li className={estilos.tarjeta} aria-labelledby={`${id}-nombre`}>
      <div className={estilos.encabezado}>
        <h2 id={`${id}-nombre`} ref={refTitulo} tabIndex={-1} className={estilos.nombre}>
          {kit.name}
        </h2>
        <p className={`numeros ${estilos.contador}`}>{resumen}</p>
        {!kit.publicado && <p className={estilos.noPublicado}>{t('kits.noPublicado')}</p>}
      </div>

      {kit.kind === 'kit' && (
        <PiezasKit kit={kit} equipos={equipos} onGuardado={onGuardado} onPiezaQuitada={() => refTitulo.current?.focus()} />
      )}

      {renombrando ? (
        <form className={estilos.filaAccion} onSubmit={guardarNombre} noValidate>
          <label className={estilos.campoEstado}>
            <span className={estilos.etiquetaEstado}>{t('kits.nombreKit')}</span>
            <input
              className={estilos.selectorEstado}
              value={nombre}
              maxLength={120}
              autoFocus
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
        <div ref={refAcciones} className={estilos.botonesConfirmar}>
          <Boton
            variante="texto"
            data-accion="nombre"
            onClick={() => {
              setNombre(kit.name)
              setError(null)
              setRenombrando(true)
            }}
          >
            {t('kits.cambiarNombre')}
          </Boton>
          <Boton
            variante={kit.publicado ? 'texto' : 'secundario'}
            data-accion="publicar"
            cargando={guardando && confirmar === null}
            textoCargando={t('kits.guardando')}
            aria-describedby={error !== null ? idError : undefined}
            onClick={() =>
              kit.publicado
                ? setConfirmar('despublicar')
                : void ejecutar(() => publicarKit(kit.id, true), () => onGuardado(t('kits.publicado')))
            }
          >
            {t(kit.publicado ? 'kits.quitarCatalogo' : 'kits.publicar')}
          </Boton>
          <Boton variante="texto" data-accion="borrar" disabled={guardando} onClick={() => setConfirmar('borrar')}>
            {t('kits.borrar')}
          </Boton>
        </div>
      )}

      {confirmar && (
        <div className={estilos.confirmar} role="alertdialog" aria-labelledby={`${id}-confirmar`}>
          <p id={`${id}-confirmar`}>
            {t(confirmar === 'borrar' ? 'kits.confirmarBorrar' : 'kits.confirmarDespublicar', { nombre: kit.name })}
          </p>
          <div className={estilos.botonesConfirmar}>
            <Boton
              variante="peligro"
              cargando={guardando}
              textoCargando={t('kits.guardando')}
              onClick={() =>
                confirmar === 'borrar'
                  ? void ejecutar(() => borrarKit(kit.id), () => onBorrado(t('kits.borrado')))
                  : void ejecutar(() => publicarKit(kit.id, false), () => onGuardado(t('kits.despublicado')))
              }
            >
              {t(confirmar === 'borrar' ? 'kits.siBorrar' : 'kits.siDespublicar')}
            </Boton>
            <Boton
              variante="secundario"
              autoFocus
              disabled={guardando}
              onClick={() => {
                enfocar(accionDe(confirmar))
                setConfirmar(null)
              }}
            >
              {t('kits.cancelar')}
            </Boton>
          </div>
        </div>
      )}

      {error !== null && (
        <p id={idError} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(claveErrorKit(error))}
        </p>
      )}
    </li>
  )
}
