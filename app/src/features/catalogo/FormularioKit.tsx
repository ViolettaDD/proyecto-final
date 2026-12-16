// Carril B. Formulario "Agregar kit o espacio" de Inventario (spec 02e CA-1, DE-26).
// Se crea sin publicar; un espacio puede llevar capacidad (1 a 500 personas). Si la base responde con error,
// lo escrito se queda y el error sale junto a su campo (DESIGN.md §10).
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { ErrorInventario, type CodigoInventario } from './inventarioApi'
import { claveErrorKit, crearKit, type KitNuevo } from './kitsApi'
import estilos from './PaginaInventario.module.css'

interface Props {
  onAgregado: () => void
  onCancelar: () => void
}

const CAMPO: Partial<Record<CodigoInventario, 'nombre' | 'capacidad'>> = {
  invalid_name: 'nombre',
  duplicate_name: 'nombre',
  invalid_amount: 'capacidad',
}

export function FormularioKit({ onAgregado, onCancelar }: Props) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState<KitNuevo['tipo']>('kit')
  const [capacidad, setCapacidad] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const codigo = error instanceof ErrorInventario ? error.codigo : null
  const campoConError = codigo ? CAMPO[codigo] : undefined
  const idError = `${id}-error`
  const describir = (campo: 'nombre' | 'capacidad') => (campoConError === campo ? idError : undefined)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (guardando) return // sin doble envío
    const limpio = nombre.trim()
    if (limpio === '' || limpio.length > 120) return setError(new ErrorInventario('invalid_name'))
    let personas: number | null = null
    if (tipo === 'space' && capacidad.trim() !== '') {
      personas = Number(capacidad)
      if (!Number.isInteger(personas) || personas < 1 || personas > 500) return setError(new ErrorInventario('invalid_amount'))
    }
    setGuardando(true)
    setError(null)
    try {
      await crearKit({ nombre: limpio, tipo, capacidad: personas })
      onAgregado()
    } catch (err) {
      setError(err)
      setGuardando(false)
    }
  }

  return (
    <form className={estilos.formulario} aria-labelledby={`${id}-titulo`} onSubmit={(e) => void enviar(e)} noValidate>
      <h2 id={`${id}-titulo`} className={estilos.nombre}>
        {t('kits.nuevo.titulo')}
      </h2>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('kits.nuevo.nombre')}</span>
        <input
          className={estilos.selectorEstado}
          value={nombre}
          maxLength={120}
          autoFocus
          aria-invalid={campoConError === 'nombre' || undefined}
          aria-describedby={describir('nombre')}
          onChange={(e) => setNombre(e.target.value)}
        />
      </label>
      <fieldset className={estilos.grupoOpciones}>
        <legend className={estilos.etiquetaEstado}>{t('kits.nuevo.tipo')}</legend>
        {(['kit', 'space'] as const).map((opcion) => (
          <label key={opcion} className={estilos.opcion}>
            <input type="radio" name={`${id}-tipo`} checked={tipo === opcion} onChange={() => setTipo(opcion)} />
            {t(opcion === 'kit' ? 'kits.nuevo.kit' : 'kits.nuevo.espacio')}
          </label>
        ))}
      </fieldset>
      {tipo === 'space' && (
        <label className={estilos.campoEstado}>
          <span className={estilos.etiquetaEstado}>{t('kits.nuevo.capacidad')}</span>
          <input
            className={estilos.selectorEstado}
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            value={capacidad}
            aria-invalid={campoConError === 'capacidad' || undefined}
            aria-describedby={describir('capacidad')}
            onChange={(e) => setCapacidad(e.target.value)}
          />
        </label>
      )}
      {error !== null && (
        <p id={idError} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(claveErrorKit(error, 'capacidad'))}
        </p>
      )}
      <div className={estilos.botonesConfirmar}>
        <Boton type="submit" cargando={guardando} textoCargando={t('kits.nuevo.guardando')}>
          {t('kits.nuevo.guardar')}
        </Boton>
        <Boton variante="secundario" disabled={guardando} onClick={onCancelar}>
          {t('kits.nuevo.cancelar')}
        </Boton>
      </div>
    </form>
  )
}
