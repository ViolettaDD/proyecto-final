// Carril B. Detalle del equipo y elección de unidad (DESIGN.md §7). Ruta /explorar/equipo/:id?inicio&fin.
// Máx. 2 fotos (RN-26); cuadros de unidad (RN-12) donde Ocupado y Mantenimiento no se tocan (RN-25);
// o contador para equipos sin número; "Agregar al carrito" manda un ArticuloParaCarrito al adaptador de C.
import { useState } from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ErrorPantalla, Cargando } from '../../components/EstadosPantalla'
import { useFeriados } from '../reservas/feriados'
import { cargarEquipo, type DetalleEquipo } from './api'
import type { ArticuloParaCarrito } from './carrito'
import { CuadrosUnidad, type CuadroUnidad } from './CuadrosUnidad'
import { Contador } from './Contador'
import { consultarDisponibilidad, type Disponibilidad } from './disponibilidad'
import { estadoEquipo, estadoUnidad, numeroDeUnidad, tipoIconoDeCategoria } from './estadoArticulo'
import { validarFranja } from './horario'
import { EtiquetaUnidad } from './EtiquetaUnidad'
import type { Franja } from './fechaUrl'
import { fotosDe } from './fotos'
import { Galeria } from './Galeria'
import { BotonAgregar, Cabecera, EnlaceVolver, FranjaDetalle } from './MarcoDetalle'
import { NoExiste } from './NoExiste'
import { useCarga } from './useCarga'
import { useFranjaUrl } from './useFranjaUrl'
import estilos from './PaginaDetalle.module.css'

interface Datos {
  detalle: DetalleEquipo | null
  disponibilidad: Disponibilidad | null
}

async function cargar(id: number, franja: Franja | null): Promise<Datos> {
  // /explorar/equipo/abc: no existe, sin consultar la base (CA-15).
  if (!Number.isInteger(id) || id <= 0) return { detalle: null, disponibilidad: null }
  const detalle = await cargarEquipo(id)
  if (!detalle || !franja) return { detalle, disponibilidad: null }
  const disponibilidad = await consultarDisponibilidad(franja, { equipos: [detalle.equipo], kits: [] })
  return { detalle, disponibilidad }
}

export function PaginaDetalleEquipo() {
  const { t } = useTranslation('catalogo')
  const id = Number(useParams().id)
  const [franja, cambiarFranja] = useFranjaUrl()
  const clave = `equipo-${id}|${franja?.inicio.toISOString() ?? ''}|${franja?.fin.toISOString() ?? ''}`
  const carga = useCarga(clave, () => cargar(id, franja))

  return (
    <div className={estilos.pagina}>
      <EnlaceVolver franja={franja} />
      {carga.estado === 'cargando' && <Cargando tarjetas={2} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('detalle.error')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' &&
        (carga.datos.detalle ? (
          <Contenido
            key={clave}
            detalle={carga.datos.detalle}
            disponibilidad={carga.datos.disponibilidad}
            franja={franja}
            cambiarFranja={cambiarFranja}
          />
        ) : (
          <NoExiste franja={franja} />
        ))}
    </div>
  )
}

interface ContenidoProps {
  detalle: DetalleEquipo
  disponibilidad: Disponibilidad | null
  franja: Franja | null
  cambiarFranja: (f: Franja) => void
}

function Contenido({ detalle, disponibilidad, franja, cambiarFranja }: ContenidoProps) {
  const { t } = useTranslation('catalogo')
  const feriados = useFeriados()
  const { equipo, unidades, stock } = detalle
  const nombre = equipo.name ?? ''
  const ocupadas = disponibilidad?.unidadesOcupadas ?? new Set<number>()
  const cuadros: CuadroUnidad[] = unidades.map((u, i) => ({
    id: u.id,
    numero: numeroDeUnidad(u.name, i),
    estado: estadoUnidad(u, ocupadas),
  }))
  const porUnidad = cuadros.length > 0
  const libresStock = stock
    ? Math.min(stock.quantity, disponibilidad?.libresPorEquipo.get(equipo.id ?? -1) ?? stock.quantity)
    : 0
  const libres = porUnidad ? cuadros.filter((c) => c.estado === 'available').length : libresStock

  const [elegida, setElegida] = useState<number | null>(null)
  const [cantidad, setCantidad] = useState(1)

  // La franja de la URL se vuelve a validar (RN-15; RN-16 si es computadora).
  const errorFranja = franja
    ? validarFranja(franja.inicio, franja.fin, { ahora: new Date(), feriados, fueraDeHorario: equipo.after_hours_allowed === true })
    : null

  let motivo: string | null = null
  if (!franja) motivo = t('detalle.motivoFecha')
  else if (errorFranja) motivo = t(`fecha.errores.${errorFranja}`)
  else if (libres === 0) motivo = t('detalle.motivoNoDisponible')
  else if (porUnidad && elegida === null) motivo = t('detalle.motivoUnidad')

  let articulo: ArticuloParaCarrito | null = null
  if (franja && motivo === null) {
    const rango = { inicio: franja.inicio.toISOString(), fin: franja.fin.toISOString() }
    if (porUnidad && elegida !== null) articulo = { tipo: 'asset', id: elegida, cantidad: 1, ...rango }
    else if (!porUnidad && stock) articulo = { tipo: 'stock_item', id: stock.id, cantidad: Math.min(cantidad, libres), ...rango }
  }

  return (
    <>
      <div className={estilos.galeria}>
        <Galeria fotos={fotosDe(equipo.images, equipo.image_url)} nombre={nombre} icono={tipoIconoDeCategoria(equipo.category)} />
      </div>
      <Cabecera nombre={nombre} estado={<EtiquetaUnidad estado={estadoEquipo(equipo, libres)} />}>
        {equipo.description && <p className={estilos.descripcion}>{equipo.description}</p>}
      </Cabecera>
      {/* RN-16: las computadoras se pueden reservar fuera de horario. */}
      <FranjaDetalle franja={franja} onCambiar={cambiarFranja} fueraDeHorario={equipo.after_hours_allowed === true} />
      {porUnidad ? (
        <CuadrosUnidad unidades={cuadros} nombreEquipo={nombre} elegida={elegida} onElegir={setElegida} />
      ) : (
        stock && libres > 0 && <Contador valor={Math.min(cantidad, libres)} max={libres} onCambio={setCantidad} />
      )}
      <BotonAgregar articulo={articulo} motivo={motivo} />
    </>
  )
}
