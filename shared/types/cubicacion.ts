export const SISTEMAS = [
  'Multidireccional (Layher/Peri)',
  'Fachada',
  'Torre Móvil',
  'Voladizo / Colgante',
] as const

export const TIPOS_PIEZA = [
  'Pies derechos',
  'Largueros',
  'Travesaños',
  'Diagonales',
  'Bandejas metálicas',
  'Rodapiés',
  'Husillos con placa base',
  'Collarines de arranque',
  'Abrazaderas',
  'Ménsulas',
  'Escalerillas de acceso',
] as const

export const ALIAS_TIPO_PIEZA: Record<string, TipoPieza> = {
  'Verticales': 'Pies derechos',
  'Horizontales': 'Largueros',
  'Plataformas metálicas': 'Bandejas metálicas',
  'Bases regulables': 'Husillos con placa base',
  'Collarines': 'Collarines de arranque',
  'Rosetas/Abrazaderas': 'Abrazaderas',
  'Abrazaderas de andamio': 'Abrazaderas',
}

export const NIVELES_CONFIANZA = ['Alto', 'Medio', 'Bajo'] as const

export const MODOS_TARIFA = ['por m³/día', 'por día'] as const

export const MODELOS = [
  'google/gemini-3.5-flash',
  'deepseek/deepseek-v4.1-flash',
  'qwen/qwen4-35b-a3b',
  'minimax/minimax-m3.1-flash',
] as const

export const MODELO_POR_DEFECTO: ModeloCubicacion = 'google/gemini-3.5-flash'

export const ORIGENES_DIMENSION = ['estimadas', 'validadas', 'corregidas'] as const

export const MAX_IDENTIFICADOR = 120
export const MAX_NOTAS = 2000
export const MAX_IMAGENES = 4
export const MAX_IMAGEN_BYTES = 15 * 1024 * 1024
export const MAX_BASE64_IMAGEN = 12 * 1024 * 1024
export const MAX_CUERPO_BYTES = 50 * 1024 * 1024

export const MIME_ADMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'] as const

export type SistemaAndamio = (typeof SISTEMAS)[number]
export type TipoPieza = (typeof TIPOS_PIEZA)[number]
export type Confianza = (typeof NIVELES_CONFIANZA)[number]
export type ModoTarifa = (typeof MODOS_TARIFA)[number]
export type ModeloCubicacion = (typeof MODELOS)[number]
export type OrigenDimension = (typeof ORIGENES_DIMENSION)[number]
export type MimeImagen = (typeof MIME_ADMITIDOS)[number]

export interface ImagenSolicitud {
  mimeType: MimeImagen
  dataUrl: string
}

export interface SolicitudCubicacion {
  identificador: string
  areaSector: string
  tarjetaAndamio: string
  contratista: string
  sistema: SistemaAndamio
  largoM: number | null
  anchoM: number | null
  altoM: number | null
  niveles: number | null
  diasArriendo: number | null
  tarifaClp: number | null
  modoTarifa: ModoTarifa
  notas: string
  modelo: ModeloCubicacion
  imagenes: ImagenSolicitud[]
  anchoCuerpoM: AnchoVanoM | null
  longitudVanoM: LongitudVanoM | null
  referenciaVisual: boolean
}

export interface LineaDespiece {
  id: string
  tipo: TipoPieza
  descripcion: string
  cantidad: number
  pesoUnitarioKg: number
  pesoTotalKg: number
}

export const LONGITUDES_VANO_M = [2.07, 2.57, 3.07] as const
export const ANCHOS_VANO_M = [0.73, 1.09, 1.4] as const
export const ALTO_NIVEL_M = 2

export type LongitudVanoM = (typeof LONGITUDES_VANO_M)[number]
export type AnchoVanoM = (typeof ANCHOS_VANO_M)[number]

export interface ConteoVisual {
  vanosLargo: number
  longitudVanoM: LongitudVanoM
  vanosAncho: number
  anchoVanoM: AnchoVanoM
  nivelesEstructura: number
  nivelesTrabajo: number
  baseObstruida: boolean
}

export interface DimensionesEstimadas {
  largoM: number
  anchoM: number
  altoM: number
  niveles: number
  cuerposFrente: number
}

export const VEREDICTOS_ARMADO = ['CUMPLE', 'CON_OBSERVACIONES', 'NO_CUMPLE'] as const
export const ESTADOS_CRITERIO = ['OK', 'ALERTA', 'NO_VISIBLE'] as const

export type VeredictoArmado = (typeof VEREDICTOS_ARMADO)[number]
export type EstadoCriterio = (typeof ESTADOS_CRITERIO)[number]

export interface CriterioNormativo {
  id: string
  titulo: string
  estado: EstadoCriterio
  detalle: string
}

export interface EvaluacionNormativa {
  veredicto: VeredictoArmado
  puntajeConstructivo: number
  resumenVeredicto: string
  piezasFaltantesDetectadas: string[]
  criterios: CriterioNormativo[]
}

export interface Cubicacion {
  id: string
  identificador: string
  areaSector: string
  tarjetaAndamio: string
  contratista: string
  sistema: SistemaAndamio
  modelo: string
  esAndamio: boolean
  resumenEstructura: string
  comoFunciona: string[]
  conteo: ConteoVisual
  dimensionesEstimadas: DimensionesEstimadas
  observacionesTerreno: string[]
  certezaPorcentaje: number
  margenErrorPorcentaje: number
  motivoCerteza: string
  volumenNetoM3: number
  superficiePlataformasM2: number
  pesoTotalKg: number
  largoMedidoM: number | null
  altoMedidoM: number | null
  modulacionFijada: boolean
  referenciaVisual: boolean
  hhArmado: number
  hhDesarme: number
  costoClp: number | null
  diasArriendo: number | null
  tarifaClp: number | null
  modoTarifa: ModoTarifa
  despiece: LineaDespiece[]
  supuestos: string[]
  creadoEn: string
  imagenPrincipal: string | null
  encuadreCortado: boolean
  notaEncuadre: string
  evaluacionNormativa: EvaluacionNormativa
}
