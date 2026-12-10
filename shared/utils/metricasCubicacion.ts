import { ALTO_NIVEL_M, type ConteoVisual, type LineaDespiece, type ModoTarifa, type SolicitudCubicacion } from '../types/cubicacion.ts'

export function cantidadValida(cantidad: number): boolean {
  return Number.isInteger(cantidad) && cantidad >= 0
}

export function pesoLineaKg(cantidad: number, pesoUnitarioKg: number): number {
  if (!cantidadValida(cantidad)) {
    throw new Error('La cantidad debe ser un entero mayor o igual a cero.')
  }
  if (!Number.isFinite(pesoUnitarioKg) || pesoUnitarioKg < 0) {
    throw new Error('El peso unitario debe ser un número mayor o igual a cero.')
  }
  return redondear(cantidad * pesoUnitarioKg)
}

export function pesoTotalKg(lineas: Pick<LineaDespiece, 'cantidad' | 'pesoUnitarioKg'>[]): number {
  return redondear(lineas.reduce((suma, linea) => suma + pesoLineaKg(linea.cantidad, linea.pesoUnitarioKg), 0))
}

export function rangoVolumenM3(volumenNetoM3: number, margenErrorPorcentaje: number) {
  const factor = margenErrorPorcentaje / 100
  return {
    minimo: redondear(volumenNetoM3 * (1 - factor)),
    maximo: redondear(volumenNetoM3 * (1 + factor)),
  }
}

export function hayMedidasManuales(solicitud: Pick<SolicitudCubicacion, 'largoM' | 'anchoM' | 'altoM' | 'niveles'>): boolean {
  return solicitud.largoM != null || solicitud.anchoM != null || solicitud.altoM != null || solicitud.niveles != null
}

export function metricasDesdeConteo(conteo: ConteoVisual) {
  const largoM = conteo.vanosLargo * conteo.longitudVanoM
  const anchoM = conteo.vanosAncho * conteo.anchoVanoM
  const altoM = conteo.nivelesEstructura * ALTO_NIVEL_M
  return {
    largoM: Number(largoM.toFixed(2)),
    anchoM: Number(anchoM.toFixed(2)),
    altoM,
    volumenNetoM3: Number((largoM * anchoM * altoM).toFixed(1)),
    superficiePlataformasM2: Number((largoM * anchoM * conteo.nivelesTrabajo).toFixed(1)),
  }
}

export function certezaDeterminista(medidasManuales: boolean, baseObstruida: boolean): number {
  const base = medidasManuales ? 88 : 75
  return baseObstruida ? base - 5 : base
}

export function margenDesdeCerteza(certezaPorcentaje: number): number {
  if (certezaPorcentaje >= 80) return 8
  if (certezaPorcentaje >= 65) return 15
  return 25
}

export function motivoCertezaDeterminista(
  certezaPorcentaje: number,
  margenErrorPorcentaje: number,
  medidasManuales: boolean,
  baseObstruida: boolean,
): string {
  const origen = medidasManuales
    ? 'cotas manuales de terreno'
    : 'estimado por modulación estándar desde la foto, sin cota manual'
  const apoyo = baseObstruida ? ' y base obstruida' : ''
  return `Certeza ${certezaPorcentaje}% (±${margenErrorPorcentaje}%): ${origen}${apoyo}.`
}

export function costoArriendoClp(entrada: {
  modoTarifa: ModoTarifa
  volumenNetoM3: number
  dias: number | null
  tarifaClp: number | null
}): number | null {
  if (entrada.dias == null || entrada.tarifaClp == null) {
    return null
  }
  if (entrada.modoTarifa === 'por m³/día') {
    return Math.round(entrada.volumenNetoM3 * entrada.dias * entrada.tarifaClp)
  }
  return Math.round(entrada.dias * entrada.tarifaClp)
}

function redondear(valor: number): number {
  return Math.round(valor * 1000) / 1000
}
