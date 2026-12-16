// Carril B. Formulario "Agregar equipo" de Inventario (spec 02d CA-1 a CA-3, DE-25).
// Lo que se escribió se queda si la base responde con error; el error sale junto a su campo (DESIGN.md §10).
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { cargarCategorias, crearEquipo, ErrorInventario, type CodigoInventario, type EquipoNuevo } from './inventarioApi'
import { useCarga } from './useCarga'
import estilos from './PaginaInventario.module.css'

interface Props {
  onAgregado: () => void
  onCancelar: () => void
}

/** Qué campo marca cada error de la base; los demás salen debajo del formulario. */
const CAMPO: Partial<Record<CodigoInventario, 'nombre' | 'categoria' | 'cuantos'>> = {
  invalid_name: 'nombre',
  duplicate_name: 'nombre',
  invalid_category: 'categoria',
  invalid_amount: 'cuantos',
}

export function FormularioEquipo({ onAgregado, onCancelar }: Props) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const categorias = useCarga('categorias', cargarCategorias)
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState('')
  const [tipo, setTipo] = useState<EquipoNuevo['tipo']>('unidades')
  const [cuantos, setCuantos] = useState('1')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<CodigoInventario | null>(null)
  const campoConError = error ? CAMPO[error] : undefined
  const idError = `${id}-error`
  const describir = (campo: 'nombre' | 'categoria' | 'cuantos') => (campoConError === campo ? idError : undefined)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (guardando) return // sin doble envío (CA-8)
    const limpio = nombre.trim()
    if (limpio === '' || limpio.length > 120) return setError('invalid_name')
    const numero = Number(cuantos)
    const [minimo, maximo] = tipo === 'unidades' ? [1, 50] : [1, 999]
    if (cuantos.trim() === '' || !Number.isInteger(numero) || numero < minimo || numero > maximo) return setError('invalid_amount')
    setGuardando(true)
    setError(null)
    try {
      await crearEquipo({ nombre: limpio, categoria: categoria ? Number(categoria) : null, tipo, cuantos: numero })
      onAgregado()
    } catch (err) {
      setError(err instanceof ErrorInventario ? err.codigo : 'red')
      setGuardando(false)
    }
  }

  const mensaje = error && t(`inventario.errores.${error === 'in_use' ? 'red' : error}`)

  return (
    <form className={estilos.formulario} aria-labelledby={`${id}-titulo`} onSubmit={(e) => void enviar(e)} noValidate>
      <h2 id={`${id}-titulo`} className={estilos.nombre}>
        {t('inventario.nuevo.titulo')}
      </h2>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('inventario.nuevo.nombre')}</span>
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
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('inventario.nuevo.categoria')}</span>
        <select
          className={estilos.selectorEstado}
          value={categoria}
          aria-invalid={campoConError === 'categoria' || undefined}
          aria-describedby={describir('categoria')}
          onChange={(e) => setCategoria(e.target.value)}
        >
          <option value="">{t('inventario.nuevo.sinCategoria')}</option>
          {categorias.estado === 'listo' &&
            categorias.datos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </label>
      <fieldset className={estilos.grupoOpciones}>
        <legend className={estilos.etiquetaEstado}>{t('inventario.nuevo.comoSeCuenta')}</legend>
        {(['unidades', 'cantidad'] as const).map((opcion) => (
          <label key={opcion} className={estilos.opcion}>
            <input type="radio" name={`${id}-tipo`} checked={tipo === opcion} onChange={() => setTipo(opcion)} />
            {t(opcion === 'unidades' ? 'inventario.nuevo.conNumero' : 'inventario.nuevo.sinNumero')}
          </label>
        ))}
      </fieldset>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>
          {t(tipo === 'unidades' ? 'inventario.nuevo.unidades' : 'inventario.nuevo.cantidad')}
        </span>
        <input
          className={estilos.selectorEstado}
          type="number"
          inputMode="numeric"
          min={1}
          max={tipo === 'unidades' ? 50 : 999}
          value={cuantos}
          aria-invalid={campoConError === 'cuantos' || undefined}
          aria-describedby={describir('cuantos')}
          onChange={(e) => setCuantos(e.target.value)}
        />
      </label>
      {mensaje && (
        <p id={idError} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {mensaje}
        </p>
      )}
      <div className={estilos.botonesConfirmar}>
        <Boton type="submit" cargando={guardando} textoCargando={t('inventario.nuevo.guardando')}>
          {t('inventario.nuevo.guardar')}
        </Boton>
        <Boton variante="secundario" disabled={guardando} onClick={onCancelar}>
          {t('inventario.nuevo.cancelar')}
        </Boton>
      </div>
    </form>
  )
}
