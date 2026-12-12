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

export function bandejasPorAncho(anchoVanoM: number): number {
  if (anchoVanoM >= 1.3) return 4
  if (anchoVanoM >= 0.9) return 3
  return 2
}

export function generarDespieceDeterminista(conteo: ConteoDespiece): LineaDespiece[] {
  const apoyos = (conteo.vanosLargo + 1) * (conteo.vanosAncho + 1)
  const bandejasPorVano = bandejasPorAncho(conteo.anchoVanoM)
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

export const DENSIDAD_ACERO_KG_M3 = 7850

export function volumenEstibadoUnitarioM3(tipo: TipoPieza, longitudVanoM: number, anchoVanoM: number): number {
  switch (tipo) {
    case 'Pies derechos': return 0.013
    case 'Largueros': return redondear3(longitudVanoM * 0.0048)
    case 'Travesaños': return redondear3(anchoVanoM * 0.0048)
    case 'Diagonales': return 0.014
    case 'Bandejas metálicas': return redondear3(longitudVanoM * 0.32 * 0.04)
    case 'Rodapiés': return 0.006
    case 'Escalerillas de acceso': return 0.04
    case 'Husillos con placa base': return 0.004
    case 'Collarines de arranque': return 0.001
    case 'Abrazaderas': return 0.001
    case 'Ménsulas': return 0.008
  }
}

export function volumenesFierro(
  despiece: Array<Pick<LineaDespiece, 'tipo' | 'cantidad'>>,
  pesoTotalKg: number,
  longitudVanoM: number,
  anchoVanoM: number,
) {
  const estibado = despiece.reduce(
    (suma, linea) => suma + linea.cantidad * volumenEstibadoUnitarioM3(linea.tipo, longitudVanoM, anchoVanoM),
    0,
  )
  return {
    estibadoM3: redondear2(estibado),
    aceroM3: redondear2(Math.max(0, pesoTotalKg) / DENSIDAD_ACERO_KG_M3),
  }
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

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100
}

function redondear3(valor: number): number {
  return Math.round(valor * 1000) / 1000
}
