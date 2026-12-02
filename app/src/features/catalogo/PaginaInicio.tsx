// Carril B. Inicio del estudiante (DESIGN.md §7): saludo, "¿Qué necesitas reservar?", la fila
// "Selecciona la fecha" primero (D-30), el banner y "Explora por categoría" (Equipos, Kits, Espacios).
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { conFranja, leerFranja } from './fechaUrl'
import { formatearFranja, idiomaDe } from './formato'
import { IconoArticulo, IconoCalendario, IconoFlecha, type TipoIcono } from './Iconos'
import { SelectorFecha } from './SelectorFecha'
import estilos from './PaginaInicio.module.css'

/** Nombre para el saludo: el de la sesión (user_metadata). No lee `profiles` (es del carril A). */
function nombreDe(metadatos: Record<string, unknown> | undefined): string | null {
  const nombre = metadatos?.full_name ?? metadatos?.name
  return typeof nombre === 'string' && nombre.trim() ? nombre.trim() : null
}

export function PaginaInicio() {
  const { t, i18n } = useTranslation('catalogo')
  const { usuario } = useSession()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const franja = leerFranja(params)
  const [abierto, setAbierto] = useState(false)
  const nombre = nombreDe(usuario?.user_metadata)

  const categorias: { clave: string; extra: Record<string, string>; icono: TipoIcono }[] = [
    { clave: 'equipos', extra: { vista: 'productos' }, icono: 'camara' },
    { clave: 'kits', extra: { vista: 'kits', tipo: 'kit' }, icono: 'kit' },
    { clave: 'espacios', extra: { vista: 'kits', tipo: 'space' }, icono: 'espacio' },
  ]

  return (
    <div className={estilos.pagina}>
      <header className={estilos.cabecera}>
        <p className={estilos.saludo}>{nombre ? t('inicio.saludoNombre', { nombre }) : t('inicio.saludo')}</p>
        <h1>{t('inicio.titulo')}</h1>
      </header>

      <section className={estilos.fecha} aria-label={t('fecha.titulo')}>
        <button
          type="button"
          className={estilos.filaFecha}
          aria-expanded={abierto}
          onClick={() => setAbierto((a) => !a)}
        >
          <span className={estilos.iconoRojo}>
            <IconoCalendario />
          </span>
          <span className={estilos.textoFila}>
            <span className={estilos.tituloFila}>{t('fecha.titulo')}</span>
            {franja && <span className={estilos.resumen}>{formatearFranja(franja, idiomaDe(i18n.resolvedLanguage), t)}</span>}
          </span>
          <IconoFlecha abierta={abierto} />
        </button>
        {abierto && <SelectorFecha franja={franja} onElegir={(f) => void navegar(conFranja('/explorar', f))} />}
      </section>

      {/* Banner fijo (no rota; DESIGN.md §10 reducir movimiento). */}
      <div className={estilos.banner}>
        <p>{t('inicio.banner')}</p>
      </div>

      <section className={estilos.categorias} aria-labelledby="titulo-categorias">
        <h2 id="titulo-categorias">{t('inicio.categorias')}</h2>
        <ul className={estilos.listaCategorias}>
          {categorias.map((c) => (
            <li key={c.clave}>
              <Link className={estilos.categoria} to={conFranja('/explorar', franja, c.extra)}>
                <IconoArticulo tipo={c.icono} tamano={32} />
                <span>{t(`inicio.${c.clave}`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
