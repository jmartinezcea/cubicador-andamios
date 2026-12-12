import type { Cubicacion } from '#shared/types/cubicacion'
import { horasHombreReferenciales, volumenesFierro } from '#shared/utils/despieceDeterminista'
import { evaluacionDe, textoPiezasFaltantes, textoPreCertificacion } from '#shared/utils/evaluacionNormativa'
import { costoArriendoClp, rangoVolumenM3 } from '#shared/utils/metricasCubicacion'

export function textoOrigenModulacion(cubicacion: Pick<Cubicacion, 'modulacionFijada'>): string {
  return cubicacion.modulacionFijada ? 'Fijada en calibración' : 'Detectada por IA'
}

export function textoReferenciaVisual(cubicacion: Pick<Cubicacion, 'referenciaVisual'>): string {
  return cubicacion.referenciaVisual ? 'Con referencia de escala en foto' : 'Sin referencia'
}

export function textoCotasMedidas(cubicacion: Pick<Cubicacion, 'largoMedidoM' | 'altoMedidoM'>): string {
  const partes: string[] = []
  if (cubicacion.largoMedidoM != null) partes.push(`Largo ${numero(cubicacion.largoMedidoM)} m`)
  if (cubicacion.altoMedidoM != null) partes.push(`Alto ${numero(cubicacion.altoMedidoM)} m`)
  return partes.join(' · ')
}

export function armarCsv(cubicacion: Cubicacion): string {
  const rango = rangoVolumenM3(cubicacion.volumenNetoM3, cubicacion.margenErrorPorcentaje)
  const fierro = volumenesFierro(
    cubicacion.despiece,
    cubicacion.pesoTotalKg,
    cubicacion.conteo?.longitudVanoM ?? 0,
    cubicacion.conteo?.anchoVanoM ?? 0,
  )
  const filas: string[][] = [
    ['Campo', 'Valor'],
    ['Identificador', cubicacion.identificador],
    ['Area / Sector', cubicacion.areaSector ?? ''],
    ['TAG o N° Tarjeta Andamio', cubicacion.tarjetaAndamio ?? ''],
    ['Empresa / Contratista', cubicacion.contratista ?? ''],
    ['Sistema', cubicacion.sistema],
    ['Origen de modulacion', textoOrigenModulacion(cubicacion)],
    ['Referencia visual', textoReferenciaVisual(cubicacion)],
    ['Cotas medidas', textoCotasMedidas(cubicacion)],
    ['Pre-certificación visual', textoPreCertificacion(evaluacionDe(cubicacion))],
    ['Piezas faltantes detectadas', textoPiezasFaltantes(evaluacionDe(cubicacion))],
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
    ['Volumen fierro estibado m3', numero(fierro.estibadoM3)],
    ['Volumen acero m3', numero(fierro.aceroM3)],
    ['HH armado', numero(horasHombreReferenciales(cubicacion.volumenNetoM3, cubicacion.conteo.nivelesEstructura).armado)],
    ['HH desarme', numero(horasHombreReferenciales(cubicacion.volumenNetoM3, cubicacion.conteo.nivelesEstructura).desarme)],
    ['Valorización referencial CLP', textoClp(valorizacionDe(cubicacion))],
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
  return serializar(filas)
}

export function descargarCsv(cubicacion: Cubicacion) {
  const nombre = `cubicacion-${nombreSeguro(cubicacion.identificador)}.csv`
  void entregarCsv(nombre, armarCsv(cubicacion))
}

export function descargarCsvConsolidado(inspecciones: Cubicacion[]) {
  const nombre = `consolidado-${inspecciones.length}-inspecciones.csv`
  void entregarCsv(nombre, armarCsvConsolidado(inspecciones))
}

export function armarCsvConsolidado(inspecciones: Cubicacion[]): string {
  const filas: string[][] = [
    ['Inspeccion', 'Area / Sector', 'TAG o N° Tarjeta Andamio', 'Empresa / Contratista', 'Sistema', 'Origen de modulacion', 'Referencia visual', 'Cotas medidas', 'Pre-certificación visual', 'Piezas faltantes detectadas', 'Volumen m3', 'Superficie m2', 'Peso kg', 'Volumen fierro estibado m3', 'Volumen acero m3', 'HH armado', 'HH desarme', 'Valorización referencial CLP'],
  ]
  let volumen = 0
  let superficie = 0
  let peso = 0
  let estibado = 0
  let acero = 0
  let armado = 0
  let desarme = 0
  let valorizacion = 0
  let hayValorizacion = false
  const piezas = new Map<string, { cantidad: number, peso: number }>()
  for (const item of inspecciones) {
    const horas = horasHombreReferenciales(item.volumenNetoM3, item.conteo.nivelesEstructura)
    const fierro = volumenesFierro(item.despiece, item.pesoTotalKg, item.conteo.longitudVanoM, item.conteo.anchoVanoM)
    volumen += item.volumenNetoM3
    superficie += item.superficiePlataformasM2
    peso += item.pesoTotalKg
    estibado += fierro.estibadoM3
    acero += fierro.aceroM3
    armado += horas.armado
    desarme += horas.desarme
    const monto = valorizacionDe(item)
    if (monto != null) {
      hayValorizacion = true
      valorizacion += monto
    }
    filas.push([
      item.identificador,
      item.areaSector ?? '',
      item.tarjetaAndamio ?? '',
      item.contratista ?? '',
      item.sistema,
      textoOrigenModulacion(item),
      textoReferenciaVisual(item),
      textoCotasMedidas(item),
      textoPreCertificacion(evaluacionDe(item)),
      textoPiezasFaltantes(evaluacionDe(item)),
      numero(item.volumenNetoM3),
      numero(item.superficiePlataformasM2),
      numero(item.pesoTotalKg),
      numero(fierro.estibadoM3),
      numero(fierro.aceroM3),
      numero(horas.armado),
      numero(horas.desarme),
      textoClp(monto),
    ])
    for (const linea of item.despiece) {
      const previa = piezas.get(linea.tipo) ?? { cantidad: 0, peso: 0 }
      piezas.set(linea.tipo, {
        cantidad: previa.cantidad + linea.cantidad,
        peso: previa.peso + linea.pesoTotalKg,
      })
    }
  }
  filas.push(['Total', '', '', '', '', '', '', '', '', '', numero(redondear(volumen)), numero(redondear(superficie)), numero(redondear(peso)), numero(redondear(estibado)), numero(redondear(acero)), numero(redondear(armado)), numero(redondear(desarme)), textoClp(hayValorizacion ? valorizacion : null)])
  filas.push([])
  filas.push(['Pieza', 'Cantidad', 'Peso total kg'])
  for (const [tipo, linea] of piezas) {
    filas.push([tipo, numero(linea.cantidad), numero(redondear(linea.peso))])
  }
  return serializar(filas)
}

async function entregarCsv(nombre: string, contenido: string) {
  const archivo = new File([contenido], nombre, { type: 'text/csv' })
  if (puedeCompartir(archivo)) {
    try {
      await navigator.share({ files: [archivo], title: nombre })
      return
    }
    catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}

function puedeCompartir(archivo: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false
  try {
    return navigator.canShare({ files: [archivo] })
  }
  catch {
    return false
  }
}

function serializar(filas: string[][]): string {
  return `\uFEFF${filas.map(fila => fila.map(celda).join(';')).join('\r\n')}`
}

function nombreSeguro(valor: string): string {
  return valor.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'inspeccion'
}

function redondear(valor: number): number {
  return Math.round(valor * 10) / 10
}

function valorizacionDe(cubicacion: Cubicacion): number | null {
  return costoArriendoClp({
    modoTarifa: cubicacion.modoTarifa,
    volumenNetoM3: cubicacion.volumenNetoM3,
    dias: cubicacion.diasArriendo,
    tarifaClp: cubicacion.tarifaClp,
  })
}

function textoClp(valor: number | null): string {
  if (valor == null) return ''
  const monto = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(Math.round(valor))
  return `$ ${monto}`
}

function numero(valor: number): string {
  return String(valor).replace('.', ',')
}

function celda(valor: string): string {
  if (/[;"\r\n]/.test(valor)) return `"${valor.replaceAll('"', '""')}"`
  return valor
}
