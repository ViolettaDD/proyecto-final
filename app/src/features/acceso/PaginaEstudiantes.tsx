// Estudiantes (admin): lista, alta, bloquear, desbloquear, dar de baja y reenviar el acceso (spec 01 §5,
// §10; RN-04, RN-22, RN-23, RN-37, P-38). [PROVISIONAL DE-23] El correo de acceso al crear y "Reenviar acceso".
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Campo } from '../../components/Campo'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { useSession } from '../../app/AuthProvider'
import { formatearFechaCorta, type Idioma } from '../../lib/fechas'
import { validarOpcionales } from './datosAlta'
import { DOMINIOS_INSTITUCIONALES, esCorreoInstitucional, normalizarCorreo } from './dominio'
import { claveError } from './errores'
import { finDeNuevoBloqueo } from './estadoCuenta'
import { EtiquetaCuenta } from './EtiquetaCuenta'
import { repositorioSupabase, type Estudiante, type MotivoBloqueo, type RepositorioEstudiantes } from './estudiantes'
import estilos from './PaginaEstudiantes.module.css'

const MOTIVOS: readonly MotivoBloqueo[] = ['late_return', 'damage']

export function PaginaEstudiantes({ repo = repositorioSupabase }: { repo?: RepositorioEstudiantes }) {
  const { t } = useTranslation(['acceso', 'common'])
  const { cerrarSesion } = useSession()
  const [lista, setLista] = useState<Estudiante[] | null>(null)
  const [errorLista, setErrorLista] = useState(false)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setErrorLista(false)
    try {
      setLista(await repo.listar())
    } catch {
      setErrorLista(true)
    }
  }, [repo])

  // Carga inicial: el estado se actualiza solo cuando llega la respuesta.
  useEffect(() => {
    let activo = true
    repo.listar().then(
      (l) => activo && setLista(l),
      () => activo && setErrorLista(true),
    )
    return () => {
      activo = false
    }
  }, [repo])

  const refFormulario = useRef<HTMLFormElement>(null)

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-estudiantes">
      <div className={estilos.cabecera}>
        <h1 id="titulo-estudiantes">{t('acceso:estudiantes.titulo')}</h1>
        {/* Q-1: el admin no tiene Perfil; cierra sesión desde aquí. */}
        <Boton variante="texto" onClick={() => void cerrarSesion()}>
          {t('common:sesion.cerrar')}
        </Boton>
      </div>

      <FormularioAlta repo={repo} refFormulario={refFormulario} onCreado={() => void cargar()} />

      <section className={estilos.bloque} aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">{t('acceso:estudiantes.lista')}</h2>
        {errorAccion && (
          <p className={estilos.error} role="alert">
            {errorAccion}
          </p>
        )}
        {errorLista ? (
          <ErrorPantalla onReintentar={() => void cargar()} />
        ) : lista === null ? (
          <Cargando tarjetas={2} />
        ) : lista.length === 0 ? (
          <Vacio
            mensaje={t('acceso:estudiantes.vacio')}
            textoAccion={t('acceso:estudiantes.alta')}
            onAccion={() => refFormulario.current?.querySelector('input')?.focus()}
          />
        ) : (
          <ul className={estilos.lista}>
            {lista.map((e) => (
              <FilaEstudiante
                // La clave incluye el estado: al bloquear/desbloquear la fila se monta de nuevo,
                // sin la confirmación abierta ni el motivo marcado (revisor).
                key={`${e.id}-${e.estado}`}
                estudiante={e}
                onBloquear={async (motivo) => {
                  setErrorAccion(null)
                  try {
                    await repo.bloquear(e.id, motivo)
                    await cargar()
                  } catch (err) {
                    setErrorAccion(t(`acceso:${claveError(err)}`))
                  }
                }}
                onDesbloquear={async () => {
                  setErrorAccion(null)
                  try {
                    await repo.desbloquear(e.id)
                    await cargar()
                  } catch (err) {
                    setErrorAccion(t(`acceso:${claveError(err)}`))
                  }
                }}
                onReenviarAcceso={() => repo.reenviarAcceso(e.id)}
                onDarDeBaja={async () => {
                  setErrorAccion(null)
                  try {
                    await repo.darDeBaja(e.id)
                    await cargar()
                  } catch (err) {
                    setErrorAccion(t(`acceso:${claveError(err)}`))
                  }
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}

function FormularioAlta({
  repo,
  refFormulario,
  onCreado,
}: {
  repo: RepositorioEstudiantes
  refFormulario: RefObject<HTMLFormElement | null>
  onCreado: () => void
}) {
  const { t } = useTranslation('acceso')
  const [correo, setCorreo] = useState('')
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  // RN-40 [PROVISIONAL P-45]: opcionales.
  const [semestre, setSemestre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [carrera, setCarrera] = useState('')
  const [errores, setErrores] = useState<{
    correo?: string
    nombre?: string
    codigo?: string
    semestre?: string
    telefono?: string
    carrera?: string
  }>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function alEnviar(ev: FormEvent) {
    ev.preventDefault()
    setErrorGeneral(null)
    setExito(null)
    const email = normalizarCorreo(correo)
    const nuevos: typeof errores = {}
    if (!esCorreoInstitucional(email, DOMINIOS_INSTITUCIONALES)) nuevos.correo = t('errores.invalid_domain')
    if (nombre.trim() === '') nuevos.nombre = t('estudiantes.faltaNombre')
    else if (nombre.trim().length > 120) nuevos.nombre = t('errores.invalid_name')
    // Igual que validarAlta en la Edge Function crear-estudiante.
    if (codigo.trim() !== '' && !/^[A-Za-z0-9-]{1,20}$/.test(codigo.trim())) nuevos.codigo = t('errores.invalid_code')
    const opcionales = validarOpcionales(semestre, telefono, carrera)
    if (!opcionales.ok) {
      const e = opcionales.errores
      if (e.semester) nuevos.semestre = t(`errores.${e.semester}`)
      if (e.phone) nuevos.telefono = t(`errores.${e.phone}`)
      if (e.career) nuevos.carrera = t(`errores.${e.career}`)
    }
    setErrores(nuevos)
    if (Object.values(nuevos).some(Boolean) || !opcionales.ok) return
    setEnviando(true)
    try {
      const { correoEnviado } = await repo.darDeAlta({
        email,
        full_name: nombre.trim(),
        student_code: codigo.trim() || null,
        ...opcionales.datos,
      })
      setExito(t(correoEnviado ? 'estudiantes.creado' : 'estudiantes.creadoSinCorreo', { correo: email }))
      setCorreo('')
      setNombre('')
      setCodigo('')
      setSemestre('')
      setTelefono('')
      setCarrera('')
      onCreado()
    } catch (err) {
      setErrorGeneral(t(claveError(err)))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form ref={refFormulario} className={estilos.bloque} onSubmit={alEnviar} noValidate aria-labelledby="titulo-alta">
      <h2 id="titulo-alta">{t('estudiantes.tituloAlta')}</h2>
      <Campo
        etiqueta={t('estudiantes.correo')}
        type="email"
        inputMode="email"
        autoComplete="off"
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        error={errores.correo}
      />
      <Campo
        etiqueta={t('estudiantes.nombre')}
        autoComplete="off"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={errores.nombre}
      />
      <Campo
        etiqueta={t('estudiantes.codigo')}
        autoComplete="off"
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        error={errores.codigo}
      />
      <Campo
        etiqueta={t('estudiantes.semestre')}
        inputMode="numeric"
        autoComplete="off"
        maxLength={2}
        value={semestre}
        onChange={(e) => setSemestre(e.target.value)}
        error={errores.semestre}
      />
      <Campo
        etiqueta={t('estudiantes.telefono')}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        value={telefono}
        onChange={(e) => setTelefono(e.target.value)}
        error={errores.telefono}
      />
      <Campo
        etiqueta={t('estudiantes.carrera')}
        autoComplete="off"
        maxLength={80}
        value={carrera}
        onChange={(e) => setCarrera(e.target.value)}
        error={errores.carrera}
      />
      <Boton type="submit" ancho cargando={enviando}>
        {t('estudiantes.alta')}
      </Boton>
      {exito && (
        <p className={estilos.exito} role="status">
          {exito}
        </p>
      )}
      {errorGeneral && (
        <p className={estilos.error} role="alert">
          {errorGeneral}
        </p>
      )}
    </form>
  )
}

function FilaEstudiante({
  estudiante: e,
  onBloquear,
  onDesbloquear,
  onDarDeBaja,
  onReenviarAcceso,
}: {
  estudiante: Estudiante
  onBloquear: (motivo: MotivoBloqueo) => Promise<void>
  onDesbloquear: () => Promise<void>
  onDarDeBaja: () => Promise<void>
  /** Lanza el error tal cual: se muestra en la fila. */
  onReenviarAcceso: () => Promise<void>
}) {
  const { t, i18n } = useTranslation('acceso')
  const idioma: Idioma = i18n.language === 'en' ? 'en' : 'es'
  const idNombre = useId()
  const [confirmando, setConfirmando] = useState(false)
  const [confirmandoBaja, setConfirmandoBaja] = useState(false)
  const [motivo, setMotivo] = useState<MotivoBloqueo | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [reenviando, setReenviando] = useState(false)
  const [avisoReenvio, setAvisoReenvio] = useState<{ ok: boolean; texto: string } | null>(null)

  async function reenviar() {
    setAvisoReenvio(null)
    setReenviando(true)
    try {
      await onReenviarAcceso()
      setAvisoReenvio({ ok: true, texto: t('estudiantes.accesoEnviado', { correo: e.correo }) })
    } catch (err) {
      setAvisoReenvio({ ok: false, texto: t(claveError(err)) })
    } finally {
      setReenviando(false)
    }
  }

  const botonReenviar = (
    <Boton variante="texto" cargando={reenviando} disabled={ocupado} aria-describedby={idNombre} onClick={() => void reenviar()}>
      {t('estudiantes.reenviarAcceso')}
    </Boton>
  )

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true)
    try {
      await accion()
    } finally {
      setOcupado(false)
    }
  }

  return (
    <li className={estilos.fila} aria-labelledby={idNombre}>
      <h3 id={idNombre}>{e.nombre}</h3>
      <p className={estilos.secundario}>
        {e.correo}
        {e.codigoBanner && <span className="numeros"> · {e.codigoBanner}</span>}
      </p>
      {(e.carrera || e.semestre || e.telefono) && (
        <p className={estilos.secundario}>
          {[e.carrera, e.semestre ? t('estudiantes.semestreN', { n: e.semestre }) : null, e.telefono]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      <div>
        <EtiquetaCuenta estado={e.estado} bloqueadoHasta={e.bloqueadoHasta} />
      </div>

      {e.estado === 'active' && !confirmando && !confirmandoBaja && (
        <div className={estilos.acciones}>
          <Boton variante="peligro" disabled={reenviando} aria-describedby={idNombre} onClick={() => setConfirmando(true)}>
            {t('estudiantes.bloquear')}
          </Boton>
          {botonReenviar}
          <Boton variante="texto" disabled={reenviando} aria-describedby={idNombre} onClick={() => setConfirmandoBaja(true)}>
            {t('estudiantes.darDeBaja')}
          </Boton>
        </div>
      )}

      {e.estado === 'active' && confirmando && (
        <fieldset className={estilos.confirmar}>
          <legend>{t('estudiantes.motivo')}</legend>
          {MOTIVOS.map((m) => (
            <label key={m} className={estilos.opcion}>
              <input
                type="radio"
                name={`motivo-${e.id}`}
                value={m}
                checked={motivo === m}
                onChange={() => setMotivo(m)}
              />
              {t(`estudiantes.motivos.${m}`)}
            </label>
          ))}
          <p>{t('estudiantes.quedaraHasta', { fecha: formatearFechaCorta(finDeNuevoBloqueo(new Date()), idioma) })}</p>
          <div className={estilos.acciones}>
            <Boton
              variante="peligro"
              disabled={motivo === null}
              motivoDesactivado={t('errores.invalid_reason')}
              cargando={ocupado}
              onClick={() => motivo && void ejecutar(() => onBloquear(motivo))}
            >
              {t('estudiantes.confirmarBloqueo')}
            </Boton>
            <Boton
              variante="texto"
              onClick={() => {
                setConfirmando(false)
                setMotivo(null)
              }}
            >
              {t('estudiantes.cancelar')}
            </Boton>
          </div>
        </fieldset>
      )}

      {e.estado === 'blocked' && !confirmandoBaja && (
        <div className={estilos.acciones}>
          <Boton variante="secundario" cargando={ocupado} disabled={reenviando} aria-describedby={idNombre} onClick={() => void ejecutar(onDesbloquear)}>
            {t('estudiantes.desbloquear')}
          </Boton>
          {botonReenviar}
          <Boton variante="texto" disabled={ocupado || reenviando} aria-describedby={idNombre} onClick={() => setConfirmandoBaja(true)}>
            {t('estudiantes.darDeBaja')}
          </Boton>
        </div>
      )}

      {e.estado !== 'deactivated' && avisoReenvio && (
        <p className={avisoReenvio.ok ? estilos.exito : estilos.error} role={avisoReenvio.ok ? 'status' : 'alert'}>
          {avisoReenvio.texto}
        </p>
      )}

      {/* RN-04: la baja banea la cuenta en Auth; no se deshace desde la página. */}
      {e.estado !== 'deactivated' && confirmandoBaja && (
        <div className={estilos.confirmar} role="group" aria-label={t('estudiantes.darDeBaja')}>
          <p>{t('estudiantes.confirmarBajaPregunta', { nombre: e.nombre })}</p>
          <div className={estilos.acciones}>
            <Boton variante="peligro" cargando={ocupado} onClick={() => void ejecutar(onDarDeBaja)}>
              {t('estudiantes.confirmarBaja')}
            </Boton>
            <Boton variante="texto" disabled={ocupado} onClick={() => setConfirmandoBaja(false)}>
              {t('estudiantes.cancelar')}
            </Boton>
          </div>
        </div>
      )}
    </li>
  )
}
