// Carril B. Vista "Kits y espacios" de Inventario (spec 02e, DE-26, H-E2-06): agregar, armar y cambiar.
// Al recargar después de un cambio se siguen mostrando los datos anteriores, así el foco no se pierde.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { FormularioKit } from './FormularioKit'
import type { EquipoInventario } from './inventarioApi'
import { cargarKits, type KitInventario } from './kitsApi'
import { TarjetaKit } from './TarjetaKit'
import { useCarga } from './useCarga'
import estilos from './PaginaInventario.module.css'

interface Props {
  /** Equipos de Inventario, para elegir piezas. */
  equipos: EquipoInventario[]
  /** No se pudieron cargar los equipos: "Agregar pieza" no tiene qué ofrecer. */
  errorEquipos?: boolean
  /** Texto del aviso de arriba (role="status"); null lo borra. */
  onAviso: (texto: string | null) => void
}

export function SeccionKits({ equipos, errorEquipos = false, onAviso }: Props) {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('kits', cargarKits)
  const [vistos, setVistos] = useState<KitInventario[] | null>(null)
  if (carga.estado === 'listo' && carga.datos !== vistos) setVistos(carga.datos)
  const [agregando, setAgregando] = useState(false)
  // Al cerrar el formulario o borrar un kit, el foco va a "Agregar kit o espacio" (DESIGN.md §10).
  const refAgregar = useRef<HTMLDivElement>(null)
  const enfocarAgregar = useRef(false)
  useEffect(() => {
    if (!agregando && enfocarAgregar.current) {
      enfocarAgregar.current = false
      refAgregar.current?.querySelector('button')?.focus()
    }
  })

  const guardado = (texto: string) => {
    onAviso(texto)
    carga.reintentar()
  }
  const cerrarFormulario = () => {
    enfocarAgregar.current = true
    setAgregando(false)
  }

  return (
    <>
      {agregando ? (
        <FormularioKit
          onAgregado={() => {
            cerrarFormulario()
            guardado(t('kits.agregado'))
          }}
          onCancelar={cerrarFormulario}
        />
      ) : (
        <div ref={refAgregar}>
          <Boton
            onClick={() => {
              onAviso(null)
              setAgregando(true)
            }}
          >
            {t('kits.agregar')}
          </Boton>
        </div>
      )}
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
      ) : (
        <ul className={estilos.lista}>
          {vistos.map((k) => (
            <TarjetaKit
              key={k.id}
              kit={k}
              equipos={equipos}
              onGuardado={guardado}
              onBorrado={(texto) => {
                enfocarAgregar.current = true
                guardado(texto)
              }}
            />
          ))}
        </ul>
      )}
    </>
  )
}
