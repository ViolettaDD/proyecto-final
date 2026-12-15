// Perfil del estudiante (spec 01 §10, H-3). P-24: el bloqueado entra y ve todo; solo no envía solicitudes.
import { useEffect } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { useSession, type PerfilSesion } from '../../app/AuthProvider'
import { RUTA_CLAVE } from '../../app/tipos'
import type { EstadoCuenta } from '../../lib/estados'
import { formatearFechaCorta, type Idioma } from '../../lib/fechas'
import { EtiquetaCuenta } from './EtiquetaCuenta'
import estilos from './PaginaPerfil.module.css'

export interface VistaPerfilProps {
  perfil: PerfilSesion | null
  estadoCuenta: EstadoCuenta | null
  onCerrarSesion: () => void
  onReintentar: () => void
}

export function VistaPerfil({ perfil, estadoCuenta, onCerrarSesion, onReintentar }: VistaPerfilProps) {
  const { t, i18n } = useTranslation(['acceso', 'common'])
  const idioma: Idioma = i18n.language === 'en' ? 'en' : 'es'
  const fecha =
    estadoCuenta === 'blocked' && perfil?.bloqueadoHasta
      ? formatearFechaCorta(new Date(perfil.bloqueadoHasta), idioma)
      : null
  // Sin motivo conocido no se inventa uno.
  const avisoBloqueo =
    fecha === null
      ? null
      : perfil?.motivoBloqueo
        ? t('acceso:perfil.avisoBloqueo', { fecha, motivo: t(`acceso:cuenta.motivo.${perfil.motivoBloqueo}`) })
        : t('acceso:perfil.avisoBloqueoSinMotivo', { fecha })

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-perfil">
      <h1 id="titulo-perfil">{t('acceso:perfil.titulo')}</h1>

      {perfil && estadoCuenta ? (
        <>
          {avisoBloqueo && (
            <div className={estilos.aviso} role="note">
              <p>{avisoBloqueo}</p>
              <p>{t('acceso:perfil.avisoBloqueoAyuda')}</p>
            </div>
          )}
          <dl className={estilos.datos}>
            <div className={estilos.dato}>
              <dt>{t('acceso:perfil.estado')}</dt>
              <dd>
                <EtiquetaCuenta estado={estadoCuenta} bloqueadoHasta={perfil.bloqueadoHasta} />
              </dd>
            </div>
            <div className={estilos.dato}>
              <dt>{t('acceso:perfil.nombre')}</dt>
              <dd>{perfil.nombre}</dd>
            </div>
            <div className={estilos.dato}>
              <dt>{t('acceso:perfil.correo')}</dt>
              <dd>{perfil.correo}</dd>
            </div>
            <div className={estilos.dato}>
              <dt>{t('acceso:perfil.codigoBanner')}</dt>
              <dd className="numeros">{perfil.codigoBanner ?? t('acceso:perfil.sinCodigo')}</dd>
            </div>
            {/* RN-40 [PROVISIONAL P-45]: solo si el admin los registró. */}
            {perfil.semestre !== null && (
              <div className={estilos.dato}>
                <dt>{t('acceso:perfil.semestre')}</dt>
                <dd className="numeros">{perfil.semestre}</dd>
              </div>
            )}
            {perfil.carrera && (
              <div className={estilos.dato}>
                <dt>{t('acceso:perfil.carrera')}</dt>
                <dd>{perfil.carrera}</dd>
              </div>
            )}
            {perfil.telefono && (
              <div className={estilos.dato}>
                <dt>{t('acceso:perfil.telefono')}</dt>
                <dd className="numeros">{perfil.telefono}</dd>
              </div>
            )}
          </dl>
        </>
      ) : (
        <ErrorPantalla onReintentar={onReintentar} />
      )}

      {/* Spec 01 §4, paso 5: cambiar la contraseña (D-48). */}
      <Link className={estilos.enlace} to={RUTA_CLAVE}>
        {t('acceso:clave.cambiar')}
      </Link>

      <Boton variante="secundario" ancho onClick={onCerrarSesion}>
        {t('common:sesion.cerrar')}
      </Boton>
    </section>
  )
}

export function PaginaPerfil() {
  const { cargando, perfil, estadoCuenta, cerrarSesion, recargarPerfil } = useSession()
  // Al abrir, se vuelve a leer: el admin pudo bloquear o desbloquear hace un momento.
  useEffect(() => {
    void recargarPerfil()
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (cargando) return <Cargando tarjetas={1} />
  return (
    <VistaPerfil
      perfil={perfil}
      estadoCuenta={estadoCuenta}
      onCerrarSesion={() => void cerrarSesion()}
      onReintentar={() => void recargarPerfil()}
    />
  )
}
