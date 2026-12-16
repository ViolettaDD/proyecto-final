// Carril C. Carrito (DESIGN.md §7). Un solo periodo y una sola solicitud (RN-05); no se vacía solo (RN-08).
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { Contador } from '../catalogo/Contador'
import { conFranja } from '../catalogo/fechaUrl'
import { formatearFranja, idiomaDe } from '../catalogo/formato'
import { SelectorFecha } from '../catalogo/SelectorFecha'
import { useCarga } from '../catalogo/useCarga'
import { cambiarCarrito, recargarCarrito, useCarrito } from './carrito'
import { detallarCarrito, type LineaCarrito } from './detalleCarrito'
import { FotoArticulo } from './FotoArticulo'
import { Icono } from './Iconos'
import { contarArticulos, type Carrito } from './tipos'
import estilos from './Reservas.module.css'

export function PaginaCarrito() {
  const { t } = useTranslation('reservas')
  const navegar = useNavigate()
  const { estado, carrito } = useCarrito()
  const total = contarArticulos(carrito.items)

  return (
    <div className={estilos.pagina}>
      <header className={estilos.cabeceraPagina}>
        <h1>{t('carrito.titulo', { count: total })}</h1>
      </header>
      {estado === 'cargando' && <Cargando tarjetas={2} />}
      {estado === 'error' && <ErrorPantalla mensaje={t('carrito.error')} onReintentar={() => void recargarCarrito()} />}
      {estado === 'listo' &&
        (carrito.items.length === 0 ? (
          <Vacio
            icono={<Icono nombre="carrito" tamano={48} />}
            mensaje={t('carrito.vacio')}
            textoAccion={t('explorarEquipos')}
            onAccion={() => void navegar('/explorar')}
          />
        ) : (
          <Contenido carrito={carrito} total={total} />
        ))}
    </div>
  )
}

function Contenido({ carrito, total }: { carrito: Carrito; total: number }) {
  const { t, i18n } = useTranslation(['reservas', 'catalogo'])
  const navegar = useNavigate()
  const [cambiandoFecha, setCambiandoFecha] = useState(false)
  const [vaciando, setVaciando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState(false)
  const [nota, setNota] = useState(carrito.nota)
  const carga = useCarga(JSON.stringify([carrito.items, carrito.inicio, carrito.fin]), () => detallarCarrito(carrito))
  // Mientras se recalcula tras un cambio se deja lo anterior a la vista, sin parpadeo.
  const [vistas, setVistas] = useState<LineaCarrito[] | null>(null)
  if (carga.estado === 'listo' && carga.datos !== vistas) setVistas(carga.datos)

  const franja = carrito.inicio && carrito.fin ? { inicio: new Date(carrito.inicio), fin: new Date(carrito.fin) } : null
  // El horario de cada artículo (RN-13, RN-15, RN-16) lo revisa la base; aquí solo si el retiro ya pasó.
  const pasada = franja !== null && franja.inicio < new Date()
  const conProblemas = carga.estado === 'listo' && carga.datos.some((l) => l.problema !== null)

  const cambiar = async (cambio: (c: Carrito) => Carrito) => {
    setErrorGuardar(false)
    try {
      await cambiarCarrito(cambio)
    } catch {
      setErrorGuardar(true)
    }
  }

  let motivo: string | undefined
  if (!franja) motivo = t('reservas:carrito.faltaFecha')
  else if (pasada) motivo = t('reservas:errores.past_start')
  else if (conProblemas) motivo = t('reservas:carrito.hayProblemas')

  if (carga.estado === 'error') return <ErrorPantalla mensaje={t('reservas:carrito.error')} onReintentar={carga.reintentar} />
  if (!vistas) return <Cargando tarjetas={2} />

  return (
    <div className={estilos.dosColumnas}>
      <div className={estilos.columna}>
        <section className={estilos.caja} aria-label={t('reservas:periodo')}>
          <h2 className={estilos.tituloSeccion}>{t('reservas:periodo')}</h2>
          <div className={estilos.entre}>
            <p className="numeros">
              {franja ? formatearFranja(franja, idiomaDe(i18n.resolvedLanguage), t) : t('reservas:carrito.faltaFecha')}
            </p>
            <Boton variante="texto" aria-expanded={cambiandoFecha} onClick={() => setCambiandoFecha((v) => !v)}>
              {t('catalogo:fecha.cambiar')}
            </Boton>
          </div>
          {cambiandoFecha && (
            <SelectorFecha
              franja={franja}
              textoBoton={t('catalogo:fecha.aplicar')}
              onElegir={(f) => {
                setCambiandoFecha(false)
                void cambiar((c) => ({ ...c, inicio: f.inicio.toISOString(), fin: f.fin.toISOString() }))
              }}
            />
          )}
        </section>

        {errorGuardar && (
          <p className={estilos.mensajeError} role="alert">
            {t('reservas:carrito.errorGuardar')}
          </p>
        )}

        <ul className={estilos.listaCarrito} aria-busy={carga.estado === 'cargando'}>
          {vistas.map((linea) => (
            <Linea key={`${linea.item.kind}-${linea.item.id}`} linea={linea} cambiar={cambiar} />
          ))}
        </ul>

        <div className={estilos.entre}>
          <Boton variante="texto" onClick={() => void navegar(conFranja('/explorar', franja))}>
            {t('reservas:carrito.seguirExplorando')}
          </Boton>
          {!vaciando && (
            <Boton variante="texto" onClick={() => setVaciando(true)}>
              {t('reservas:carrito.vaciar')}
            </Boton>
          )}
        </div>
        {vaciando && (
          <div className={estilos.confirmar} role="group" aria-label={t('reservas:carrito.confirmarVaciar')}>
            <p>{t('reservas:carrito.confirmarVaciar')}</p>
            <div className={estilos.botones}>
              <Boton variante="peligro" onClick={() => void cambiar((c) => ({ ...c, items: [] }))}>
                {t('reservas:carrito.siVaciar')}
              </Boton>
              <Boton variante="texto" onClick={() => setVaciando(false)}>
                {t('reservas:no')}
              </Boton>
            </div>
          </div>
        )}
      </div>

      <aside className={estilos.resumen} aria-label={t('reservas:resumen')}>
        <div className={estilos.cabeceraResumen}>
          <h2>{t('reservas:resumen')}</h2>
          <p className="numeros">{t('reservas:articulos', { count: total })}</p>
        </div>
        <label className={estilos.campoNota}>
          <span>{t('reservas:nota.etiqueta')}</span>
          <textarea
            rows={3}
            maxLength={280}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            onBlur={() => nota !== carrito.nota && void cambiar((c) => ({ ...c, nota }))}
          />
          <span className={`numeros ${estilos.secundario}`}>{nota.length}/280</span>
        </label>
        <p className={estilos.info}>
          <Icono nombre="info" />
          <span>{t('reservas:carrito.unaSolicitud')}</span>
        </p>
        <div className={estilos.accionFija}>
          <Boton ancho disabled={motivo !== undefined || carga.estado !== 'listo'} motivoDesactivado={motivo}
            onClick={() => void navegar('/carrito/revision')}>
            {t('reservas:carrito.continuar')}
          </Boton>
        </div>
        <p className={estilos.secundario}>{t('reservas:carrito.seGuarda')}</p>
      </aside>
    </div>
  )
}

function Linea({ linea, cambiar }: { linea: LineaCarrito; cambiar: (c: (x: Carrito) => Carrito) => Promise<void> }) {
  const { t } = useTranslation(['reservas', 'common'])
  const [quitando, setQuitando] = useState(false)
  const { item, problema } = linea
  const nombre = linea.nombre || t('reservas:carrito.yaNoExiste')
  const esEste = (i: Carrito['items'][number]) => i.kind === item.kind && i.id === item.id

  return (
    <li className={estilos.linea}>
      <FotoArticulo foto={linea.foto} alt={nombre} icono={linea.icono} />
      <div className={estilos.cuerpoLinea}>
        <h2 className={estilos.nombre}>{nombre}</h2>
        {linea.unidades.length > 1 ? (
          <label className={estilos.selectorUnidad}>
            <span>{t('reservas:unidadEtiqueta')}</span>
            <select
              value={item.id}
              onChange={(e) => {
                const id = Number(e.target.value)
                void cambiar((c) => ({
                  ...c,
                  items: c.items.some((i) => i.kind === 'asset' && i.id === id) // ya está: no se duplica
                    ? c.items
                    : c.items.map((i) => (esEste(i) ? { ...i, id } : i)),
                }))
              }}
            >
              {linea.unidades.map((u) => (
                <option key={u.id} value={u.id} disabled={u.id !== item.id && u.estado !== 'available'}>
                  {u.numero} · {t(`common:estados.unidad.${u.estado}`)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          linea.unidad && <p className={estilos.secundario}>{t('reservas:unidad', { numero: linea.unidad })}</p>
        )}
        {item.kind === 'stock_item' && (
          <Contador
            valor={item.quantity}
            max={linea.maximo}
            onCambio={(quantity) =>
              void cambiar((c) => ({ ...c, items: c.items.map((i) => (esEste(i) ? { ...i, quantity } : i)) }))
            }
          />
        )}
        <p className={problema ? estilos.noLibre : estilos.libre}>
          {problema ? t(`reservas:problemas.${problema}`) : t('common:estados.unidad.available')}
        </p>
        {quitando && (
          <div className={estilos.botones} role="group" aria-label={t('reservas:carrito.quitar', { nombre })}>
            <Boton variante="peligro" onClick={() => void cambiar((c) => ({ ...c, items: c.items.filter((i) => !esEste(i)) }))}>
              {t('reservas:carrito.siQuitar')}
            </Boton>
            <Boton variante="texto" onClick={() => setQuitando(false)}>
              {t('reservas:no')}
            </Boton>
          </div>
        )}
      </div>
      {!quitando && (
        <button type="button" className={estilos.botonIcono} aria-label={t('reservas:carrito.quitar', { nombre })}
          onClick={() => setQuitando(true)}>
          <Icono nombre="basurero" />
        </button>
      )}
    </li>
  )
}
