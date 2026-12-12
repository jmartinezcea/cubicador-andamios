import type { CriterioNormativo, EstadoCriterio, EvaluacionNormativa, VeredictoArmado } from '../types/cubicacion.ts'

export const CRITERIOS_NORMATIVOS = [
  { id: 'base', titulo: 'Base y nivelación (husillos y tablones de reparto)' },
  { id: 'arriostramiento', titulo: 'Arriostramiento estructural (diagonales y rosetas)' },
  { id: 'plataformas', titulo: 'Plataformas de trabajo (bandejas completas y trabadas)' },
  { id: 'proteccion', titulo: 'Protección perimetral (doble baranda y rodapiés)' },
  { id: 'acceso', titulo: 'Acceso seguro y tarjeta de autorización' },
] as const

const DETALLE_SIN_EVALUAR = 'No evaluado en esta ficha.'
const RESUMEN_SIN_EVALUAR = 'Sin evaluación visual registrada en esta ficha.'

export function evaluacionPorDefecto(): EvaluacionNormativa {
  return {
    veredicto: 'CON_OBSERVACIONES',
    puntajeConstructivo: 0,
    resumenVeredicto: RESUMEN_SIN_EVALUAR,
    piezasFaltantesDetectadas: [],
    criterios: CRITERIOS_NORMATIVOS.map(criterio => ({
      id: criterio.id,
      titulo: criterio.titulo,
      estado: 'NO_VISIBLE',
      detalle: DETALLE_SIN_EVALUAR,
    })),
  }
}

export function normalizarEncuadre(entrada: Record<string, unknown>): { encuadreCortado: boolean, notaEncuadre: string } {
  const encuadreCortado = entrada.encuadreCortado === true
  const nota = textoCorto(entrada.notaEncuadre, 240)
  return {
    encuadreCortado,
    notaEncuadre: encuadreCortado ? (nota || 'El andamio continúa fuera del encuadre de las fotos.') : nota,
  }
}

export function normalizarEvaluacion(entrada: unknown): EvaluacionNormativa {
  const base = evaluacionPorDefecto()
  if (!esObjeto(entrada)) return base
  const resumen = textoCorto(entrada.resumenVeredicto, 240)
  return {
    veredicto: leerVeredicto(entrada.veredicto) ?? base.veredicto,
    puntajeConstructivo: leerPuntaje(entrada.puntajeConstructivo) ?? base.puntajeConstructivo,
    resumenVeredicto: resumen || base.resumenVeredicto,
    piezasFaltantesDetectadas: leerPiezas(entrada.piezasFaltantesDetectadas),
    criterios: leerCriterios(entrada.criterios),
  }
}

export function evaluacionDe(cubicacion: { evaluacionNormativa?: EvaluacionNormativa | null }): EvaluacionNormativa {
  return normalizarEvaluacion(cubicacion.evaluacionNormativa)
}

export function etiquetaVeredicto(veredicto: VeredictoArmado): string {
  if (veredicto === 'CUMPLE') return 'CUMPLE'
  if (veredicto === 'NO_CUMPLE') return 'NO CUMPLE'
  return 'CON OBSERVACIONES'
}

export function textoPreCertificacion(evaluacion: EvaluacionNormativa): string {
  return `${etiquetaVeredicto(evaluacion.veredicto)} · ${evaluacion.puntajeConstructivo}/100 · ${evaluacion.resumenVeredicto}`
}

export function textoPiezasFaltantes(evaluacion: EvaluacionNormativa): string {
  return evaluacion.piezasFaltantesDetectadas.join(' | ')
}

function leerCriterios(entrada: unknown): CriterioNormativo[] {
  const recibidos = Array.isArray(entrada) ? entrada.filter(esObjeto) : []
  return CRITERIOS_NORMATIVOS.map((canon, indice) => {
    const fila = recibidos.find(item => coincideCriterio(item, canon.id, canon.titulo)) ?? recibidos[indice]
    if (!fila) {
      return { id: canon.id, titulo: canon.titulo, estado: 'NO_VISIBLE', detalle: DETALLE_SIN_EVALUAR }
    }
    const detalle = textoCorto(fila.detalle, 240)
    return {
      id: canon.id,
      titulo: canon.titulo,
      estado: leerEstado(fila.estado) ?? 'NO_VISIBLE',
      detalle: detalle || 'Sin detalle.',
    }
  })
}

function coincideCriterio(item: Record<string, unknown>, id: string, titulo: string): boolean {
  const propio = typeof item.id === 'string' ? item.id.trim().toLowerCase() : ''
  if (propio === id) return true
  const texto = typeof item.titulo === 'string' ? item.titulo.toLowerCase() : ''
  return texto.length > 0 && titulo.toLowerCase().includes(texto.slice(0, 18))
}

function leerVeredicto(valor: unknown): VeredictoArmado | null {
  if (typeof valor !== 'string') return null
  const texto = valor.trim().toUpperCase().replace(/\s+/g, '_')
  if (texto === 'CUMPLE') return 'CUMPLE'
  if (texto === 'NO_CUMPLE') return 'NO_CUMPLE'
  if (texto === 'CON_OBSERVACIONES' || texto === 'CON_OBSERVACION') return 'CON_OBSERVACIONES'
  return null
}

function leerEstado(valor: unknown): EstadoCriterio | null {
  if (typeof valor !== 'string') return null
  const texto = valor.trim().toUpperCase().replace(/\s+/g, '_')
  if (texto === 'OK' || texto === 'CUMPLE') return 'OK'
  if (texto === 'ALERTA' || texto === 'OBSERVACION' || texto === 'CON_OBSERVACIONES') return 'ALERTA'
  if (texto === 'NO_VISIBLE' || texto === 'NO_SE_DISTINGUE') return 'NO_VISIBLE'
  return null
}

function leerPuntaje(valor: unknown): number | null {
  const numero = typeof valor === 'number' ? valor : Number.NaN
  if (!Number.isFinite(numero)) return null
  return Math.max(0, Math.min(100, Math.round(numero)))
}

function leerPiezas(valor: unknown): string[] {
  if (!Array.isArray(valor)) return []
  return valor
    .filter((item): item is string => typeof item === 'string')
    .map(item => item.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map(item => item.slice(0, 200))
}

function textoCorto(valor: unknown, maximo: number): string {
  if (typeof valor !== 'string') return ''
  return [...valor.trim()].slice(0, maximo).join('')
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}
