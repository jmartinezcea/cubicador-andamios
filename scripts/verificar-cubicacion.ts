import { certezaDeterminista, costoArriendoClp, margenDesdeCerteza, metricasDesdeConteo, pesoLineaKg, pesoTotalKg, rangoVolumenM3 } from '../shared/utils/metricasCubicacion.ts'

const fallos: string[] = []

function igual(nombre: string, obtenido: unknown, esperado: unknown) {
  if (obtenido !== esperado) {
    fallos.push(`${nombre}: se obtuvo ${JSON.stringify(obtenido)} y se esperaba ${JSON.stringify(esperado)}`)
  }
}

function lanza(nombre: string, fn: () => void) {
  try {
    fn()
    fallos.push(`${nombre}: no lanzó error`)
  }
  catch {
    // esperado
  }
}

igual('costo por m³/día', costoArriendoClp({
  modoTarifa: 'por m³/día',
  volumenNetoM3: 12.5,
  dias: 10,
  tarifaClp: 800,
}), 100000)

igual('costo por día', costoArriendoClp({
  modoTarifa: 'por día',
  volumenNetoM3: 12.5,
  dias: 15,
  tarifaClp: 45000,
}), 675000)

igual('costo sin tarifa', costoArriendoClp({
  modoTarifa: 'por m³/día',
  volumenNetoM3: 12.5,
  dias: 10,
  tarifaClp: null,
}), null)

igual('costo sin días usa 1 día', costoArriendoClp({
  modoTarifa: 'por día',
  volumenNetoM3: 12.5,
  dias: null,
  tarifaClp: 45000,
}), 45000)
igual('costo por m³ sin días usa 1 día', costoArriendoClp({
  modoTarifa: 'por m³/día',
  volumenNetoM3: 12.5,
  dias: null,
  tarifaClp: 800,
}), 10000)

igual('peso de línea 12 × 4,5', pesoLineaKg(12, 4.5), 54)
igual('peso total', pesoTotalKg([
  { cantidad: 10, pesoUnitarioKg: 4.5 },
  { cantidad: 2, pesoUnitarioKg: 4.5 },
]), 54)

lanza('cantidad negativa', () => pesoLineaKg(-1, 4.5))
lanza('cantidad no entera', () => pesoLineaKg(1.5, 4.5))

const { normalizarRespuestaModelo, validarSolicitud } = await import('../shared/utils/validarCubicacion.ts')
const { TIPOS_PIEZA } = await import('../shared/types/cubicacion.ts')

function falla(nombre: string, resultado: { ok: boolean, error?: string }) {
  if (resultado.ok) fallos.push(`${nombre}: debía rechazarse`)
}

const imagen = { mimeType: 'image/jpeg' as const, dataUrl: 'data:image/jpeg;base64,aaaa' }

function solicitudBase(parcial: Record<string, unknown> = {}) {
  return {
    identificador: 'Sector norte',
    sistema: 'Multidireccional (Layher/Peri)',
    largoM: null,
    anchoM: null,
    altoM: null,
    niveles: null,
    diasArriendo: 10,
    tarifaClp: 800,
    modoTarifa: 'por m³/día',
    notas: '',
    modelo: 'deepseek/deepseek-v4.1-flash',
    imagenes: [imagen],
    ...parcial,
  }
}

const sinTag = validarSolicitud(solicitudBase({ identificador: '   ' }))
if (!sinTag.ok) fallos.push(`identificador vacío: ${sinTag.error}`)
else igual('identificador vacío', sinTag.valor.identificador, 'Inspección de terreno')
falla('quinta imagen', validarSolicitud(solicitudBase({
  imagenes: [imagen, imagen, imagen, imagen, imagen],
})))
falla('modelo fuera de lista', validarSolicitud(solicitudBase({ modelo: 'gpt-4o' })))
falla('medida no positiva', validarSolicitud(solicitudBase({ largoM: 0 })))
falla('cota bajo el rango de faena', validarSolicitud(solicitudBase({ largoM: 0.2 })))
falla('cota sobre el rango de faena', validarSolicitud(solicitudBase({ altoM: 250 })))
falla('notas largas', validarSolicitud(solicitudBase({ notas: 'a'.repeat(2001) })))

const solicitudOk = validarSolicitud(solicitudBase())
if (!solicitudOk.ok) fallos.push(`solicitud válida: ${solicitudOk.error}`)

const despieceModelo = TIPOS_PIEZA.map(tipo => ({
  tipo,
  descripcion: `Pieza ${tipo}`,
  cantidad: tipo === 'Bandejas metálicas' ? 10 : 2,
  pesoUnitarioKg: tipo === 'Bandejas metálicas' ? 4.5 : 1,
  pesoTotalKg: 999,
}))

const conteoBase = {
  vanosLargo: 2,
  longitudVanoM: 3.07,
  vanosAncho: 1,
  anchoVanoM: 1.09,
  nivelesEstructura: 2,
  nivelesTrabajo: 2,
  baseObstruida: false,
}

function respuestaBase(parcial: Record<string, unknown> = {}) {
  return {
    ...conteoBase,
    resumenEstructura: 'Andamio multidireccional de dos vanos.\nVanos de 3,07 m y dos niveles de 2,00 m.',
    comoFunciona: [
      'Husillos con placa base descargan al piso.',
      'Diagonales arriostran cada vano.',
      'Bandejas y escalerilla arman el acceso.',
    ],
    observacionesTerreno: ['Cañería de vapor en el vano de acceso.'],
    despiece: despieceModelo,
    supuestos: ['Alto estimado desde la foto.'],
    pesoTotalKg: 1,
    volumenNetoM3: 1,
    certezaPorcentaje: 40,
    ...parcial,
  }
}

if (solicitudOk.ok) {
  falla('vano fuera de estándar', normalizarRespuestaModelo(respuestaBase({ longitudVanoM: 1.5 }), solicitudOk.valor))
  falla('tipo fuera de catálogo', normalizarRespuestaModelo(respuestaBase({
    despiece: [{ tipo: 'Tornillos', descripcion: 'x', cantidad: 1, pesoUnitarioKg: 1 }],
  }), solicitudOk.valor))
  falla('funcionamiento incompleto', normalizarRespuestaModelo(respuestaBase({ comoFunciona: ['solo la base'] }), solicitudOk.valor))

  const normalizada = normalizarRespuestaModelo(respuestaBase(), solicitudOk.valor)
  if (!normalizada.ok) {
    fallos.push(`respuesta válida: ${normalizada.error}`)
  }
  else {
    const bandejas = normalizada.valor.despiece.find(linea => linea.tipo === 'Bandejas metálicas')
    igual('peso reescrito de bandejas', bandejas?.pesoTotalKg, 45)
    igual('peso total reescrito', normalizada.valor.pesoTotalKg, 45 + 2 * (TIPOS_PIEZA.length - 1))
    const metricas = metricasDesdeConteo(conteoBase)
    igual('largo calculado', normalizada.valor.dimensionesEstimadas.largoM, metricas.largoM)
    igual('alto calculado', normalizada.valor.dimensionesEstimadas.altoM, 4)
    igual('volumen calculado', normalizada.valor.volumenNetoM3, 26.8)
    igual('superficie calculada', normalizada.valor.superficiePlataformasM2, 13.4)
    igual('costo reescrito', normalizada.valor.costoClp, Math.round(26.8 * 10 * 800))
    igual('es andamio', normalizada.valor.esAndamio, true)
    igual('encuadre completo por defecto', normalizada.valor.encuadreCortado, false)
    igual('veredicto por defecto', normalizada.valor.evaluacionNormativa.veredicto, 'CON_OBSERVACIONES')
    igual('cinco criterios por defecto', normalizada.valor.evaluacionNormativa.criterios.length, 5)
    igual('certeza de foto', normalizada.valor.certezaPorcentaje, 75)
    igual('margen de foto', normalizada.valor.margenErrorPorcentaje, 15)
    if (!normalizada.valor.supuestos.some(texto => texto.includes('2,57'))) {
      fallos.push('faltó el supuesto de modulación multidireccional')
    }
  }

  const alias = normalizarRespuestaModelo(respuestaBase({
    despiece: [{ tipo: 'Verticales', descripcion: 'Pie derecho', cantidad: 4, pesoUnitarioKg: 7.4, pesoTotalKg: 1 }],
  }), solicitudOk.valor)
  if (!alias.ok) fallos.push(`alias de pieza: ${alias.error}`)
  else igual('alias pies derechos', alias.valor.despiece[0]?.tipo, 'Pies derechos')

  const conRosetas = normalizarRespuestaModelo(respuestaBase({
    despiece: [
      ...despieceModelo,
      { tipo: 'Rosetas', descripcion: 'Roseta soldada al pie derecho', cantidad: 40, pesoUnitarioKg: 0.6, pesoTotalKg: 1 },
    ],
  }), solicitudOk.valor)
  if (!conRosetas.ok) fallos.push(`rosetas omitidas: ${conRosetas.error}`)
  else {
    igual('sin línea de rosetas', conRosetas.valor.despiece.some(linea => linea.tipo === 'Rosetas' as never), false)
    const husillos = conRosetas.valor.despiece.find(linea => linea.tipo === 'Husillos con placa base')
    const collarines = conRosetas.valor.despiece.find(linea => linea.tipo === 'Collarines de arranque')
    igual('collarín por husillo', collarines?.cantidad, husillos?.cantidad)
  }

  const conEvaluacion = normalizarRespuestaModelo(respuestaBase({
    encuadreCortado: true,
    notaEncuadre: 'El extremo derecho del andamio queda fuera de cuadro',
    evaluacionNormativa: {
      veredicto: 'NO_CUMPLE',
      puntajeConstructivo: 40,
      resumenVeredicto: 'Falta arriostramiento en el segundo nivel.',
      piezasFaltantesDetectadas: ['Falta diagonal de arriostramiento en nivel 2'],
      criterios: [
        { id: 'base', estado: 'OK', detalle: 'Husillos visibles.' },
        { id: 'arriostramiento', estado: 'ALERTA', detalle: 'Falta una diagonal.' },
        { id: 'plataformas', estado: 'OK', detalle: 'Bandejas completas.' },
        { id: 'proteccion', estado: 'ALERTA', detalle: 'Sin rodapié en un tramo.' },
        { id: 'acceso', estado: 'NO_VISIBLE', detalle: 'No se distingue la tarjeta.' },
      ],
    },
  }), solicitudOk.valor)
  if (!conEvaluacion.ok) fallos.push(`evaluación normativa: ${conEvaluacion.error}`)
  else {
    igual('encuadre cortado', conEvaluacion.valor.encuadreCortado, true)
    igual('nota de encuadre', conEvaluacion.valor.notaEncuadre, 'El extremo derecho del andamio queda fuera de cuadro')
    igual('veredicto no cumple', conEvaluacion.valor.evaluacionNormativa.veredicto, 'NO_CUMPLE')
    igual('puntaje constructivo', conEvaluacion.valor.evaluacionNormativa.puntajeConstructivo, 40)
    igual('pieza faltante', conEvaluacion.valor.evaluacionNormativa.piezasFaltantesDetectadas[0], 'Falta diagonal de arriostramiento en nivel 2')
    igual('criterio de arriostramiento', conEvaluacion.valor.evaluacionNormativa.criterios[1]?.estado, 'ALERTA')
  }

  const obstruida = normalizarRespuestaModelo(respuestaBase({ baseObstruida: true }), solicitudOk.valor)
  if (!obstruida.ok) fallos.push(`base obstruida: ${obstruida.error}`)
  else {
    igual('certeza con base obstruida', obstruida.valor.certezaPorcentaje, 70)
    igual('margen con base obstruida', obstruida.valor.margenErrorPorcentaje, 15)
  }

  const sinAndamio = normalizarRespuestaModelo({
    esAndamio: false,
    vanosLargo: 0,
    nivelesEstructura: 0,
    resumenEstructura: 'Se observa un escritorio con monitores y computadores; no se identifica una estructura de andamio para cubicar.',
    comoFunciona: ['Dos monitores sobre el escritorio.'],
    observacionesTerreno: ['Cables sueltos al costado del escritorio.'],
    despiece: [],
  }, solicitudOk.valor)
  if (!sinAndamio.ok) fallos.push(`foto sin andamio: ${sinAndamio.error}`)
  else {
    igual('marca sin andamio', sinAndamio.valor.esAndamio, false)
    igual('volumen en cero', sinAndamio.valor.volumenNetoM3, 0)
    igual('superficie en cero', sinAndamio.valor.superficiePlataformasM2, 0)
    igual('peso en cero', sinAndamio.valor.pesoTotalKg, 0)
    igual('despiece vacío', sinAndamio.valor.despiece.length, 0)
    igual('observa la escena', sinAndamio.valor.observacionesTerreno[0], 'Cables sueltos al costado del escritorio.')
  }

  const vanosEnCero = normalizarRespuestaModelo({
    vanosLargo: 0,
    nivelesEstructura: 2,
    resumenEstructura: 'Fachada vacía, sin estructura de andamio.',
  }, solicitudOk.valor)
  if (!vanosEnCero.ok) fallos.push(`vanos en cero: ${vanosEnCero.error}`)
  else igual('vanos en cero no es andamio', vanosEnCero.valor.esAndamio, false)

  const conCota = validarSolicitud(solicitudBase({ largoM: 6 }))
  if (!conCota.ok) fallos.push(`cota manual: ${conCota.error}`)
  else {
    const manual = normalizarRespuestaModelo(respuestaBase({ baseObstruida: true }), conCota.valor)
    if (!manual.ok) fallos.push(`cota manual: ${manual.error}`)
    else {
      igual('certeza con cota medida', manual.valor.certezaPorcentaje, 92)
      igual('margen con cota medida', manual.valor.margenErrorPorcentaje, 8)
      igual('volumen usa el largo medido', manual.valor.volumenNetoM3, 26.2)
      igual('largo medido guardado', manual.valor.largoMedidoM, 6)
    }
  }

  const calibrada = validarSolicitud(solicitudBase({ anchoCuerpoM: 0.73, longitudVanoM: 2.57, largoM: 8, altoM: 6 }))
  if (!calibrada.ok) fallos.push(`calibración: ${calibrada.error}`)
  else {
    const aplicada = normalizarRespuestaModelo(respuestaBase(), calibrada.valor)
    if (!aplicada.ok) fallos.push(`calibración: ${aplicada.error}`)
    else {
      igual('ancho fijado', aplicada.valor.conteo.anchoVanoM, 0.73)
      igual('vano fijado', aplicada.valor.conteo.longitudVanoM, 2.57)
      igual('certeza con dos cotas', aplicada.valor.certezaPorcentaje, 94)
      igual('volumen calibrado', aplicada.valor.volumenNetoM3, 35)
      igual('alto medido', aplicada.valor.dimensionesEstimadas.altoM, 6)
      igual('modulacion fijada', aplicada.valor.modulacionFijada, true)
      igual('sin referencia visual', aplicada.valor.referenciaVisual, false)
    }
  }
}

igual('certeza base foto', certezaDeterminista(false, false), 75)
igual('certeza base cota', certezaDeterminista(true, false), 88)
igual('margen alto', margenDesdeCerteza(88), 8)
igual('margen medio', margenDesdeCerteza(75), 15)
igual('margen bajo', margenDesdeCerteza(60), 25)

igual('rango mínimo', rangoVolumenM3(12.5, 15).minimo, 10.625)
igual('rango máximo', rangoVolumenM3(12.5, 15).maximo, 14.375)

const { motivoRechazoArchivo } = await import('../shared/utils/archivosCubicacion.ts')
igual('jpeg admitido', motivoRechazoArchivo({ type: 'image/jpeg', size: 1000 }, 0), null)
igual('archivo no imagen', motivoRechazoArchivo({ type: 'text/plain', size: 100 }, 0), 'Formato no permitido. Sube solo imágenes JPG, PNG o WebP de hasta 15 MB.')
igual('heic admitido', motivoRechazoArchivo({ type: 'image/heic', size: 1000 }, 0), null)
igual('imagen de más de 15 MB', motivoRechazoArchivo({ type: 'image/png', size: 15 * 1024 * 1024 + 1 }, 1), 'Formato no permitido. Sube solo imágenes JPG, PNG o WebP de hasta 15 MB.')
igual('quinta imagen', motivoRechazoArchivo({ type: 'image/webp', size: 100 }, 4), 'Solo se admiten 4 imágenes.')

const { ejemplosCubicacion } = await import('../app/data/ejemplosCubicacion.ts')
const { TIPOS_PIEZA: tipos } = await import('../shared/types/cubicacion.ts')
const ejemplos = ejemplosCubicacion()
igual('dos ejemplos', ejemplos.length, 2)
for (const ejemplo of ejemplos) {
  const tiposEjemplo = new Set(ejemplo.despiece.map(linea => linea.tipo))
  if (tiposEjemplo.size !== tipos.length) fallos.push(`${ejemplo.identificador}: no trae todos los tipos`)
  const solicitudEjemplo = validarSolicitud(solicitudBase({
    identificador: ejemplo.identificador,
    sistema: ejemplo.sistema,
    diasArriendo: ejemplo.diasArriendo,
    tarifaClp: ejemplo.tarifaClp,
    modoTarifa: ejemplo.modoTarifa,
  }))
  if (!solicitudEjemplo.ok) {
    fallos.push(`${ejemplo.identificador}: ${solicitudEjemplo.error}`)
    continue
  }
  const normalizado = normalizarRespuestaModelo({
    ...ejemplo,
    pesoTotalKg: 1,
    despiece: ejemplo.despiece.map(linea => ({ ...linea, pesoTotalKg: 1 })),
  }, solicitudEjemplo.valor)
  if (!normalizado.ok) fallos.push(`${ejemplo.identificador}: ${normalizado.error}`)
  else igual(`costo ${ejemplo.identificador}`, normalizado.valor.costoClp, ejemplo.costoClp)
}

const { generarDespieceDeterminista } = await import('../shared/utils/despieceDeterminista.ts')
const catalogo = generarDespieceDeterminista({
  vanosLargo: 2,
  vanosAncho: 1,
  longitudVanoM: 3.07,
  anchoVanoM: 1.09,
  nivelesEstructura: 2,
  nivelesTrabajo: 2,
})
const cantidadCatalogo = (tipo: string) => catalogo.find(linea => linea.tipo === tipo)?.cantidad
igual('pies derechos de catálogo', cantidadCatalogo('Pies derechos'), 12)
igual('husillos de catálogo', cantidadCatalogo('Husillos con placa base'), 6)
igual('collarines de catálogo', cantidadCatalogo('Collarines de arranque'), 6)
igual('largueros de catálogo', cantidadCatalogo('Largueros'), 12)
igual('travesaños de catálogo', cantidadCatalogo('Travesaños'), 9)
igual('diagonales de catálogo', cantidadCatalogo('Diagonales'), 4)
igual('bandejas anchas de catálogo', cantidadCatalogo('Bandejas metálicas'), 12)
igual('rodapiés de catálogo', cantidadCatalogo('Rodapiés'), 12)
igual('escalerillas de catálogo', cantidadCatalogo('Escalerillas de acceso'), 2)
igual('peso de catálogo', pesoTotalKg(catalogo), 546.1)
const angostas = generarDespieceDeterminista({
  vanosLargo: 3,
  vanosAncho: 1,
  longitudVanoM: 2.57,
  anchoVanoM: 0.73,
  nivelesEstructura: 3,
  nivelesTrabajo: 2,
})
igual('bandejas angostas de catálogo', angostas.find(linea => linea.tipo === 'Bandejas metálicas')?.cantidad, 12)
const anchasDoble = generarDespieceDeterminista({
  vanosLargo: 2,
  vanosAncho: 1,
  longitudVanoM: 2.57,
  anchoVanoM: 1.4,
  nivelesEstructura: 2,
  nivelesTrabajo: 2,
})
igual('bandejas de ancho doble', anchasDoble.find(linea => linea.tipo === 'Bandejas metálicas')?.cantidad, 16)

const { volumenesFierro, DENSIDAD_ACERO_KG_M3 } = await import('../shared/utils/despieceDeterminista.ts')
const fierro = volumenesFierro(catalogo, 546.1, 3.07, 1.09)
igual('fierro estibado de catálogo', fierro.estibadoM3, 1.09)
igual('acero macizo de catálogo', fierro.aceroM3, Math.round((546.1 / DENSIDAD_ACERO_KG_M3) * 100) / 100)

const { horasHombreReferenciales } = await import('../shared/utils/despieceDeterminista.ts')
const horasBajas = horasHombreReferenciales(10, 3)
igual('hh armado bajo', horasBajas.armado, 5.5)
igual('hh desarme bajo', horasBajas.desarme, 3.3)
const horasAltas = horasHombreReferenciales(10, 4)
igual('hh armado en altura', horasAltas.armado, 6.3)
igual('hh desarme en altura', horasAltas.desarme, 3.8)
if (solicitudOk.ok) {
  const conHoras = normalizarRespuestaModelo(respuestaBase(), solicitudOk.valor)
  if (!conHoras.ok) fallos.push(`horas en ficha: ${conHoras.error}`)
  else igual('hh de la ficha', conHoras.valor.hhArmado, horasHombreReferenciales(26.8, 2).armado)
}

if (fallos.length > 0) {
  console.error(fallos.join('\n'))
  process.exit(1)
}

console.log('verificación de métricas, guardas, archivos y ejemplos ok')
