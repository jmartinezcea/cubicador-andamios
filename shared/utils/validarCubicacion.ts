import {
  ALIAS_TIPO_PIEZA,
  ANCHOS_VANO_M,
  LONGITUDES_VANO_M,
  MAX_IDENTIFICADOR,
  MAX_IMAGENES,
  MAX_NOTAS,
  MIME_ADMITIDOS,
  MODELOS,
  MODOS_TARIFA,
  SISTEMAS,
  TIPOS_PIEZA,
  type ConteoVisual,
  type Cubicacion,
  type ImagenSolicitud,
  type LineaDespiece,
  type MimeImagen,
  type ModeloCubicacion,
  type ModoTarifa,
  type SistemaAndamio,
  type SolicitudCubicacion,
  type TipoPieza,
} from '../types/cubicacion.ts'
import { normalizarEncuadre, normalizarEvaluacion } from './evaluacionNormativa.ts'
import {
  certezaDeterminista,
  certezaPorCotaMedida,
  conteoCalibrado,
  costoArriendoClp,
  hayMedidasManuales,
  margenDesdeCerteza,
  metricasCalibradas,
  motivoCertezaDeterminista,
  pesoLineaKg,
  pesoTotalKg,
} from './metricasCubicacion.ts'
import { aplicarDespieceEstandarChile } from './despieceChile.ts'
import { horasHombreReferenciales } from './despieceDeterminista.ts'

export type Resultado<T> = { ok: true, valor: T } | { ok: false, error: string }

const DATA_URL = /^data:(image\/(?:jpeg|jpg|png|webp|heic));base64,[a-zA-Z0-9+/=\r\n]+$/i
export const IDENTIFICADOR_POR_DEFECTO = 'Inspección de terreno'
export const SUPUESTO_SIN_TARIFA = 'No se pudo cotizar el arriendo porque faltan tarifa o días.'
export const SUPUESTO_MODULACION = 'Modulación estándar Chile: vanos de 2,07 m, 2,57 m o 3,07 m; anchos de 0,73 m, 1,09 m o 1,40 m; altura entre niveles de 2,00 m.'
export const SUPUESTO_COTA_MEDIDA = 'El volumen envolvente usa la cota medida de terreno.'
export const SUPUESTO_MODULACION_FIJADA = 'La modulación de cuerpo y vano fue fijada en la calibración.'

export function validarSolicitud(entrada: unknown): Resultado<SolicitudCubicacion> {
  if (!esObjeto(entrada)) return fallo('La solicitud no es válida.')

  const identificadorTexto = typeof entrada.identificador === 'string' ? entrada.identificador.trim() : ''
  if ([...identificadorTexto].length > MAX_IDENTIFICADOR) return fallo('El nombre de la inspección supera 120 caracteres.')
  const identificador = identificadorTexto || IDENTIFICADOR_POR_DEFECTO
  const areaSector = textoCorto(entrada.areaSector, 'El área o sector')
  if (!areaSector.ok) return areaSector
  const tarjetaAndamio = textoCorto(entrada.tarjetaAndamio, 'El TAG o número de tarjeta')
  if (!tarjetaAndamio.ok) return tarjetaAndamio
  const contratista = textoCorto(entrada.contratista, 'La empresa o contratista')
  if (!contratista.ok) return contratista

  if (!esSistema(entrada.sistema)) return fallo('El sistema está pendiente.')

  const largoM = numeroOpcional(entrada.largoM, 'El largo')
  if (!largoM.ok) return largoM
  const largoFaena = cotaDeFaena(largoM.valor, 'El largo total medido')
  if (!largoFaena.ok) return largoFaena
  const anchoM = numeroOpcional(entrada.anchoM, 'El ancho')
  if (!anchoM.ok) return anchoM
  const altoM = numeroOpcional(entrada.altoM, 'El alto')
  if (!altoM.ok) return altoM
  const altoFaena = cotaDeFaena(altoM.valor, 'El alto total medido')
  if (!altoFaena.ok) return altoFaena
  const niveles = numeroOpcional(entrada.niveles, 'El número de niveles')
  if (!niveles.ok) return niveles
  const diasArriendo = numeroOpcional(entrada.diasArriendo, 'Los días de arriendo')
  if (!diasArriendo.ok) return diasArriendo
  const tarifaClp = numeroOpcional(entrada.tarifaClp, 'La tarifa')
  if (!tarifaClp.ok) return tarifaClp

  if (!esModoTarifa(entrada.modoTarifa)) return fallo('El modo de tarifa no es válido.')

  const notas = typeof entrada.notas === 'string' ? entrada.notas.trim() : ''
  if ([...notas].length > MAX_NOTAS) return fallo('Las notas superan 2000 caracteres.')

  if (typeof entrada.modelo !== 'string' || !esModelo(entrada.modelo)) {
    return fallo('El modelo no está en la lista permitida.')
  }

  const anchoCuerpoM = medidaOpcional(entrada.anchoCuerpoM, ANCHOS_VANO_M, 'El ancho de cuerpo')
  if (!anchoCuerpoM.ok) return anchoCuerpoM
  const longitudVanoM = medidaOpcional(entrada.longitudVanoM, LONGITUDES_VANO_M, 'La longitud de vano')
  if (!longitudVanoM.ok) return longitudVanoM
  const referenciaVisual = bandera(entrada.referenciaVisual, 'La referencia visual')
  if (!referenciaVisual.ok) return referenciaVisual

  if (!Array.isArray(entrada.imagenes)) return fallo('Falta la lista de imágenes.')
  if (entrada.imagenes.length < 1) return fallo('Agrega al menos una imagen.')
  if (entrada.imagenes.length > MAX_IMAGENES) return fallo('Solo se admiten 4 imágenes.')

  const imagenes: ImagenSolicitud[] = []
  for (const imagen of entrada.imagenes) {
    const revisada = validarImagen(imagen)
    if (!revisada.ok) return revisada
    imagenes.push(revisada.valor)
  }

  return {
    ok: true,
    valor: {
      identificador,
      areaSector: areaSector.valor,
      tarjetaAndamio: tarjetaAndamio.valor,
      contratista: contratista.valor,
      sistema: entrada.sistema,
      largoM: largoM.valor,
      anchoM: anchoM.valor,
      altoM: altoM.valor,
      niveles: niveles.valor,
      diasArriendo: diasArriendo.valor,
      tarifaClp: tarifaClp.valor,
      modoTarifa: entrada.modoTarifa,
      notas,
      modelo: entrada.modelo,
      imagenes,
      anchoCuerpoM: anchoCuerpoM.valor,
      longitudVanoM: longitudVanoM.valor,
      referenciaVisual: referenciaVisual.valor,
    },
  }
}

export function normalizarRespuestaModelo(
  entrada: unknown,
  solicitud: SolicitudCubicacion,
): Resultado<Cubicacion> {
  if (!esObjeto(entrada)) return fallo('La respuesta del cálculo no es un objeto.')
  if (respuestaSinAndamio(entrada)) return cubicacionSinAndamio(entrada, solicitud)

  const resumenEstructura = typeof entrada.resumenEstructura === 'string' ? entrada.resumenEstructura.trim() : ''
  if (!resumenEstructura) return fallo('La respuesta no trae el resumen de la estructura.')

  const comoFunciona = leerTextos(entrada.comoFunciona, 'El funcionamiento', 3, 3)
  if (!comoFunciona.ok) return comoFunciona
  const observacionesTerreno = leerTextos(entrada.observacionesTerreno, 'Las observaciones', 0, 6)
  if (!observacionesTerreno.ok) return observacionesTerreno

  const conteoLeido = leerConteo(entrada)
  if (!conteoLeido.ok) return conteoLeido
  const conteo = conteoCalibrado(conteoLeido.valor, solicitud)
  const cotasMedidas = solicitud.largoM != null || solicitud.altoM != null
  const metricas = metricasCalibradas(conteo, { largoMedidoM: solicitud.largoM, altoMedidoM: solicitud.altoM })
  const manuales = hayMedidasManuales(solicitud)
  const certezaPorcentaje = cotasMedidas
    ? certezaPorCotaMedida(solicitud.largoM != null, solicitud.altoM != null)
    : certezaDeterminista(manuales, conteo.baseObstruida)
  const margenErrorPorcentaje = margenDesdeCerteza(certezaPorcentaje)

  if (!Array.isArray(entrada.despiece) || entrada.despiece.length === 0) {
    return fallo('La respuesta no trae despiece.')
  }
  const despiece: LineaDespiece[] = []
  for (const [indice, linea] of entrada.despiece.entries()) {
    const revisada = leerLinea(linea, indice)
    if (!revisada.ok) return revisada
    if (revisada.valor) despiece.push(revisada.valor)
  }
  if (despiece.length === 0) return fallo('La respuesta no trae despiece.')
  const despieceChile = aplicarDespieceEstandarChile(despiece)

  if (!Array.isArray(entrada.supuestos) || entrada.supuestos.some(item => typeof item !== 'string')) {
    return fallo('Los supuestos no tienen el formato esperado.')
  }
  const supuestos = entrada.supuestos.map(item => item.trim()).filter(Boolean)
  if (supuestos.length === 0) return fallo('La respuesta no trae supuestos.')

  const costoClp = costoArriendoClp({
    modoTarifa: solicitud.modoTarifa,
    volumenNetoM3: metricas.volumenNetoM3,
    dias: solicitud.diasArriendo,
    tarifaClp: solicitud.tarifaClp,
  })
  const horas = horasHombreReferenciales(metricas.volumenNetoM3, conteo.nivelesEstructura)
  const cotizacionIncompleta = (solicitud.diasArriendo == null) !== (solicitud.tarifaClp == null)
  if (cotizacionIncompleta && !supuestos.some(texto => texto.toLowerCase().includes('cotizar'))) {
    supuestos.push(SUPUESTO_SIN_TARIFA)
  }
  if (
    solicitud.sistema === 'Multidireccional (Layher/Peri)'
    && !supuestos.some(texto => texto.includes('2,57') || texto.includes('2.57'))
  ) {
    supuestos.push(SUPUESTO_MODULACION)
  }
  if (cotasMedidas && !supuestos.includes(SUPUESTO_COTA_MEDIDA)) supuestos.push(SUPUESTO_COTA_MEDIDA)
  if ((solicitud.anchoCuerpoM != null || solicitud.longitudVanoM != null) && !supuestos.includes(SUPUESTO_MODULACION_FIJADA)) {
    supuestos.push(SUPUESTO_MODULACION_FIJADA)
  }
  const encuadre = normalizarEncuadre(entrada)
  const evaluacionNormativa = normalizarEvaluacion(entrada.evaluacionNormativa)

  return {
    ok: true,
    valor: {
      id: typeof entrada.id === 'string' && entrada.id.trim() ? entrada.id.trim() : crypto.randomUUID(),
      identificador: solicitud.identificador,
      areaSector: solicitud.areaSector,
      tarjetaAndamio: solicitud.tarjetaAndamio,
      contratista: solicitud.contratista,
      sistema: solicitud.sistema,
      modelo: solicitud.modelo,
      esAndamio: true,
      resumenEstructura,
      comoFunciona: comoFunciona.valor,
      conteo,
      dimensionesEstimadas: {
        largoM: metricas.largoM,
        anchoM: metricas.anchoM,
        altoM: metricas.altoM,
        niveles: conteo.nivelesEstructura,
        cuerposFrente: conteo.vanosLargo,
      },
      observacionesTerreno: observacionesTerreno.valor,
      certezaPorcentaje,
      margenErrorPorcentaje,
      motivoCerteza: motivoCertezaDeterminista(certezaPorcentaje, margenErrorPorcentaje, manuales, conteo.baseObstruida, cotasMedidas),
      volumenNetoM3: metricas.volumenNetoM3,
      superficiePlataformasM2: metricas.superficiePlataformasM2,
      pesoTotalKg: pesoTotalKg(despieceChile),
      largoMedidoM: solicitud.largoM,
      altoMedidoM: solicitud.altoM,
      modulacionFijada: solicitud.anchoCuerpoM != null || solicitud.longitudVanoM != null,
      referenciaVisual: solicitud.referenciaVisual,
      hhArmado: horas.armado,
      hhDesarme: horas.desarme,
      costoClp,
      diasArriendo: solicitud.diasArriendo,
      tarifaClp: solicitud.tarifaClp,
      modoTarifa: solicitud.modoTarifa,
      despiece: despieceChile,
      supuestos,
      creadoEn: new Date().toISOString(),
      imagenPrincipal: null,
      encuadreCortado: encuadre.encuadreCortado,
      notaEncuadre: encuadre.notaEncuadre,
      evaluacionNormativa,
    },
  }
}

const RESUMEN_SIN_ANDAMIO = 'No se identifica una estructura de andamio para cubicar.'

function respuestaSinAndamio(entrada: Record<string, unknown>): boolean {
  if (entrada.esAndamio === false || entrada.sinEstructura === true) return true
  const fuente = esObjeto(entrada.conteo) ? entrada.conteo : entrada
  return fuente.vanosLargo === 0 || fuente.nivelesEstructura === 0
}

function cubicacionSinAndamio(
  entrada: Record<string, unknown>,
  solicitud: SolicitudCubicacion,
): Resultado<Cubicacion> {
  const resumen = typeof entrada.resumenEstructura === 'string' ? entrada.resumenEstructura.trim() : ''
  const encuadre = normalizarEncuadre(entrada)
  return {
    ok: true,
    valor: {
      id: typeof entrada.id === 'string' && entrada.id.trim() ? entrada.id.trim() : crypto.randomUUID(),
      identificador: solicitud.identificador,
      areaSector: solicitud.areaSector,
      tarjetaAndamio: solicitud.tarjetaAndamio,
      contratista: solicitud.contratista,
      sistema: solicitud.sistema,
      modelo: solicitud.modelo,
      esAndamio: false,
      resumenEstructura: resumen || RESUMEN_SIN_ANDAMIO,
      comoFunciona: textosSuaves(entrada.comoFunciona, 3),
      conteo: {
        vanosLargo: 0,
        longitudVanoM: 3.07,
        vanosAncho: 0,
        anchoVanoM: 0.73,
        nivelesEstructura: 0,
        nivelesTrabajo: 0,
        baseObstruida: false,
      },
      dimensionesEstimadas: {
        largoM: 0,
        anchoM: 0,
        altoM: 0,
        niveles: 0,
        cuerposFrente: 0,
      },
      observacionesTerreno: textosSuaves(entrada.observacionesTerreno, 3),
      certezaPorcentaje: 0,
      margenErrorPorcentaje: 0,
      motivoCerteza: 'No se detectó un andamio en la imagen.',
      volumenNetoM3: 0,
      superficiePlataformasM2: 0,
      pesoTotalKg: 0,
      largoMedidoM: solicitud.largoM,
      altoMedidoM: solicitud.altoM,
      modulacionFijada: solicitud.anchoCuerpoM != null || solicitud.longitudVanoM != null,
      referenciaVisual: solicitud.referenciaVisual,
      hhArmado: 0,
      hhDesarme: 0,
      costoClp: null,
      diasArriendo: solicitud.diasArriendo,
      tarifaClp: solicitud.tarifaClp,
      modoTarifa: solicitud.modoTarifa,
      despiece: [],
      supuestos: [],
      creadoEn: new Date().toISOString(),
      imagenPrincipal: null,
      encuadreCortado: encuadre.encuadreCortado,
      notaEncuadre: encuadre.notaEncuadre,
      evaluacionNormativa: normalizarEvaluacion(entrada.evaluacionNormativa),
    },
  }
}

function textosSuaves(entrada: unknown, maximo: number): string[] {
  if (!Array.isArray(entrada)) return []
  return entrada
    .filter((item): item is string => typeof item === 'string')
    .map(item => item.trim())
    .filter(Boolean)
    .slice(0, maximo)
}

function leerConteo(entrada: Record<string, unknown>): Resultado<ConteoVisual> {
  const fuente = esObjeto(entrada.conteo) ? entrada.conteo : entrada
  const vanosLargo = enteroPositivo(fuente.vanosLargo, 'Los vanos de largo')
  if (!vanosLargo.ok) return vanosLargo
  const longitudVanoM = medidaPermitida(fuente.longitudVanoM, LONGITUDES_VANO_M, 'La longitud de vano')
  if (!longitudVanoM.ok) return longitudVanoM
  const vanosAncho = enteroPositivo(fuente.vanosAncho, 'Los vanos de ancho')
  if (!vanosAncho.ok) return vanosAncho
  const anchoVanoM = medidaPermitida(fuente.anchoVanoM, ANCHOS_VANO_M, 'El ancho de vano')
  if (!anchoVanoM.ok) return anchoVanoM
  const nivelesEstructura = enteroPositivo(fuente.nivelesEstructura, 'Los niveles de estructura')
  if (!nivelesEstructura.ok) return nivelesEstructura
  const nivelesTrabajo = enteroNoNegativo(fuente.nivelesTrabajo, 'Los niveles de trabajo')
  if (!nivelesTrabajo.ok) return nivelesTrabajo
  if (typeof fuente.baseObstruida !== 'boolean') return fallo('La base obstruida debe ser verdadero o falso.')
  return {
    ok: true,
    valor: {
      vanosLargo: vanosLargo.valor,
      longitudVanoM: longitudVanoM.valor,
      vanosAncho: vanosAncho.valor,
      anchoVanoM: anchoVanoM.valor,
      nivelesEstructura: nivelesEstructura.valor,
      nivelesTrabajo: nivelesTrabajo.valor,
      baseObstruida: fuente.baseObstruida,
    },
  }
}

function leerTextos(entrada: unknown, nombre: string, minimo: number, maximo: number): Resultado<string[]> {
  if (!Array.isArray(entrada) || entrada.some(item => typeof item !== 'string')) {
    return fallo(`${nombre} no tiene el formato esperado.`)
  }
  const textos = entrada.map(item => item.trim()).filter(Boolean).slice(0, maximo)
  if (textos.length < minimo) return fallo(`${nombre} está incompleto.`)
  return { ok: true, valor: textos }
}

const TIPOS_OMITIDOS = new Set(['Rosetas', 'Roseta'])

function leerLinea(entrada: unknown, indice: number): Resultado<LineaDespiece | null> {
  if (!esObjeto(entrada)) return fallo(`La línea ${indice + 1} del despiece no es válida.`)
  if (typeof entrada.tipo === 'string' && TIPOS_OMITIDOS.has(entrada.tipo.trim())) {
    return { ok: true, valor: null }
  }
  const tipo = tipoPieza(entrada.tipo)
  if (!tipo) return fallo('Hay una pieza cuyo tipo no está en el catálogo.')
  const descripcion = typeof entrada.descripcion === 'string' ? entrada.descripcion.trim() : ''
  if (!descripcion) return fallo(`La línea ${indice + 1} no trae descripción.`)
  if (typeof entrada.cantidad !== 'number' || !Number.isInteger(entrada.cantidad) || entrada.cantidad < 0) {
    return fallo(`La cantidad de ${entrada.tipo} no es un entero mayor o igual a cero.`)
  }
  if (typeof entrada.pesoUnitarioKg !== 'number' || !Number.isFinite(entrada.pesoUnitarioKg) || entrada.pesoUnitarioKg < 0) {
    return fallo(`El peso unitario de ${entrada.tipo} no es válido.`)
  }
  return {
    ok: true,
    valor: {
      id: typeof entrada.id === 'string' && entrada.id.trim() ? entrada.id.trim() : `linea-${indice + 1}`,
      tipo,
      descripcion,
      cantidad: entrada.cantidad,
      pesoUnitarioKg: entrada.pesoUnitarioKg,
      pesoTotalKg: pesoLineaKg(entrada.cantidad, entrada.pesoUnitarioKg),
    },
  }
}

function validarImagen(entrada: unknown): Resultado<ImagenSolicitud> {
  if (!esObjeto(entrada) || typeof entrada.dataUrl !== 'string') {
    return fallo('Una imagen no tiene un formato admitido.')
  }
  const coincidencia = DATA_URL.exec(entrada.dataUrl.trim())
  if (!coincidencia) return fallo('Solo se aceptan imágenes JPEG, PNG o WebP en data URL.')
  const capturado = coincidencia[1].toLowerCase()
  const mimeType = (capturado === 'image/jpg' ? 'image/jpeg' : capturado) as MimeImagen
  if (!MIME_ADMITIDOS.includes(mimeType)) return fallo('Solo se aceptan imágenes JPEG, PNG o WebP.')
  if (entrada.dataUrl.startsWith('http://') || entrada.dataUrl.startsWith('https://')) {
    return fallo('No se aceptan direcciones remotas de imagen.')
  }
  return { ok: true, valor: { mimeType, dataUrl: entrada.dataUrl.trim() } }
}

function textoCorto(valor: unknown, nombre: string): Resultado<string> {
  const texto = typeof valor === 'string' ? valor.trim() : ''
  if ([...texto].length > MAX_IDENTIFICADOR) return fallo(`${nombre} supera 120 caracteres.`)
  return { ok: true, valor: texto }
}

const COTA_MIN_M = 0.5
const COTA_MAX_M = 200

function cotaDeFaena(valor: number | null, nombre: string): Resultado<number | null> {
  if (valor == null) return { ok: true, valor: null }
  if (valor < COTA_MIN_M || valor > COTA_MAX_M) {
    return fallo(`${nombre} debe estar entre 0,5 m y 200 m.`)
  }
  return { ok: true, valor }
}

function numeroOpcional(valor: unknown, nombre: string): Resultado<number | null> {
  if (valor == null || valor === '') return { ok: true, valor: null }
  const numero = typeof valor === 'number' ? valor : Number.NaN
  if (!Number.isFinite(numero) || numero <= 0) return fallo(`${nombre} debe ser mayor que cero.`)
  return { ok: true, valor: numero }
}

function medidaOpcional<T extends number>(valor: unknown, permitidas: readonly T[], nombre: string): Resultado<T | null> {
  if (valor == null || valor === '') return { ok: true, valor: null }
  return medidaPermitida(valor, permitidas, nombre)
}

function bandera(valor: unknown, nombre: string): Resultado<boolean> {
  if (valor == null || valor === '') return { ok: true, valor: false }
  if (typeof valor === 'boolean') return { ok: true, valor }
  return fallo(`${nombre} no es válida.`)
}

function medidaPermitida<T extends number>(valor: unknown, permitidas: readonly T[], nombre: string): Resultado<T> {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return fallo(`${nombre} no es una medida estándar.`)
  const canonica = permitidas.find(item => Math.abs(item - valor) < 0.001)
  if (canonica == null) return fallo(`${nombre} no es una medida estándar.`)
  return { ok: true, valor: canonica }
}

function enteroNoNegativo(valor: unknown, nombre: string): Resultado<number> {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0) {
    return fallo(`${nombre} debe ser un entero mayor o igual a cero.`)
  }
  return { ok: true, valor }
}

function enteroPositivo(valor: unknown, nombre: string): Resultado<number> {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor <= 0) {
    return fallo(`${nombre} debe ser un entero mayor que cero.`)
  }
  return { ok: true, valor }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function esSistema(valor: unknown): valor is SistemaAndamio {
  return typeof valor === 'string' && (SISTEMAS as readonly string[]).includes(valor)
}

function esModoTarifa(valor: unknown): valor is ModoTarifa {
  return typeof valor === 'string' && (MODOS_TARIFA as readonly string[]).includes(valor)
}

function esModelo(valor: string): valor is ModeloCubicacion {
  return (MODELOS as readonly string[]).includes(valor)
}

function tipoPieza(valor: unknown): TipoPieza | null {
  if (typeof valor !== 'string') return null
  if ((TIPOS_PIEZA as readonly string[]).includes(valor)) return valor as TipoPieza
  return ALIAS_TIPO_PIEZA[valor] ?? null
}

function fallo(error: string): Resultado<never> {
  return { ok: false, error }
}
