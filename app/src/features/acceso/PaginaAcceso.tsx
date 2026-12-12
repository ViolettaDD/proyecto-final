// Login (spec 01 §4, D-48): correo institucional + contraseña propia. La contraseña la guarda Supabase
// Auth, nunca nuestras tablas (RN-03). Sin "Crear cuenta" ni Google (RN-02).
// Primera vez u "olvidé mi contraseña": código al correo (§4.1) y después /acceso/clave.
// [PROVISIONAL P-05] Si TI conecta el login de la U, esta pantalla cambia.
import { useEffect, useState, type ClipboardEvent, type FormEvent } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Campo } from '../../components/Campo'
import { useSession, type MotivoCierre } from '../../app/AuthProvider'
import { RUTA_CLAVE } from '../../app/tipos'
import { supabase } from '../../lib/supabase'
import { destinoTrasEntrar } from './destino'
import { DOMINIOS_INSTITUCIONALES, esCorreoInstitucional, normalizarCorreo } from './dominio'
import { LARGO_MAX_CODIGO, esCodigoValido, normalizarCodigo } from './codigo'
import { claveError, claveErrorClave, ocultarAlPedirCodigo } from './errores'
import estilos from './PaginaAcceso.module.css'

/** Lo único de supabase.auth que usa esta pantalla (se inyecta en las pruebas). */
export interface ClienteAuthOtp {
  signInWithOtp(c: { email: string; options: { shouldCreateUser: boolean } }): Promise<{ error: unknown }>
  verifyOtp(c: { email: string; token: string; type: 'email' }): Promise<{ error: unknown }>
  signInWithPassword(c: { email: string; password: string }): Promise<{ error: unknown }>
}

type Paso = 'clave' | 'correo' | 'codigo'

const SEGUNDOS_REENVIO = 60
/** Desde la URL solo "inactividad": "baja" y "sin-perfil" vienen de la sesión, no de un enlace. */
const MOTIVO_URL: MotivoCierre = 'inactividad'

export function PaginaAcceso({ auth = supabase.auth }: { auth?: ClienteAuthOtp }) {
  const { t } = useTranslation('acceso')
  const { usuario, rol, motivoCierre, necesitaClave } = useSession()
  const ubicacion = useLocation()
  const [params] = useSearchParams()

  const [paso, setPaso] = useState<Paso>('clave')
  const [correo, setCorreo] = useState('')
  const [codigo, setCodigo] = useState('')
  const [clave, setClave] = useState('')
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [espera, setEspera] = useState(0)
  // Entra con el código: primera vez u "olvidé mi contraseña" → siempre a crear una (§4, paso 3).
  // Se marca ANTES de verifyOtp: SIGNED_IN puede llegar a AuthProvider antes de que verifyOtp resuelva.
  const [verificadoConCodigo, setVerificadoConCodigo] = useState(false)

  useEffect(() => {
    if (espera <= 0) return
    const id = window.setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [espera])

  // Con sesión (recién abierta o ya abierta) se sale del login.
  if (usuario && rol) {
    const desde = (ubicacion.state as { desde?: string } | null)?.desde
    if (verificadoConCodigo || necesitaClave) return <Navigate to={RUTA_CLAVE} replace state={{ desde }} />
    return <Navigate to={destinoTrasEntrar(rol, desde)} replace />
  }

  const motivo = motivoCierre ?? (params.get('motivo') === MOTIVO_URL ? MOTIVO_URL : null)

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

  async function enviarCodigo() {
    limpiarErrores()
    const email = correoValido()
    if (!email) return
    setCargando(true)
    try {
      const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: false } })
      // Mismo resultado exista o no el correo: no se revela quién tiene cuenta.
      if (error && !ocultarAlPedirCodigo(error)) {
        setErrorGeneral(t(claveError(error)))
        return
      }
      setCorreo(email)
      setPaso('codigo')
      setEspera(SEGUNDOS_REENVIO)
    } catch (e) {
      setErrorGeneral(t(claveError(e)))
    } finally {
      setCargando(false)
    }
  }

  async function verificar() {
    limpiarErrores()
    const token = normalizarCodigo(codigo)
    if (!esCodigoValido(token)) {
      setErrorCampo(t('login.codigoIncompleto'))
      return
    }
    setCargando(true)
    setVerificadoConCodigo(true)
    try {
      const { error } = await auth.verifyOtp({ email: correo, token, type: 'email' })
      if (error) {
        setVerificadoConCodigo(false)
        setErrorGeneral(t(claveError(error)))
      }
    } catch (e) {
      setVerificadoConCodigo(false)
      setErrorGeneral(t(claveError(e)))
    } finally {
      setCargando(false)
    }
  }

  function irA(destino: Paso) {
    setPaso(destino)
    setCodigo('')
    setClave('')
    limpiarErrores()
  }

  /** Al pegar desde el correo: sin espacios ni saltos de línea, y sin pasar del largo máximo. */
  function alPegarCodigo(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    setCodigo(normalizarCodigo(e.clipboardData.getData('text')).slice(0, LARGO_MAX_CODIGO))
  }

  function alEnviar(e: FormEvent) {
    e.preventDefault()
    if (paso === 'clave') void entrarConClave()
    else if (paso === 'correo') void enviarCodigo()
    else void verificar()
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

      {motivo && <p className={estilos.aviso}>{t(`login.motivo.${motivo}`)}</p>}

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
              {t('login.conCodigo')}
            </Boton>
          </>
        )}

        {paso === 'correo' && (
          <>
            <h2 className={estilos.subtitulo}>{t('login.tituloCodigo')}</h2>
            <p className={estilos.ayuda}>{t('login.ayudaCodigo')}</p>
            {campoCorreo}
            <Boton type="submit" ancho cargando={cargando} textoCargando={t('login.enviandoCodigo')}>
              {t('login.enviarCodigo')}
            </Boton>
            <Boton variante="texto" ancho disabled={cargando} onClick={() => irA('clave')}>
              {t('login.conClave')}
            </Boton>
          </>
        )}

        {paso === 'codigo' && (
          <>
            <p className={estilos.info} role="status">
              {t('login.codigoEnviado', { correo })}
            </p>
            <Campo
              etiqueta={t('login.codigo')}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={LARGO_MAX_CODIGO}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              onPaste={alPegarCodigo}
              error={errorCampo ?? undefined}
              required
            />
            <Boton type="submit" ancho cargando={cargando} textoCargando={t('login.entrando')}>
              {t('login.entrar')}
            </Boton>
            <div className={estilos.secundarias}>
              <Boton variante="texto" disabled={espera > 0 || cargando} onClick={() => void enviarCodigo()}>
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
