import type { LineaDespiece, TipoPieza } from '../types/cubicacion.ts'
import { pesoLineaKg } from './metricasCubicacion.ts'

export interface ConteoDespiece {
  vanosLargo: number
  vanosAncho: number
  longitudVanoM: number
  anchoVanoM: number
  nivelesEstructura: number
  nivelesTrabajo: number
}

export function generarDespieceDeterminista(conteo: ConteoDespiece): LineaDespiece[] {
  const apoyos = (conteo.vanosLargo + 1) * (conteo.vanosAncho + 1)
  const bandejasPorVano = conteo.anchoVanoM > 0.8 ? 3 : 2
  const piezas: Array<{ tipo: TipoPieza, descripcion: string, cantidad: number, pesoUnitarioKg: number }> = [
    {
      tipo: 'Pies derechos',
      descripcion: 'Pie derecho 2,00 m',
      cantidad: apoyos * conteo.nivelesEstructura,
      pesoUnitarioKg: 10.5,
    },
    {
      tipo: 'Husillos con placa base',
      descripcion: 'Husillo con placa base',
      cantidad: apoyos,
      pesoUnitarioKg: 4.5,
    },
    {
      tipo: 'Collarines de arranque',
      descripcion: 'Collarín de arranque',
      cantidad: apoyos,
      pesoUnitarioKg: 1.2,
    },
    {
      tipo: 'Largueros',
      descripcion: `Larguero longitudinal ${metros(conteo.longitudVanoM)} m`,
      cantidad: conteo.vanosLargo * (conteo.vanosAncho + 1) * (conteo.nivelesEstructura + 1),
      pesoUnitarioKg: 6,
    },
    {
      tipo: 'Travesaños',
      descripcion: `Travesaño transversal ${metros(conteo.anchoVanoM)} m`,
      cantidad: (conteo.vanosLargo + 1) * conteo.vanosAncho * (conteo.nivelesEstructura + 1),
      pesoUnitarioKg: 3.5,
    },
    {
      tipo: 'Diagonales',
      descripcion: 'Diagonal de arriostramiento',
      cantidad: conteo.vanosLargo * conteo.nivelesEstructura,
      pesoUnitarioKg: 8.5,
    },
    {
      tipo: 'Bandejas metálicas',
      descripcion: 'Bandeja metálica',
      cantidad: conteo.vanosLargo * conteo.nivelesTrabajo * bandejasPorVano,
      pesoUnitarioKg: 14.5,
    },
    {
      tipo: 'Rodapiés',
      descripcion: 'Rodapié perimetral',
      cantidad: (conteo.vanosLargo * 2 + conteo.vanosAncho * 2) * conteo.nivelesTrabajo,
      pesoUnitarioKg: 3.2,
    },
    {
      tipo: 'Escalerillas de acceso',
      descripcion: 'Escalerilla de acceso 2,00 m',
      cantidad: conteo.nivelesTrabajo,
      pesoUnitarioKg: 18,
    },
  ]

  return piezas.map(pieza => ({
    id: pieza.tipo,
    tipo: pieza.tipo,
    descripcion: pieza.descripcion,
    cantidad: pieza.cantidad,
    pesoUnitarioKg: pieza.pesoUnitarioKg,
    pesoTotalKg: pesoLineaKg(pieza.cantidad, pieza.pesoUnitarioKg),
  }))
}

function metros(valor: number): string {
  return String(valor).replace('.', ',')
}

export const RENDIMIENTO_ARMADO_HH_M3 = 0.55
export const FACTOR_ALTURA_HH = 1.15
export const UMBRAL_NIVELES_ALTURA = 4
export const FRACCION_DESARME = 0.6

export function horasHombreReferenciales(volumenNetoM3: number, nivelesEstructura: number) {
  const factor = nivelesEstructura >= UMBRAL_NIVELES_ALTURA ? FACTOR_ALTURA_HH : 1
  const armado = redondear1(Math.max(0, volumenNetoM3) * RENDIMIENTO_ARMADO_HH_M3 * factor)
  return {
    armado,
    desarme: redondear1(armado * FRACCION_DESARME),
  }
}

function redondear1(valor: number): number {
  return Math.round(valor * 10) / 10
}
