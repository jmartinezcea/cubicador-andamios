import type { Cubicacion } from '#shared/types/cubicacion'
import { rangoVolumenM3 } from '#shared/utils/metricasCubicacion'

export function armarCsv(cubicacion: Cubicacion): string {
  const rango = rangoVolumenM3(cubicacion.volumenNetoM3, cubicacion.margenErrorPorcentaje)
  const filas: string[][] = [
    ['Campo', 'Valor'],
    ['Identificador', cubicacion.identificador],
    ['Sistema', cubicacion.sistema],
    ['Certeza %', numero(cubicacion.certezaPorcentaje)],
    ['Margen de error %', numero(cubicacion.margenErrorPorcentaje)],
    ['Volumen minimo m3', numero(rango.minimo)],
    ['Volumen maximo m3', numero(rango.maximo)],
    ['Motivo certeza', cubicacion.motivoCerteza],
    ['Vanos largo', cubicacion.conteo ? String(cubicacion.conteo.vanosLargo) : ''],
    ['Longitud vano m', cubicacion.conteo ? numero(cubicacion.conteo.longitudVanoM) : ''],
    ['Vanos ancho', cubicacion.conteo ? String(cubicacion.conteo.vanosAncho) : ''],
    ['Ancho vano m', cubicacion.conteo ? numero(cubicacion.conteo.anchoVanoM) : ''],
    ['Niveles estructura', cubicacion.conteo ? String(cubicacion.conteo.nivelesEstructura) : ''],
    ['Niveles trabajo', cubicacion.conteo ? String(cubicacion.conteo.nivelesTrabajo) : ''],
    ['Base obstruida', cubicacion.conteo ? (cubicacion.conteo.baseObstruida ? 'si' : 'no') : ''],
    ['Volumen neto m3', numero(cubicacion.volumenNetoM3)],
    ['Superficie plataformas m2', numero(cubicacion.superficiePlataformasM2)],
    ['Peso total kg', numero(cubicacion.pesoTotalKg)],
    ['Costo CLP', cubicacion.costoClp == null ? '' : numero(cubicacion.costoClp)],
    ['Supuestos', cubicacion.supuestos.join(' | ')],
    [],
    ['Pieza', 'Descripcion', 'Cantidad', 'Peso unitario kg', 'Peso total kg'],
    ...cubicacion.despiece.map(linea => [
      linea.tipo,
      linea.descripcion,
      numero(linea.cantidad),
      numero(linea.pesoUnitarioKg),
      numero(linea.pesoTotalKg),
    ]),
  ]
  return `\uFEFF${filas.map(fila => fila.map(celda).join(';')).join('\r\n')}`
}

export function descargarCsv(cubicacion: Cubicacion) {
  const blob = new Blob([armarCsv(cubicacion)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `cubicacion-${cubicacion.identificador.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}.csv`
  enlace.click()
  URL.revokeObjectURL(url)
}

function numero(valor: number): string {
  return String(valor).replace('.', ',')
}

function celda(valor: string): string {
  if (/[;"\r\n]/.test(valor)) return `"${valor.replaceAll('"', '""')}"`
  return valor
}
