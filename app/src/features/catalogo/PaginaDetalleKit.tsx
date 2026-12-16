// Carril B. Detalle de un kit o de un espacio (DESIGN.md §7). Ruta /explorar/kit/:id?inicio&fin.
// Kit: "Incluye N piezas" y la lista; libre solo si todas sus piezas lo están (P-18).
// Espacio: capacidad ("Capacidad por confirmar" si no hay dato). Se agrega como tipo 'kit'.
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { useFeriados } from '../reservas/feriados'
import { cargarKit, type KitCatalogo } from './api'
import type { ArticuloParaCarrito } from './carrito'
import { consultarDisponibilidad, type Disponibilidad } from './disponibilidad'
import { EtiquetaUnidad } from './EtiquetaUnidad'
import type { Franja } from './fechaUrl'
import { detalleKit } from './formato'
import { validarFranja } from './horario'
import { Galeria } from './Galeria'
import { BotonAgregar, Cabecera, EnlaceVolver, FranjaDetalle } from './MarcoDetalle'
import { NoExiste } from './NoExiste'
import { useCarga } from './useCarga'
import { useFranjaUrl } from './useFranjaUrl'
import estilos from './PaginaDetalle.module.css'

interface Datos {
  kit: KitCatalogo | null
  disponibilidad: Disponibilidad | null
}

async function cargar(id: number, franja: Franja | null): Promise<Datos> {
  // /explorar/kit/abc: no existe, sin consultar la base (CA-15).
  if (!Number.isInteger(id) || id <= 0) return { kit: null, disponibilidad: null }
  const kit = await cargarKit(id)
  if (!kit || !franja) return { kit, disponibilidad: null }
  const disponibilidad = await consultarDisponibilidad(franja, { equipos: [], kits: [kit] })
  return { kit, disponibilidad }
}

interface Pieza {
  product?: unknown
  quantity?: unknown
}

export function PaginaDetalleKit() {
  const { t } = useTranslation('catalogo')
  const id = Number(useParams().id)
  const feriados = useFeriados()
  const [franja, cambiarFranja] = useFranjaUrl()
  const clave = `kit-${id}|${franja?.inicio.toISOString() ?? ''}|${franja?.fin.toISOString() ?? ''}`
  const carga = useCarga(clave, () => cargar(id, franja))

  if (carga.estado !== 'listo' || !carga.datos.kit) {
    return (
      <div className={estilos.pagina}>
        <EnlaceVolver franja={franja} />
        {carga.estado === 'cargando' && <Cargando tarjetas={2} />}
        {carga.estado === 'error' && <ErrorPantalla mensaje={t('detalle.error')} onReintentar={carga.reintentar} />}
        {carga.estado === 'listo' && <NoExiste franja={franja} />}
      </div>
    )
  }

  const { kit, disponibilidad } = carga.datos
  const libre = disponibilidad?.kitLibre.get(kit.id ?? -1) ?? kit.is_available === true
  const piezas = (Array.isArray(kit.items) ? (kit.items as Pieza[]) : []).filter((p) => typeof p.product === 'string')

  // La franja de la URL se vuelve a validar: kits y espacios siguen el horario laboral (RN-15).
  const errorFranja = franja ? validarFranja(franja.inicio, franja.fin, { ahora: new Date(), feriados }) : null

  let motivo: string | null = null
  if (!franja) motivo = t('detalle.motivoFecha')
  else if (errorFranja) motivo = t(`fecha.errores.${errorFranja}`)
  else if (!libre) motivo = t('detalle.motivoNoDisponible')
  const articulo: ArticuloParaCarrito | null =
    franja && motivo === null && kit.id !== null
      ? { tipo: 'kit', id: kit.id, cantidad: 1, inicio: franja.inicio.toISOString(), fin: franja.fin.toISOString() }
      : null

  return (
    <div className={estilos.pagina}>
      <EnlaceVolver franja={franja} />
      <div className={estilos.galeria}>
        <Galeria fotos={kit.image_url ? [kit.image_url] : []} nombre={kit.name ?? ''} icono={kit.kind === 'space' ? 'espacio' : 'kit'} />
      </div>
      <Cabecera nombre={kit.name ?? ''} estado={<EtiquetaUnidad estado={libre ? 'available' : 'occupied'} />}>
        <p className={estilos.dato}>{detalleKit(kit, t)}</p>
        {kit.description && <p className={estilos.descripcion}>{kit.description}</p>}
      </Cabecera>
      <FranjaDetalle franja={franja} onCambiar={cambiarFranja} />
      {kit.kind !== 'space' && piezas.length > 0 && (
        <section className={estilos.piezas} aria-labelledby="titulo-piezas">
          <h2 id="titulo-piezas">{t('detalle.incluye')}</h2>
          <ul>
            {piezas.map((p, i) => (
              <li key={i}>{t('detalle.pieza', { cantidad: Number(p.quantity) || 1, nombre: String(p.product) })}</li>
            ))}
          </ul>
        </section>
      )}
      <BotonAgregar articulo={articulo} motivo={motivo} />
    </div>
  )
}
