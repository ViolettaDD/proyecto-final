// Carril B, 2.ª tarea (spec 02b CA-4 y CA-8; RN-20, RN-22). Pantalla de entrada del admin:
// contadores, retiros y devoluciones de hoy (en Guayaquil, según v_today_reservations de C),
// con el botón de registrar en cada fila.
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { Icono, type NombreIcono } from '../../components/Icono'
import type { EstadoReserva } from '../../lib/estados'
import { formatearFechaCompleta } from '../../lib/fechas'
import { Aviso } from './Aviso'
import { FilaHoy } from './FilaHoy'
import { idiomaDe } from './formato'
import { contarHoy, repartirHoy, type PanelesHoy, type SolicitudHoy } from './solicitudes'
import { contarPorRevisar, listarHoy } from './solicitudesApi'
import { useCarga } from './useCarga'
import estilos from './Hoy.module.css'

type Panel = keyof PanelesHoy
const PANELES: readonly Panel[] = ['retiros', 'devoluciones']
const VACIO: Record<Panel, string> = { retiros: 'vacioRetiros', devoluciones: 'vacioDevoluciones' }

export function PaginaHoy() {
  const { t, i18n } = useTranslation(['catalogo', 'common'])
  const carga = useCarga('hoy', listarHoy)
  const porRevisar = useCarga('porRevisar', contarPorRevisar)
  const titulo = useRef<HTMLHeadingElement>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [errores, setErrores] = useState<Record<number, string>>({})
  const ahora = new Date()

  function recargar() {
    carga.reintentar()
    porRevisar.reintentar()
  }

  function hecho(_s: SolicitudHoy, estado: EstadoReserva) {
    setErrores({})
    setAviso(t('catalogo:admin.detalle.hecho', { estado: t(`common:estados.reserva.${estado}`) }))
    recargar()
    titulo.current?.focus()
  }

  function fallo(s: SolicitudHoy, mensaje: string, debeRecargar: boolean) {
    setAviso(null)
    setErrores((e) => ({ ...e, [s.id]: mensaje }))
    if (debeRecargar) recargar()
  }

  return (
    <div className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <h1 ref={titulo} tabIndex={-1}>
          {t('catalogo:marcador.hoy')}
        </h1>
        <p className={estilos.fecha}>{formatearFechaCompleta(ahora, idiomaDe(i18n.language))}</p>
      </header>
      {aviso && <Aviso mensaje={aviso} onCerrar={() => setAviso(null)} />}
      {carga.estado === 'cargando' && <Cargando tarjetas={3} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('catalogo:admin.hoy.errorCarga')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && (
        <Contenido
          paneles={repartirHoy(carga.datos)}
          porRevisar={porRevisar.estado === 'listo' ? porRevisar.datos : null}
          ahora={ahora}
          errores={errores}
          onHecho={hecho}
          onError={fallo}
        />
      )}
    </div>
  )
}

interface ContenidoProps {
  paneles: PanelesHoy
  /** null mientras carga o si falló: se muestra "—". */
  porRevisar: number | null
  ahora: Date
  errores: Record<number, string>
  onHecho: (s: SolicitudHoy, estado: EstadoReserva) => void
  onError: (s: SolicitudHoy, mensaje: string, recargar: boolean) => void
}

function Contenido({ paneles, porRevisar, ahora, errores, onHecho, onError }: ContenidoProps) {
  const { t } = useTranslation('catalogo')
  const cuenta = contarHoy(paneles)
  return (
    <>
      <ul className={estilos.contadores} aria-label={t('admin.hoy.resumen')}>
        <Contador icono="output" valor={cuenta.retiros} etiqueta={t('admin.hoy.contador.retiros')} />
        <Contador icono="input" valor={cuenta.devoluciones} etiqueta={t('admin.hoy.contador.devoluciones')} />
        <Contador
          icono="warning"
          valor={cuenta.atrasadas}
          etiqueta={t('admin.hoy.contador.atrasadas')}
          alerta={cuenta.atrasadas > 0}
        />
        <Contador
          icono="description"
          valor={porRevisar ?? '—'}
          etiqueta={t('admin.hoy.contador.porRevisar')}
          enlace="/admin/solicitudes"
        />
      </ul>
      <div className={estilos.paneles}>
        {PANELES.map((p) => (
          <section key={p} className={estilos.panel} aria-labelledby={`hoy-${p}`}>
            <div className={estilos.cabeceraPanel}>
              <h2 id={`hoy-${p}`}>{t(`admin.hoy.panel.${p}`)}</h2>
              <span className={`numeros ${estilos.secundario}`}>{t('admin.hoy.reservas', { count: paneles[p].length })}</span>
            </div>
            {paneles[p].length === 0 ? (
              <p className={estilos.vacio}>{t(`admin.hoy.${VACIO[p]}`)}</p>
            ) : (
              <ul className={estilos.filas}>
                {paneles[p].map((s) => (
                  <FilaHoy
                    key={s.id}
                    solicitud={s}
                    panel={p}
                    ahora={ahora}
                    error={errores[s.id]}
                    onHecho={onHecho}
                    onError={onError}
                  />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  )
}

interface ContadorProps {
  icono: NombreIcono
  valor: number | string
  etiqueta: string
  alerta?: boolean
  enlace?: string
}

function Contador({ icono, valor, etiqueta, alerta = false, enlace }: ContadorProps) {
  const cuerpo = (
    <>
      <Icono nombre={icono} className={estilos.iconoContador} />
      <span className={`numeros ${estilos.valor}`}>{valor}</span>
      <span className={estilos.etiqueta}>{etiqueta}</span>
    </>
  )
  const clase = `${estilos.contador} ${alerta ? estilos.alerta : ''}`
  return (
    <li className={enlace ? undefined : clase}>
      {enlace ? (
        <Link to={enlace} className={`${clase} ${estilos.contadorEnlace}`}>
          {cuerpo}
        </Link>
      ) : (
        cuerpo
      )}
    </li>
  )
}
