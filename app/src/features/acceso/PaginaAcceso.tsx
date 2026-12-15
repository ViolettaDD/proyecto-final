// Login (spec 01 §4, D-48): correo institucional + contraseña propia. La contraseña la guarda Supabase
// Auth, nunca nuestras tablas (RN-03). Sin "Crear cuenta" ni Google (RN-02).
// Primera vez u "olvidé mi contraseña": enlace al correo (§4.1) que abre /acceso/clave con la sesión.
// [PROVISIONAL DE-22] Es enlace y no código porque la plantilla del correo no se puede cambiar sin plan pago.
// [PROVISIONAL P-05] Si TI conecta el login de la U, esta pantalla cambia.
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Campo } from '../../components/Campo'
import { useSession, type MotivoCierre } from '../../app/AuthProvider'
import { RUTA_CLAVE } from '../../app/tipos'
import { supabase } from '../../lib/supabase'
import { destinoTrasEntrar } from './destino'
import { DOMINIOS_INSTITUCIONALES, esCorreoInstitucional, normalizarCorreo } from './dominio'
import { urlDelEnlace } from './enlace'
import { claveError, claveErrorClave, ocultarAlPedirEnlace } from './errores'
import estilos from './PaginaAcceso.module.css'

/** Lo único de supabase.auth que usa esta pantalla (se inyecta en las pruebas). */
export interface ClienteAuthAcceso {
  signInWithOtp(c: { email: string; options: { shouldCreateUser: boolean; emailRedirectTo: string } }): Promise<{ error: unknown }>
  signInWithPassword(c: { email: string; password: string }): Promise<{ error: unknown }>
}

type Paso = 'clave' | 'correo' | 'enviado'

const SEGUNDOS_REENVIO = 60
/** Desde la URL solo "inactividad" y "enlace": "baja" y "sin-perfil" vienen de la sesión. */
type MotivoAviso = MotivoCierre | 'enlace'
const MOTIVOS_URL: readonly MotivoAviso[] = ['inactividad', 'enlace']

function motivoDeUrl(valor: string | null): MotivoAviso | null {
  return MOTIVOS_URL.find((m) => m === valor) ?? null
}

export function PaginaAcceso({ auth = supabase.auth }: { auth?: ClienteAuthAcceso }) {
  const { t } = useTranslation('acceso')
  const { usuario, rol, motivoCierre, necesitaClave } = useSession()
  const ubicacion = useLocation()
  const [params] = useSearchParams()

  // Si el enlace ya no sirvió, se abre directo el pedido de otro (CA-23).
  const [paso, setPaso] = useState<Paso>(() => (params.get('motivo') === 'enlace' ? 'correo' : 'clave'))
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [espera, setEspera] = useState(0)

  useEffect(() => {
    if (espera <= 0) return
    const id = window.setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [espera])

  // Con sesión (recién abierta o ya abierta) se sale del login.
  if (usuario && rol) {
    const desde = (ubicacion.state as { desde?: string } | null)?.desde
    if (necesitaClave) return <Navigate to={RUTA_CLAVE} replace state={{ desde }} />
    return <Navigate to={destinoTrasEntrar(rol, desde)} replace />
  }

  const motivo: MotivoAviso | null = motivoCierre ?? motivoDeUrl(params.get('motivo'))

  function limpiarErrores() {
    setErrorCampo(null)
    setErrorGeneral(null)
  }

  /** Correo normalizado si es institucional; si no, marca el error del campo y devuelve null. */
  function correoValido(): string | null {
    const email = normalizarCorreo(correo)
    if (!esCorreoInstitucional(email, DOMINIOS_INSTITUCIONALES)) {
      setErrorCampo(t('login.correoNoInstitucional'))
      return null
    }
    return email
  }

  async function entrarConClave() {
    limpiarErrores()
    const email = correoValido()
    if (!email) return
    if (!clave) {
      setErrorGeneral(t('login.claveVacia'))
      return
    }
    setCargando(true)
    try {
      const { error } = await auth.signInWithPassword({ email, password: clave })
      // Correo sin alta, clave mala y cuenta de baja dicen lo mismo (no se delata quién tiene cuenta).
      if (error) setErrorGeneral(t(claveErrorClave(error)))
      // Si salió bien, AuthProvider recibe SIGNED_IN y esta pantalla redirige sola.
    } catch (e) {
      setErrorGeneral(t(claveErrorClave(e)))
    } finally {
      setCargando(false)
    }
  }

  /** El enlace vuelve a /acceso/clave ya con la sesión: ahí crea su contraseña (o una nueva). */
  async function enviarEnlace() {
    limpiarErrores()
    const email = correoValido()
    if (!email) return
    setCargando(true)
    try {
      const { error } = await auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: urlDelEnlace(window.location.origin) },
      })
      // Mismo resultado exista o no el correo: no se revela quién tiene cuenta.
      if (error && !ocultarAlPedirEnlace(error)) {
        setErrorGeneral(t(claveError(error)))
        return
      }
      setCorreo(email)
      setPaso('enviado')
      setEspera(SEGUNDOS_REENVIO)
    } catch (e) {
      setErrorGeneral(t(claveError(e)))
    } finally {
      setCargando(false)
    }
  }

  function irA(destino: Paso) {
    setPaso(destino)
    setClave('')
    limpiarErrores()
  }

  function alEnviar(e: FormEvent) {
    e.preventDefault()
    if (paso === 'clave') void entrarConClave()
    else if (paso === 'correo') void enviarEnlace()
  }

  const campoCorreo = (
    <Campo
      etiqueta={t('login.correo')}
      type="email"
      inputMode="email"
      autoComplete="email"
      placeholder={t('login.correoEjemplo')}
      value={correo}
      onChange={(e) => setCorreo(e.target.value)}
      error={errorCampo ?? undefined}
      required
    />
  )

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-acceso">
      <p className={estilos.marca} aria-hidden="true">
        {t('login.marca')}
      </p>
      <h1 id="titulo-acceso">{t('login.titulo')}</h1>

      {motivo && (motivo !== 'enlace' || paso === 'correo') && <p className={estilos.aviso}>{t(`login.motivo.${motivo}`)}</p>}

      <form className={estilos.formulario} onSubmit={alEnviar} noValidate>
        {paso === 'clave' && (
          <>
            {campoCorreo}
            <Campo
              etiqueta={t('login.clave')}
              type="password"
              autoComplete="current-password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              required
            />
            <Boton type="submit" ancho cargando={cargando} textoCargando={t('login.entrando')}>
              {t('login.entrar')}
            </Boton>
            <Boton variante="texto" ancho disabled={cargando} onClick={() => irA('correo')}>
              {t('login.conEnlace')}
            </Boton>
          </>
        )}

        {paso === 'correo' && (
          <>
            <h2 className={estilos.subtitulo}>{t('login.tituloEnlace')}</h2>
            <p className={estilos.ayuda}>{t('login.ayudaEnlace')}</p>
            {campoCorreo}
            <Boton type="submit" ancho cargando={cargando} textoCargando={t('login.enviando')}>
              {t('login.enviarEnlace')}
            </Boton>
            <Boton variante="texto" ancho disabled={cargando} onClick={() => irA('clave')}>
              {t('login.conClave')}
            </Boton>
          </>
        )}

        {paso === 'enviado' && (
          <>
            <p className={estilos.info} role="status">
              {t('login.enlaceEnviado', { correo })}
            </p>
            <p className={estilos.ayuda}>{t('login.abrirEnlace')}</p>
            <div className={estilos.secundarias}>
              <Boton variante="texto" disabled={espera > 0 || cargando} onClick={() => void enviarEnlace()}>
                {t('login.reenviar')}
              </Boton>
              <Boton variante="texto" onClick={() => irA('correo')}>
                {t('login.otroCorreo')}
              </Boton>
            </div>
            {espera > 0 && <p className={estilos.ayuda}>{t('login.reenviarEn', { segundos: espera })}</p>}
          </>
        )}

        {errorGeneral && (
          <p className={estilos.error} role="alert">
            {errorGeneral}
          </p>
        )}
      </form>

      <p className={estilos.exclusivo}>{t('login.exclusivo')}</p>
    </section>
  )
}
