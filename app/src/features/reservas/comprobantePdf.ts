// Carril C. Comprobante en PDF, hecho en el navegador (sin servicios externos ni costo). NO es un comprobante de pago.
// El logo oficial se toma de app/public/logo-usfq.png si el equipo lo agrega; nunca se dibuja uno parecido.
import type { jsPDF } from 'jspdf'

export interface DatosComprobante {
  archivo: string
  titulo: string
  subtitulo: string
  /** Pares "etiqueta: valor" en orden. */
  datos: [string, string][]
  tituloArticulos: string
  articulos: string[]
  pie: string
}

export const RUTA_LOGO = '/logo-usfq.png'

const token = (nombre: string) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim() || 'black'

async function cargarLogo(): Promise<HTMLImageElement | null> {
  const imagen = new Image()
  imagen.src = RUTA_LOGO
  try {
    await imagen.decode()
    return imagen
  } catch {
    return null // sin logo en public/ (o el rewrite de Render devolvió index.html)
  }
}

export function dibujarComprobante(doc: jsPDF, d: DatosComprobante, logo: HTMLImageElement | null) {
  const margen = 20
  const ancho = doc.internal.pageSize.getWidth() - margen * 2
  const limite = doc.internal.pageSize.getHeight() - 25
  let y = 22
  const escribir = (texto: string, x: number, tamano: number, negrita = false, anchoTexto = ancho) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal').setFontSize(tamano)
    const alto = tamano * 0.5
    for (const linea of doc.splitTextToSize(texto, anchoTexto) as string[]) {
      if (y > limite) {
        doc.addPage()
        y = 22
      }
      doc.text(linea, x, y)
      y += alto
    }
  }

  if (logo) {
    const alto = 14
    doc.addImage(logo, 'PNG', margen, 14, (logo.naturalWidth / logo.naturalHeight) * alto, alto)
    y = 40
  }
  doc.setTextColor(token('--color-texto'))
  escribir(d.titulo, margen, 20, true)
  escribir(d.subtitulo, margen, 12)
  doc.setDrawColor(token('--color-rojo')).setLineWidth(0.8).line(margen, y, margen + 20, y)
  y += 10
  for (const [etiqueta, valor] of d.datos) {
    const arriba = y
    escribir(etiqueta, margen, 10, true, 50)
    const abajo = y
    if (abajo > arriba) y = arriba
    escribir(valor, margen + 55, 10, false, ancho - 55)
    y = Math.max(y, abajo) + 2
  }
  y += 4
  escribir(d.tituloArticulos, margen, 13, true)
  y += 2
  for (const articulo of d.articulos) {
    escribir(`•  ${articulo}`, margen, 10)
    y += 1.5
  }
  y += 6
  escribir(d.pie, margen, 9)
}

export async function descargarComprobante(d: DatosComprobante): Promise<void> {
  const [{ jsPDF: Pdf }, logo] = await Promise.all([import('jspdf'), cargarLogo()])
  const doc = new Pdf({ unit: 'mm', format: 'a4' })
  dibujarComprobante(doc, d, logo)
  doc.save(d.archivo)
}
