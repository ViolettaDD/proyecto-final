// Login (spec 01 §4). [PROVISIONAL P-05] Código de acceso (6 a 10 dígitos, según Supabase) al correo
// institucional, solo para cuentas dadas de alta (shouldCreateUser: false). Sin contraseña, sin
// "Crear cuenta", sin Google.
// [PROVISIONAL RN-03] "Entrar con clave" es una opción secundaria que pidió Ariana el 2 dic, para cuando el correo con
// el código no llega. La clave la guarda Supabase Auth, no nuestras tablas. Emilse decide en el PR si se queda.
import { useEffect, useState, type ClipboardEvent, type FormEvent } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Campo } from '../../components/Campo'
import { useSession, type MotivoCierre } from '../../app/AuthProvider'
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

const SEGUNDOS_REENVIO = 60
/** Desde la URL solo "inactividad": "baja" y "sin-perfil" vienen de la sesión, no de un enlace. */
const MOTIVO_URL: MotivoCierre = 'inactividad'

export function PaginaAcceso({ auth = supabase.auth }: { auth?: ClienteAuthOtp }) {
  const { t } = useTranslation('acceso')
  const { usuario, rol, motivoCierre } = useSession()
  const ubicacion = useLocation()
  const [params] = useSearchParams()

  const [paso, setPaso] = useState<'correo' | 'codigo' | 'clave'>('correo')
  const [correo, setCorreo] = useState('')
  const [codigo, setCodigo] = useState('')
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

  // Con sesión (recién verificada o ya abierta) se sale del login.
  if (usuario && rol) {
    const desde = (ubicacion.state as { desde?: string } | null)?.desde
    return <Navigate to={destinoTrasEntrar(rol, desde)} replace />
  }

  const motivo = motivoCierre ?? (params.get('motivo') === MOTIVO_URL ? MOTIVO_URL : null)

  async function enviarCodigo() {
    setErrorCampo(null)
    setErrorGeneral(null)
    const email = normalizarCorreo(correo)
    if (!esCorreoInstitucional(email, DOMINIOS_INSTITUCIONALES)) {
      setErrorCampo(t('login.correoNoInstitucional'))
      return
    }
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
    setErrorCampo(null)
    setErrorGeneral(null)
    const token = normalizarCodigo(codigo)
    if (!esCodigoValido(token)) {
      setErrorCampo(t('login.codigoIncompleto'))
      return
    }
    setCargando(true)
    try {
      const { error } = await auth.verifyOtp({ email: correo, token, type: 'email' })
      if (error) setErrorGeneral(t(claveError(error)))
      // Si salió bien, AuthProvider recibe SIGNED_IN y esta pantalla redirige sola.
    } catch (e) {
      setErrorGeneral(t(claveError(e)))
    } finally {
      setCargando(false)
    }
  }

  async function entrarConClave() {
    setErrorCampo(null)
    setErrorGeneral(null)
    const email = normalizarCorreo(correo)
    if (!esCorreoInstitucional(email, DOMINIOS_INSTITUCIONALES)) {
      setErrorCampo(t('login.correoNoInstitucional'))
      return
    }
    if (!clave) {
      setErrorGeneral(t('login.claveVacia'))
      return
    }
    setCargando(true)
    try {
      const { error } = await auth.signInWithPassword({ email, password: clave })
      if (error) setErrorGeneral(t(claveErrorClave(error)))
    } catch (e) {
      setErrorGeneral(t(claveErrorClave(e)))
    } finally {
      setCargando(false)
    }
  }

  function irA(destino: 'correo' | 'clave') {
    setPaso(destino)
    setCodigo('')
    setClave('')
    setErrorCampo(null)
    setErrorGeneral(null)
  }

  /** Al pegar desde el correo: sin espacios ni saltos de línea, y sin pasar del largo máximo. */
  function alPegarCodigo(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    setCodigo(normalizarCodigo(e.clipboardData.getData('text')).slice(0, LARGO_MAX_CODIGO))
  }

  function alEnviar(e: FormEvent) {
    e.preventDefault()
    if (paso === 'clave') void entrarConClave()
    else void (paso === 'correo' ? enviarCodigo() : verificar())
  }

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-acceso">
      <p className={estilos.marca} aria-hidden="true">
        {t('login.marca')}
      </p>
      <h1 id="titulo-acceso">{t('login.titulo')}</h1>

      {motivo && <p className={estilos.aviso}>{t(`login.motivo.${motivo}`)}</p>}

      <form className={estilos.formulario} onSubmit={alEnviar} noValidate>
        {paso !== 'codigo' ? (
          <>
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
            {paso === 'clave' && (
              <Campo
                etiqueta={t('login.clave')}
                type="password"
                autoComplete="current-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                required
              />
            )}
            <Boton type="submit" ancho cargando={cargando} textoCargando={t(paso === 'clave' ? 'login.entrando' : 'login.enviandoCodigo')}>
              {t(paso === 'clave' ? 'login.entrar' : 'login.enviarCodigo')}
            </Boton>
            <Boton variante="secundario" ancho disabled={cargando} onClick={() => irA(paso === 'clave' ? 'correo' : 'clave')}>
              {t(paso === 'clave' ? 'login.conCodigo' : 'login.conClave')}
            </Boton>
          </>
        ) : (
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
              <Boton
                variante="texto"
                onClick={() => irA('correo')}
              >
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
