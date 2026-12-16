// Estudiantes (admin): lista, alta, bloquear, desbloquear, dar de baja y reenviar el acceso (spec 01 §5,
// §10; RN-04, RN-22, RN-23, RN-37, P-38). [PROVISIONAL DE-23] El correo de acceso al crear y "Reenviar acceso".
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Campo } from '../../components/Campo'
import { Icono } from '../../components/Icono'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { useSession } from '../../app/AuthProvider'
import { formatearFechaCorta, type Idioma } from '../../lib/fechas'
import { validarOpcionales } from './datosAlta'
import { DOMINIOS_INSTITUCIONALES, esCorreoInstitucional, normalizarCorreo } from './dominio'
import { claveError } from './errores'
import { finDeNuevoBloqueo } from './estadoCuenta'
import { Dialogo } from '../../components/Dialogo'
import { EtiquetaCuenta } from './EtiquetaCuenta'
import { MenuAcciones } from './MenuAcciones'
import { repositorioSupabase, type Estudiante, type MotivoBloqueo, type RepositorioEstudiantes } from './estudiantes'
import estilos from './PaginaEstudiantes.module.css'

const MOTIVOS: readonly MotivoBloqueo[] = ['late_return', 'damage']

type Filtro = 'todas' | 'activas' | 'bloqueadas' | 'bajas'
const FILTROS: readonly Filtro[] = ['todas', 'activas', 'bloqueadas', 'bajas']
const ESTADO_DE_FILTRO: Record<Exclude<Filtro, 'todas'>, Estudiante['estado']> = {
  activas: 'active',
  bloqueadas: 'blocked',
  bajas: 'deactivated',
}

/** Busca en nombre, correo y código Banner, sin distinguir mayúsculas. */
function coincide(e: Estudiante, texto: string): boolean {
  const q = texto.trim().toLowerCase()
  if (q === '') return true
  return [e.nombre, e.correo, e.codigoBanner ?? ''].some((v) => v.toLowerCase().includes(q))
}

export function PaginaEstudiantes({ repo = repositorioSupabase }: { repo?: RepositorioEstudiantes }) {
  const { t } = useTranslation(['acceso', 'common'])
  const { cerrarSesion } = useSession()
  const [lista, setLista] = useState<Estudiante[] | null>(null)
  const [errorLista, setErrorLista] = useState(false)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [altaAbierta, setAltaAbierta] = useState(false)
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [busqueda, setBusqueda] = useState('')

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

  /** Corre una acción de fila: el error va arriba de la lista, sin códigos técnicos. */
  const accion = (hacer: () => Promise<void>) => async () => {
    setErrorAccion(null)
    try {
      await hacer()
      await cargar()
    } catch (err) {
      setErrorAccion(t(`acceso:${claveError(err)}`))
    }
  }

  const cuenta = (f: Filtro) => (lista ?? []).filter((e) => f === 'todas' || e.estado === ESTADO_DE_FILTRO[f]).length
  const visibles = (lista ?? []).filter((e) => (filtro === 'todas' || e.estado === ESTADO_DE_FILTRO[filtro]) && coincide(e, busqueda))

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-estudiantes">
      <div className={estilos.cabecera}>
        <div>
          <h1 id="titulo-estudiantes">{t('acceso:estudiantes.titulo')}</h1>
          {lista && <p className={estilos.secundario}>{t('acceso:estudiantes.cuentas', { count: lista.length })}</p>}
        </div>
        <Boton onClick={() => setAltaAbierta(true)}>
          <span className={estilos.conIcono}>
            <Icono nombre="person_add" tamano={20} />
            {t('acceso:estudiantes.alta')}
          </span>
        </Boton>
      </div>

      {aviso && (
        <p className={estilos.exito} role="status">
          {aviso}
        </p>
      )}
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
        <Vacio mensaje={t('acceso:estudiantes.vacio')} textoAccion={t('acceso:estudiantes.alta')} onAccion={() => setAltaAbierta(true)} />
      ) : (
        <>
          <div className={estilos.herramientas}>
            <label className={estilos.buscador}>
              <span className="solo-lector">{t('acceso:estudiantes.etiquetaBuscar')}</span>
              <Icono nombre="search" tamano={20} />
              <input type="search" value={busqueda} placeholder={t('acceso:estudiantes.buscar')} onChange={(ev) => setBusqueda(ev.target.value)} />
            </label>
            <div className={estilos.filtros} role="group" aria-label={t('acceso:estudiantes.etiquetaFiltros')}>
              {FILTROS.map((f) => (
                <button key={f} type="button" className={estilos.filtro} aria-pressed={f === filtro} onClick={() => setFiltro(f)}>
                  {t(`acceso:estudiantes.filtros.${f}`, { count: cuenta(f) })}
                </button>
              ))}
            </div>
          </div>

          {visibles.length === 0 ? (
            <p className={estilos.secundario}>{t('acceso:estudiantes.sinCoincidencias')}</p>
          ) : (
            <div className={estilos.tabla}>
              <div className={estilos.encabezadoTabla} aria-hidden="true">
                <span>{t('acceso:estudiantes.columnas.nombre')}</span>
                <span>{t('acceso:estudiantes.columnas.correo')}</span>
                <span>{t('acceso:estudiantes.columnas.estado')}</span>
                <span className={estilos.alFinal}>{t('acceso:estudiantes.columnas.acciones')}</span>
              </div>
              <ul className={estilos.lista}>
                {visibles.map((e) => (
                  <FilaEstudiante
                    // La clave incluye el estado: al bloquear/desbloquear la fila se monta de nuevo,
                    // sin diálogos abiertos ni el motivo marcado (revisor).
                    key={`${e.id}-${e.estado}`}
                    estudiante={e}
                    onBloquear={(motivo) => accion(() => repo.bloquear(e.id, motivo))()}
                    onDesbloquear={accion(() => repo.desbloquear(e.id))}
                    onReenviarAcceso={() => repo.reenviarAcceso(e.id)}
                    onDarDeBaja={accion(() => repo.darDeBaja(e.id))}
                  />
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* Q-1: el admin no tiene Perfil; cierra sesión desde aquí. */}
      <div>
        <Boton variante="texto" onClick={() => void cerrarSesion()}>
          {t('common:sesion.cerrar')}
        </Boton>
      </div>

      {altaAbierta && (
        <Dialogo titulo={t('acceso:estudiantes.tituloAlta')} lateral onCerrar={() => setAltaAbierta(false)}>
          <FormularioAlta
            repo={repo}
            onCancelar={() => setAltaAbierta(false)}
            onCreado={(mensaje) => {
              setAviso(mensaje)
              setAltaAbierta(false)
              void cargar()
            }}
          />
        </Dialogo>
      )}
    </section>
  )
}

function FormularioAlta({
  repo,
  onCreado,
  onCancelar,
}: {
  repo: RepositorioEstudiantes
  onCreado: (mensaje: string) => void
  onCancelar: () => void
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
  const [enviando, setEnviando] = useState(false)

  async function alEnviar(ev: FormEvent) {
    ev.preventDefault()
    setErrorGeneral(null)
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
      onCreado(t(correoEnviado ? 'estudiantes.creado' : 'estudiantes.creadoSinCorreo', { correo: email }))
    } catch (err) {
      setErrorGeneral(t(claveError(err)))
      setEnviando(false)
    }
  }

  return (
    <form className={estilos.formulario} onSubmit={alEnviar} noValidate>
      <p className={estilos.secundario}>{t('estudiantes.introAlta')}</p>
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
      <h3 className={estilos.subtitulo}>{t('estudiantes.opcional')}</h3>
      <div className={estilos.dosCampos}>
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
      </div>
      {errorGeneral && (
        <p className={estilos.error} role="alert">
          {errorGeneral}
        </p>
      )}
      <div className={estilos.pie}>
        <Boton variante="texto" onClick={onCancelar}>
          {t('estudiantes.cancelar')}
        </Boton>
        <Boton type="submit" cargando={enviando}>
          <span className={estilos.conIcono}>
            <Icono nombre="person_add" tamano={20} />
            {t('estudiantes.alta')}
          </span>
        </Boton>
      </div>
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


  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true)
    try {
      await accion()
    } finally {
      setOcupado(false)
    }
  }

  const cerrarDialogos = () => {
    setConfirmando(false)
    setConfirmandoBaja(false)
    setMotivo(null)
  }

  return (
    <li className={estilos.fila} aria-labelledby={idNombre}>
      <div className={estilos.celdaNombre}>
        <span className={estilos.iniciales} aria-hidden="true">
          {iniciales(e.nombre)}
        </span>
        <div className={estilos.textoNombre}>
          <strong id={idNombre}>{e.nombre}</strong>
          {(e.carrera || e.semestre || e.codigoBanner) && (
            <span className={estilos.secundario}>
              {[e.codigoBanner, e.carrera, e.semestre ? t('estudiantes.semestreN', { n: e.semestre }) : null, e.telefono]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        </div>
      </div>
      <span className={`${estilos.secundario} ${estilos.correo}`}>{e.correo}</span>
      <span>
        <EtiquetaCuenta estado={e.estado} bloqueadoHasta={e.bloqueadoHasta} />
      </span>
      {e.estado !== 'deactivated' && (
        <div className={estilos.acciones}>
          {e.estado === 'active' ? (
            <Boton variante="secundario" disabled={reenviando} aria-describedby={idNombre} onClick={() => setConfirmando(true)}>
              <span className={estilos.conIcono}>
                <Icono nombre="lock" tamano={20} />
                {t('estudiantes.bloquear')}
              </span>
            </Boton>
          ) : (
            <Boton variante="secundario" cargando={ocupado} disabled={reenviando} aria-describedby={idNombre} onClick={() => void ejecutar(onDesbloquear)}>
              <span className={estilos.conIcono}>
                <Icono nombre="lock_open" tamano={20} />
                {t('estudiantes.desbloquear')}
              </span>
            </Boton>
          )}
          <MenuAcciones
            etiqueta={t('estudiantes.masAcciones', { nombre: e.nombre })}
            opciones={[
              { texto: t('estudiantes.reenviarAcceso'), icono: 'mail', alElegir: () => void reenviar() },
              { texto: t('estudiantes.darDeBaja'), icono: 'block', peligro: true, alElegir: () => setConfirmandoBaja(true) },
            ]}
          />
        </div>
      )}

      {e.estado !== 'deactivated' && avisoReenvio && (
        <p className={`${avisoReenvio.ok ? estilos.exito : estilos.error} ${estilos.avisoFila}`} role={avisoReenvio.ok ? 'status' : 'alert'}>
          {avisoReenvio.texto}
        </p>
      )}

      {e.estado === 'active' && confirmando && (
        <Dialogo titulo={t('estudiantes.tituloBloqueo', { nombre: e.nombre })} onCerrar={cerrarDialogos}>
          <fieldset className={estilos.confirmar}>
            <legend>{t('estudiantes.motivo')}</legend>
            {MOTIVOS.map((m) => (
              <label key={m} className={estilos.opcion}>
                <input type="radio" name={`motivo-${e.id}`} value={m} checked={motivo === m} onChange={() => setMotivo(m)} />
                {t(`estudiantes.motivos.${m}`)}
              </label>
            ))}
          </fieldset>
          <p>{t('estudiantes.quedaraHasta', { fecha: formatearFechaCorta(finDeNuevoBloqueo(new Date()), idioma) })}</p>
          <div className={estilos.pie}>
            <Boton variante="texto" disabled={ocupado} onClick={cerrarDialogos}>
              {t('estudiantes.cancelar')}
            </Boton>
            <Boton
              variante="peligro"
              disabled={motivo === null}
              motivoDesactivado={t('errores.invalid_reason')}
              cargando={ocupado}
              onClick={() => motivo && void ejecutar(() => onBloquear(motivo)).then(cerrarDialogos)}
            >
              {t('estudiantes.confirmarBloqueo')}
            </Boton>
          </div>
        </Dialogo>
      )}

      {/* RN-04: la baja banea la cuenta en Auth; no se deshace desde la página. */}
      {e.estado !== 'deactivated' && confirmandoBaja && (
        <Dialogo titulo={t('estudiantes.darDeBaja')} onCerrar={cerrarDialogos}>
          <p>{t('estudiantes.confirmarBajaPregunta', { nombre: e.nombre })}</p>
          <div className={estilos.pie}>
            <Boton variante="texto" disabled={ocupado} onClick={cerrarDialogos}>
              {t('estudiantes.cancelar')}
            </Boton>
            <Boton variante="peligro" cargando={ocupado} onClick={() => void ejecutar(onDarDeBaja).then(cerrarDialogos)}>
              {t('estudiantes.confirmarBaja')}
            </Boton>
          </div>
        </Dialogo>
      )}
    </li>
  )
}

/** "Estudiante Demo 1" → "ED". */
function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter((p) => /^\p{L}/u.test(p))
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}
