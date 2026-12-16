// Carril B. Explorar (DESIGN.md §6 y §7): primero la fecha (D-30); con fecha, pestañas Productos / Kits,
// buscador, chips y cuadrícula de tarjetas. Estado de URL: ?inicio&fin&vista&categoria&tipo&q.
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { useFeriados } from '../reservas/feriados'
import { Aviso } from './Aviso'
import { cargarCatalogo, type Catalogo, type EquipoCatalogo, type KitCatalogo } from './api'
import { consultarDisponibilidad, type Disponibilidad } from './disponibilidad'
import { estadoEquipo, normalizar, tipoIconoDeCategoria, type EstadoVisible } from './estadoArticulo'
import { conFranja, leerFranja, type Franja } from './fechaUrl'
import { detalleKit, formatearFranja, idiomaDe } from './formato'
import { fotosDe } from './fotos'
import { IconoArticulo, IconoBuscar, IconoCalendario, type TipoIcono } from './Iconos'
import { validarFranja } from './horario'
import { SelectorFecha } from './SelectorFecha'
import { TarjetaArticulo } from './TarjetaArticulo'
import { useCarga } from './useCarga'
import estilos from './PaginaExplorar.module.css'

type Vista = 'productos' | 'kits'
type TipoKit = 'kit' | 'space'

interface Datos {
  catalogo: Catalogo
  disponibilidad: Disponibilidad
}

async function cargarTodo(franja: Franja): Promise<Datos> {
  const catalogo = await cargarCatalogo()
  const disponibilidad = await consultarDisponibilidad(franja, { equipos: catalogo.equipos, kits: catalogo.kits })
  return { catalogo, disponibilidad }
}

export function PaginaExplorar() {
  const { t, i18n } = useTranslation('catalogo')
  const [params, setParams] = useSearchParams()
  const { pathname, search, state } = useLocation()
  const navegar = useNavigate()
  // Viene del detalle tras "Agregar al carrito". Al cerrarse se borra, para que no reaparezca al recargar.
  const agregado = (state as { agregado?: boolean } | null)?.agregado === true
  // El detalle suele estar bajado hasta el botón: se vuelve al inicio del catálogo.
  useEffect(() => {
    if (agregado) document.documentElement.scrollTop = 0
  }, [agregado])
  const cerrarAviso = useCallback(() => void navegar({ pathname, search }, { replace: true }), [navegar, pathname, search])
  const feriados = useFeriados()
  const franjaUrl = leerFranja(params)
  // Una franja de la URL (enlace viejo, pestaña reabierta, franja de computadora) se vuelve a validar:
  // si ya pasó o cae fuera de horario, se trata como sin fecha y se dice por qué (RN-15, CA-4, CA-6).
  const errorFranja = franjaUrl ? validarFranja(franjaUrl.inicio, franjaUrl.fin, { ahora: new Date(), feriados }) : null
  const franja = errorFranja ? null : franjaUrl
  const [cambiandoFecha, setCambiandoFecha] = useState(false)

  const cambiarParams = (cambios: Record<string, string | null>) => {
    setParams(
      (previos) => {
        const nuevos = new URLSearchParams(previos)
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor === null || valor === '') nuevos.delete(clave)
          else nuevos.set(clave, valor)
        }
        return nuevos
      },
      { replace: true },
    )
  }

  const elegirFecha = (f: Franja) => {
    cambiarParams({ inicio: f.inicio.toISOString(), fin: f.fin.toISOString() })
    setCambiandoFecha(false)
  }

  return (
    <div className={estilos.pagina}>
      <h1>{t('explorar.titulo')}</h1>
      {agregado && <Aviso mensaje={t('detalle.agregado')} onCerrar={cerrarAviso} />}
      {franja ? (
        <>
          <div className={estilos.franja}>
            <p className={`numeros ${estilos.textoFranja}`}>
              <IconoCalendario tamano={20} />
              <span>{formatearFranja(franja, idiomaDe(i18n.resolvedLanguage), t)}</span>
            </p>
            <Boton variante="texto" aria-expanded={cambiandoFecha} onClick={() => setCambiandoFecha((c) => !c)}>
              {t('fecha.cambiar')}
            </Boton>
          </div>
          {cambiandoFecha && <SelectorFecha franja={franja} onElegir={elegirFecha} textoBoton={t('fecha.aplicar')} />}
          <Catalogo franja={franja} params={params} cambiarParams={cambiarParams} />
        </>
      ) : (
        <section className={estilos.sinFecha} aria-label={t('fecha.titulo')}>
          {errorFranja ? (
            <p className={estilos.errorFranja} role="alert">
              <span aria-hidden="true">⚠ </span>
              {t(`fecha.errores.${errorFranja}`)}
            </p>
          ) : (
            <p>{t('explorar.sinFecha')}</p>
          )}
          <SelectorFecha franja={null} onElegir={elegirFecha} />
        </section>
      )}
    </div>
  )
}

interface CatalogoProps {
  franja: Franja
  params: URLSearchParams
  cambiarParams: (cambios: Record<string, string | null>) => void
}

function Catalogo({ franja, params, cambiarParams }: CatalogoProps) {
  const { t } = useTranslation('catalogo')
  const carga = useCarga(`${franja.inicio.toISOString()}|${franja.fin.toISOString()}`, () => cargarTodo(franja))
  const vista: Vista = params.get('vista') === 'kits' ? 'kits' : 'productos'
  const consulta = params.get('q') ?? ''
  const categoria = params.get('categoria')
  const tipo = params.get('tipo')

  if (carga.estado === 'cargando') return <Cargando tarjetas={6} />
  if (carga.estado === 'error') return <ErrorPantalla mensaje={t('explorar.error')} onReintentar={carga.reintentar} />
  const { catalogo, disponibilidad } = carga.datos

  const texto = normalizar(consulta)
  const coincide = (nombre: string | null) => normalizar(nombre ?? '').includes(texto)

  const equipos = catalogo.equipos.filter(
    (e) => coincide(e.name) && (!categoria || String(e.category_id) === categoria),
  )
  const kits = catalogo.kits.filter((k) => coincide(k.name) && (!tipo || k.kind === tipo))
  const visibles = vista === 'productos' ? equipos.length : kits.length

  const categoriasConEquipos = catalogo.categorias.filter((c) => catalogo.equipos.some((e) => e.category_id === c.id))
  const chips: { valor: string | null; texto: string; foto?: string | null; icono?: TipoIcono }[] =
    vista === 'productos'
      ? [{ valor: null, texto: t('explorar.todo') }, ...categoriasConEquipos.map((c) => ({
          valor: String(c.id),
          texto: c.name,
          foto: catalogo.equipos.filter((equipo) => equipo.category_id === c.id)
            .flatMap((equipo) => fotosDe(equipo.images, equipo.image_url).slice(0, 1))[0],
          icono: tipoIconoDeCategoria(c.name),
        }))]
      : [
          { valor: null, texto: t('explorar.todo') },
          { valor: 'kit' as TipoKit, texto: t('explorar.soloKits') },
          { valor: 'space' as TipoKit, texto: t('explorar.espacios') },
        ]
  // Los filtros viajan al detalle para que "Volver a Explorar" deje todo igual.
  const filtros: Record<string, string> = {}
  for (const clave of ['vista', 'categoria', 'tipo', 'q']) {
    const valor = params.get(clave)
    if (valor) filtros[clave] = valor
  }
  const chipActivo = vista === 'productos' ? categoria : tipo
  const claveChip = vista === 'productos' ? 'categoria' : 'tipo'

  return (
    <div className={estilos.catalogo}>
      <div className={estilos.pestanas} role="group" aria-label={t('explorar.tipo')}>
        {(['productos', 'kits'] as const).map((v) => (
          <button
            key={v}
            type="button"
            className={estilos.pestana}
            aria-pressed={vista === v}
            onClick={() => cambiarParams({ vista: v, categoria: null, tipo: null })}
          >
            {t(`explorar.${v}`)}
          </button>
        ))}
      </div>

      <label className={estilos.buscador}>
        <span className="solo-lector">{t('explorar.etiquetaBuscar')}</span>
        <IconoBuscar />
        <input
          type="search"
          className={estilos.entradaBuscar}
          placeholder={t('explorar.buscar')}
          value={consulta}
          onChange={(e) => cambiarParams({ q: e.target.value })}
        />
      </label>

      <div className={estilos.chips} role="group" aria-label={t('explorar.chips')}>
        {chips.map((chip) => (
          <button
            key={chip.valor ?? 'todo'}
            type="button"
            className={estilos.chip}
            aria-pressed={(chipActivo ?? null) === chip.valor}
            onClick={() => cambiarParams({ [claveChip]: chip.valor })}
          >
            {chip.icono && (
              <span className={estilos.miniaturaChip}>
                <IconoArticulo tipo={chip.icono} tamano={20} />
                {chip.foto && <img src={chip.foto} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true }} />}
              </span>
            )}
            {chip.texto}
          </button>
        ))}
      </div>

      <p className={estilos.resultados} aria-live="polite">
        {t('explorar.resultados', { count: visibles })}
      </p>

      {visibles === 0 ? (
        <Vacio
          mensaje={t('explorar.vacio')}
          textoAccion={t('explorar.verTodo')}
          onAccion={() => cambiarParams({ q: null, categoria: null, tipo: null })}
        />
      ) : (
        <ul className={estilos.rejilla}>
          {vista === 'productos'
            ? equipos.map((e) => (
                <TarjetaEquipo key={e.id} equipo={e} franja={franja} filtros={filtros} disponibilidad={disponibilidad} />
              ))
            : kits.map((k) => <TarjetaKit key={k.id} kit={k} franja={franja} filtros={filtros} disponibilidad={disponibilidad} />)}
        </ul>
      )}
    </div>
  )
}

interface PropsTarjeta {
  franja: Franja
  filtros: Record<string, string>
  disponibilidad: Disponibilidad
}

function TarjetaEquipo({ equipo, franja, filtros, disponibilidad }: PropsTarjeta & { equipo: EquipoCatalogo }) {
  const libres = disponibilidad.libresPorEquipo.get(equipo.id ?? -1) ?? 0
  return (
    <li>
      <TarjetaArticulo
        href={conFranja(`/explorar/equipo/${equipo.id}`, franja, filtros)}
        nombre={equipo.name ?? ''}
        foto={fotosDe(equipo.images, equipo.image_url)[0] ?? null}
        icono={tipoIconoDeCategoria(equipo.category)}
        estado={estadoEquipo(equipo, libres)}
      />
    </li>
  )
}

function TarjetaKit({ kit, franja, filtros, disponibilidad }: PropsTarjeta & { kit: KitCatalogo }) {
  const { t } = useTranslation('catalogo')
  const libre = disponibilidad.kitLibre.get(kit.id ?? -1) ?? kit.is_available === true
  const estado: EstadoVisible = libre ? 'available' : 'occupied'
  return (
    <li>
      <TarjetaArticulo
        href={conFranja(`/explorar/kit/${kit.id}`, franja, filtros)}
        nombre={kit.name ?? ''}
        foto={kit.image_url}
        icono={kit.kind === 'space' ? 'espacio' : 'kit'}
        estado={estado}
        detalle={detalleKit(kit, t)}
      />
    </li>
  )
}
