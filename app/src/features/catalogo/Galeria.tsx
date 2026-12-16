// Carril B. Foto grande con puntitos para pasar a la segunda (DESIGN.md §7). Máximo 2 fotos (RN-26).
// Sin foto, el ícono de la categoría (nunca fotos de internet).
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TipoIcono } from './estadoArticulo'
import { IconoArticulo } from './Iconos'
import estilos from './Galeria.module.css'

export function Galeria({ fotos, nombre, icono }: { fotos: readonly string[]; nombre: string; icono: TipoIcono }) {
  const { t } = useTranslation('catalogo')
  const [actual, setActual] = useState(0)
  const [fotosFallidas, setFotosFallidas] = useState<readonly string[]>([])
  const lista = fotos.slice(0, 2)
  const foto = lista[actual] ?? lista[0]
  return (
    <div className={estilos.galeria}>
      <div className={estilos.marco}>
        {foto && !fotosFallidas.includes(foto) ? (
          <img
            src={foto}
            alt={t('detalle.altFoto', { nombre, numero: actual + 1 })}
            onError={() => setFotosFallidas((anteriores) => [...anteriores, foto])}
          />
        ) : (
          <IconoArticulo tipo={icono} tamano={96} />
        )}
      </div>
      {lista.length > 1 && (
        <div className={estilos.puntos} role="group" aria-label={t('detalle.fotos')}>
          {lista.map((url, i) => (
            <button
              key={url}
              type="button"
              className={estilos.punto}
              aria-label={t('detalle.verFoto', { numero: i + 1 })}
              aria-pressed={i === actual}
              onClick={() => setActual(i)}
            >
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
