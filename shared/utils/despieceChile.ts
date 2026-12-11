import type { LineaDespiece } from '../types/cubicacion.ts'
import { pesoLineaKg } from './metricasCubicacion.ts'

const PESO_COLLARIN_KG = 0.4

export function aplicarDespieceEstandarChile(lineas: LineaDespiece[]): LineaDespiece[] {
  const salida = lineas.filter(linea => linea.tipo !== 'Rosetas' as LineaDespiece['tipo'])
  const husillos = salida.find(linea => linea.tipo === 'Husillos con placa base')
  const cantidad = husillos?.cantidad ?? 0
  const indice = salida.findIndex(linea => linea.tipo === 'Collarines de arranque')
  if (indice >= 0) {
    const actual = salida[indice]
    if (!actual) return salida
    salida[indice] = {
      ...actual,
      cantidad,
      pesoTotalKg: pesoLineaKg(cantidad, actual.pesoUnitarioKg),
    }
    return salida
  }
  if (cantidad <= 0) return salida
  salida.push({
    id: 'collarines-arranque',
    tipo: 'Collarines de arranque',
    descripcion: 'Collarín de arranque',
    cantidad,
    pesoUnitarioKg: PESO_COLLARIN_KG,
    pesoTotalKg: pesoLineaKg(cantidad, PESO_COLLARIN_KG),
  })
  return salida
}
