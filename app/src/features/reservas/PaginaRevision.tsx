// Carril C. Revisión final antes de enviar (sin precios ni pagos, P-22). create_request crea una sola reserva.
import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { formatearFechaCorta, formatearHora } from '../../lib/fechas'
import { idiomaDe } from '../catalogo/formato'
import { useCarga } from '../catalogo/useCarga'
import { enviarSolicitud } from './api'
import { cambiarCarrito, recargarCarrito, useCarrito } from './carrito'
import { detallarCarrito } from './detalleCarrito'
import { codigoDeError, type CodigoError } from './errores'
import { FotoArticulo } from './FotoArticulo'
import { contarArticulos, type Carrito } from './tipos'
import estilos from './Reservas.module.css'

export function PaginaRevision() {
  const { t } = useTranslation('reservas')
  const { estado, carrito } = useCarrito()
  const [enviada, setEnviada] = useState(false)
  return (
    <div className={estilos.pagina}>
      <Link className={estilos.volver} to="/carrito">
        <span aria-hidden="true">←</span> {t('revision.volver')}
      </Link>
      <h1>{t('revision.titulo')}</h1>
      {estado === 'error' && <ErrorPantalla mensaje={t('carrito.error')} onReintentar={() => void recargarCarrito()} />}
      {estado === 'cargando' && <Cargando tarjetas={2} />}
      {estado === 'listo' &&
        (carrito.items.length > 0 && carrito.inicio && carrito.fin ? (
          <Contenido carrito={carrito} inicio={new Date(carrito.inicio)} fin={new Date(carrito.fin)} alEnviar={() => setEnviada(true)} />
        ) : (
          // Al enviar, el carrito queda vacío un instante antes de navegar: ahí no se regresa al carrito.
          !enviada && <Navigate to="/carrito" replace />
        ))}
    </div>
  )
}

function Contenido({ carrito, inicio, fin, alEnviar }: { carrito: Carrito; inicio: Date; fin: Date; alEnviar: () => void }) {
  const { t, i18n } = useTranslation('reservas')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const navegar = useNavigate()
  const { perfil, usuario, estadoCuenta } = useSession()
  const [nota, setNota] = useState(carrito.nota)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<CodigoError | null>(null)
  // Una clave por contenido: reintentar lo mismo no crea otra reserva; si el carrito cambia, es otro envío.
  const envio = useRef({ contenido: '', clave: '' })
  const carga = useCarga(JSON.stringify([carrito.items, carrito.inicio, carrito.fin]), () => detallarCarrito(carrito))

  if (carga.estado === 'cargando') return <Cargando tarjetas={2} />
  if (carga.estado === 'error') return <ErrorPantalla mensaje={t('carrito.error')} onReintentar={carga.reintentar} />

  const bloqueada = estadoCuenta === 'blocked'
  const hayProblemas = carga.datos.some((l) => l.problema !== null)
  const motivo = bloqueada ? t('errores.account_blocked') : hayProblemas ? t('carrito.hayProblemas') : undefined

  const enviar = async () => {
    if (enviando) return
    setEnviando(true)
    setError(null)
    const aEnviar = { ...carrito, nota: nota.trim() }
    const contenido = JSON.stringify(aEnviar)
    if (envio.current.contenido !== contenido) envio.current = { contenido, clave: crypto.randomUUID() }
    try {
      const id = await enviarSolicitud(aEnviar, envio.current.clave)
      alEnviar()
      await recargarCarrito() // la base ya lo vació
      await navegar(`/reservas/${id}/enviada`, { replace: true })
    } catch (e) {
      const codigo = codigoDeError(e)
      setError(codigo)
      setEnviando(false)
      if (codigo === 'unavailable') carga.reintentar()
      if (nota !== carrito.nota) void cambiarCarrito((c) => ({ ...c, nota })).catch(() => undefined)
    }
  }

  const momento = (f: Date) => `${formatearFechaCorta(f, idioma)}, ${formatearHora(f)}`
  return (
    <div className={estilos.dosColumnas}>
      <div className={estilos.columna}>
        <section className={estilos.caja} aria-labelledby="titulo-articulos">
          <h2 id="titulo-articulos">{t('articulos', { count: contarArticulos(carrito.items) })}</h2>
          <ul className={estilos.listaSimple}>
            {carga.datos.map((l) => (
              <li key={`${l.item.kind}-${l.item.id}`} className={estilos.fila}>
                <FotoArticulo foto={l.foto} alt={l.nombre} icono={l.icono} />
                <div>
                  <p className={estilos.nombre}>{l.nombre || t('carrito.yaNoExiste')}</p>
                  {l.unidad && <p className={estilos.secundario}>{t('unidad', { numero: l.unidad })}</p>}
                  {l.item.kind === 'stock_item' && (
                    <p className={estilos.secundario}>{t('cantidad', { cantidad: l.item.quantity })}</p>
                  )}
                  {l.problema && <p className={estilos.noLibre}>{t(`problemas.${l.problema}`)}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className={estilos.caja} aria-labelledby="titulo-reglas">
          <h2 id="titulo-reglas">{t('revision.reglas')}</h2>
          {/* [PROVISIONAL P-19] El cliente no ha entregado políticas: solo las reglas confirmadas del PRD. */}
          <ul className={estilos.reglas}>
            <li>{t('revision.reglaRetiro')}</li>
            <li>{t('revision.reglaCancelar')}</li>
            <li>{t('revision.reglaAtraso')}</li>
          </ul>
        </section>
      </div>
      <aside className={estilos.resumen} aria-label={t('resumen')}>
        <h2>{t('resumen')}</h2>
        <dl className={estilos.datos}>
          <div><dt>{t('estudiante')}</dt><dd>{perfil?.nombre}</dd></div>
          <div><dt>{t('correo')}</dt><dd>{perfil?.correo ?? usuario?.email}</dd></div>
          <div><dt>{t('retiro')}</dt><dd className="numeros">{momento(inicio)}</dd></div>
          <div><dt>{t('devolucion')}</dt><dd className="numeros">{momento(fin)}</dd></div>
        </dl>
        <label className={estilos.campoNota}>
          <span>{t('nota.etiqueta')}</span>
          <textarea rows={3} maxLength={280} value={nota} onChange={(e) => setNota(e.target.value)} />
          <span className={`numeros ${estilos.secundario}`}>{nota.length}/280</span>
        </label>
        {error && <p className={estilos.mensajeError} role="alert">{t(`errores.${error}`)}</p>}
        <div className={estilos.accionFija}>
          <Boton ancho cargando={enviando} disabled={motivo !== undefined} motivoDesactivado={motivo} onClick={() => void enviar()}>
            {t('revision.enviar')}
          </Boton>
        </div>
      </aside>
    </div>
  )
}
