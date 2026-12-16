// Carril B. Vista "Kits y espacios" de Inventario (spec 02e, DE-26, H-E2-06): agregar, armar y cambiar.
// Rediseño: en la compu, lista "Kit o espacio" y detalle lado a lado (el primero se abre solo);
// en el celular, el detalle ocupa la pantalla. El elegido va en ?kit=<id>.
// Al recargar después de un cambio se siguen mostrando los datos anteriores, así el foco no se pierde.
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Dialogo } from '../../components/Dialogo'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { FormularioKit } from './FormularioKit'
import type { EquipoInventario } from './inventarioApi'
import { cargarKits, type KitInventario } from './kitsApi'
import { useResumenKit } from './resumenKit'
import { TarjetaKit } from './TarjetaKit'
import { useCarga } from './useCarga'
import { useEsCompu } from './useEsCompu'
import estilos from './PaginaInventario.module.css'

interface Props {
  /** Equipos de Inventario, para elegir piezas. */
  equipos: EquipoInventario[]
  /** No se pudieron cargar los equipos: "Agregar pieza" no tiene qué ofrecer. */
  errorEquipos?: boolean
  /** Texto del aviso de arriba (role="status"); null lo borra. */
  onAviso: (texto: string | null) => void
  /** "Agregar kit o espacio" (botón de la cabecera) está abierto. */
  agregando: boolean
  onCerrarAgregar: () => void
  /** Cuántos kits y espacios hay, para la cabecera (null mientras carga o si falló). */
  onTotal: (total: number | null) => void
}

export function SeccionKits({ equipos, errorEquipos = false, onAviso, agregando, onCerrarAgregar, onTotal }: Props) {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('kits', cargarKits)
  const esCompu = useEsCompu()
  const [params, setParams] = useSearchParams()
  const [vistos, setVistos] = useState<KitInventario[] | null>(null)
  if (carga.estado === 'listo' && carga.datos !== vistos) setVistos(carga.datos)
  const total = vistos?.length ?? null
  useEffect(() => onTotal(total), [total, onTotal])

  const idEnDireccion = Number(params.get('kit'))
  const enDireccion = vistos?.find((k) => k.id === idEnDireccion)
  const elegido = esCompu ? (enDireccion ?? vistos?.[0]) : enDireccion
  const soloDetalle = !esCompu && enDireccion !== undefined
  // La dirección nombra un kit que ya no está (se borró): vuelve a la lista.
  const invalida = vistos !== null && params.has('kit') && !enDireccion
  useEffect(() => {
    if (invalida) setParams({}, { replace: true })
  }, [invalida, setParams])

  // Al borrar un kit, el foco va a la primera fila de la lista (DESIGN.md §10).
  const refLista = useRef<HTMLDivElement>(null)
  const enfocarLista = useRef(false)
  useEffect(() => {
    if (enfocarLista.current && !invalida && vistos !== null) {
      const enlace = refLista.current?.querySelector('a')
      if (enlace) {
        enfocarLista.current = false
        enlace.focus()
      }
    }
  })

  const guardado = (texto: string) => {
    onAviso(texto)
    carga.reintentar()
  }

  const detalle = (kit: KitInventario, enPanel: boolean) => (
    <TarjetaKit
      key={kit.id}
      kit={kit}
      equipos={equipos}
      enPanel={enPanel}
      onGuardado={guardado}
      onBorrado={(texto) => {
        enfocarLista.current = true
        guardado(texto)
      }}
    />
  )

  return (
    <>
      {errorEquipos && (
        <p className={estilos.error} role="alert">
          {t('kits.sinEquipos')}
        </p>
      )}
      {carga.estado === 'error' ? (
        <ErrorPantalla mensaje={t('kits.error')} onReintentar={carga.reintentar} />
      ) : vistos === null ? (
        <Cargando tarjetas={2} />
      ) : vistos.length === 0 ? (
        <Vacio mensaje={t('kits.vacio')} />
      ) : soloDetalle && elegido ? (
        <>
          <Link className={estilos.volver} to={{ search: '' }}>
            <span aria-hidden="true">←</span> {t('inventario.volver')}
          </Link>
          {detalle(elegido, false)}
        </>
      ) : (
        <div className={esCompu ? estilos.dosColumnas : undefined}>
          <div ref={refLista} className={estilos.tabla}>
            <div className={`${estilos.encabezadoTabla} ${estilos.encabezadoKits}`} aria-hidden="true">
              <span>{t('kits.columna')}</span>
            </div>
            <ul className={estilos.listaEquipos}>
              {vistos.map((k) => (
                <FilaKit key={k.id} kit={k} elegida={esCompu && k.id === elegido?.id} />
              ))}
            </ul>
          </div>
          {esCompu && elegido && detalle(elegido, true)}
        </div>
      )}
      {agregando && (
        <Dialogo titulo={t('kits.nuevo.titulo')} lateral onCerrar={onCerrarAgregar}>
          <FormularioKit
            onAgregado={() => {
              onCerrarAgregar()
              guardado(t('kits.agregado'))
            }}
            onCancelar={onCerrarAgregar}
          />
        </Dialogo>
      )}
    </>
  )
}

function FilaKit({ kit, elegida }: { kit: KitInventario; elegida: boolean }) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const resumen = useResumenKit()
  return (
    <li className={`${estilos.filaEquipo} ${elegida ? estilos.elegida : ''}`} aria-labelledby={`${id}-nombre`}>
      <Link
        to={{ search: `?kit=${kit.id}` }}
        className={`${estilos.enlaceFila} ${estilos.enlaceKit}`}
        aria-current={elegida ? 'true' : undefined}
      >
        <span className={estilos.celdaEquipo}>
          <strong id={`${id}-nombre`}>{kit.name}</strong>
          <span className={estilos.categoria}>{resumen(kit)}</span>
          {!kit.publicado && <span className={estilos.noPublicado}>{t('kits.noPublicado')}</span>}
        </span>
      </Link>
    </li>
  )
}
