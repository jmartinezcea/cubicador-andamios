<script setup lang="ts">
import { ALTO_NIVEL_M, ANCHOS_VANO_M, LONGITUDES_VANO_M, type AnchoVanoM, type ConteoVisual, type Cubicacion, type EstadoCriterio, type LineaDespiece, type LongitudVanoM, type VeredictoArmado } from '#shared/types/cubicacion'
import { evaluacionDe, etiquetaVeredicto } from '#shared/utils/evaluacionNormativa'
import { generarDespieceDeterminista, horasHombreReferenciales, volumenesFierro } from '#shared/utils/despieceDeterminista'
import { cantidadValida, costoArriendoClp, pesoLineaKg, pesoTotalKg, rangoVolumenM3 } from '#shared/utils/metricasCubicacion'
import { cubicacionConConteo } from '#shared/utils/recalcularCubicacion'
import { descargarCsv, textoCotasMedidas, textoOrigenModulacion, textoReferenciaVisual } from '../utils/exportarCsv'
import { SUPUESTO_SIN_TARIFA } from '#shared/utils/validarCubicacion'

const props = defineProps<{ cubicacion: Cubicacion, imagenHistorial?: boolean }>()
const emit = defineEmits<{
  actualizar: [cubicacion: Cubicacion]
  limpiar: []
}>()

const tono = computed(() => {
  const certeza = props.cubicacion.certezaPorcentaje
  if (certeza >= 80) return { etiqueta: 'Alta', barra: 'bg-blue-600', badge: 'border border-emerald-200 bg-emerald-50 text-emerald-700' }
  if (certeza >= 65) return { etiqueta: 'Media', barra: 'bg-blue-600', badge: 'border border-blue-200 bg-blue-50 text-blue-700' }
  return { etiqueta: 'Baja', barra: 'bg-red-500', badge: 'border border-red-200 bg-red-50 text-red-700' }
})

const rango = computed(() => rangoVolumenM3(props.cubicacion.volumenNetoM3, props.cubicacion.margenErrorPorcentaje))
const manoObra = computed(() => horasHombreReferenciales(props.cubicacion.volumenNetoM3, props.cubicacion.conteo.nivelesEstructura))
const fierro = computed(() => volumenesFierro(
  props.cubicacion.despiece,
  props.cubicacion.pesoTotalKg,
  props.cubicacion.conteo.longitudVanoM,
  props.cubicacion.conteo.anchoVanoM,
))

const sinAndamio = computed(() => props.cubicacion.esAndamio === false || props.cubicacion.despiece.length === 0)
const evaluacion = computed(() => evaluacionDe(props.cubicacion))
const notaEncuadre = computed(() => (props.cubicacion.notaEncuadre || 'El andamio continúa fuera del encuadre de las fotos').replace(/\.+$/, ''))
const largoMedido = computed(() => props.cubicacion.largoMedidoM ?? null)
const altoMedido = computed(() => props.cubicacion.altoMedidoM ?? null)
const hayCotaMedida = computed(() => largoMedido.value != null || altoMedido.value != null)
const divergeLargo = computed(() => diverge(largoMedido.value, props.cubicacion.conteo.vanosLargo * props.cubicacion.conteo.longitudVanoM))
const divergeAlto = computed(() => diverge(altoMedido.value, props.cubicacion.conteo.nivelesEstructura * ALTO_NIVEL_M))
const cotaDiverge = computed(() => divergeLargo.value || divergeAlto.value)
const notaEjeFijo = computed(() => {
  const largo = largoMedido.value != null
  const alto = altoMedido.value != null
  const eje = largo && alto ? 'Largo y alto medidos fijos' : largo ? 'Largo medido fijo' : 'Alto medido fijo'
  return `${eje}. Los vanos de ancho siempre actualizan el volumen y el despiece.`
})
const referenciaDesvio = computed(() => {
  if (divergeLargo.value && divergeAlto.value) return 'vanos × módulo y de niveles × 2 m'
  if (divergeAlto.value) return 'niveles × 2 m'
  return 'vanos × módulo'
})
const avisoRecalculo = ref(false)

watch(() => props.cubicacion.id, () => {
  avisoRecalculo.value = false
})
const origenModulacion = computed(() => textoOrigenModulacion(props.cubicacion))
const referenciaVisualTexto = computed(() => textoReferenciaVisual(props.cubicacion))
const cotasMedidasTexto = computed(() => textoCotasMedidas(props.cubicacion))

function diverge(medido: number | null | undefined, nominal: number) {
  if (medido == null || nominal <= 0) return false
  return Math.abs(medido - nominal) / nominal > 0.15
}

const valorizacionClp = computed(() => costoArriendoClp({
  modoTarifa: props.cubicacion.modoTarifa,
  volumenNetoM3: props.cubicacion.volumenNetoM3,
  dias: props.cubicacion.diasArriendo,
  tarifaClp: props.cubicacion.tarifaClp,
}))
const detalleValorizacion = computed(() => {
  if (props.cubicacion.tarifaClp == null) return ''
  const dias = props.cubicacion.diasArriendo ?? 1
  const diasTexto = `${formato(dias)} ${dias === 1 ? 'día' : 'días'}`
  const tarifa = formatoClp(props.cubicacion.tarifaClp)
  if (props.cubicacion.modoTarifa === 'por m³/día') {
    return `${formato(props.cubicacion.volumenNetoM3)} m³ × ${tarifa} × ${diasTexto}`
  }
  return `${tarifa} × ${diasTexto}`
})
const supuestosVisibles = computed(() => {
  const cotizacionIncompleta = props.cubicacion.tarifaClp == null && props.cubicacion.diasArriendo != null
  return props.cubicacion.supuestos.filter(texto => texto !== SUPUESTO_SIN_TARIFA || cotizacionIncompleta)
})

const fecha = computed(() => {
  const valor = new Date(props.cubicacion.creadoEn)
  if (Number.isNaN(valor.getTime())) return ''
  return new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' }).format(valor)
})

const indicadores = computed(() => [
  { etiqueta: 'Volumen (m³)', valor: formato(props.cubicacion.volumenNetoM3), acento: 'bg-blue-600', icono: 'caja' },
  { etiqueta: 'Superficie (m²)', valor: formato(props.cubicacion.superficiePlataformasM2), acento: 'bg-blue-600', icono: 'plano' },
  {
    etiqueta: 'Niveles / Alto',
    valor: `${props.cubicacion.dimensionesEstimadas.niveles} / ${formato(props.cubicacion.dimensionesEstimadas.altoM)} m`,
    acento: 'bg-blue-600',
    icono: 'niveles',
  },
  { etiqueta: 'Peso Total (kg)', valor: formato(props.cubicacion.pesoTotalKg), acento: 'bg-blue-600', icono: 'peso' },
])

function tonoVeredicto(veredicto: VeredictoArmado) {
  if (veredicto === 'CUMPLE') return 'border border-emerald-200 bg-emerald-50 text-emerald-700'
  if (veredicto === 'NO_CUMPLE') return 'border border-red-200 bg-red-50 text-red-700'
  return 'border border-amber-200 bg-amber-50 text-amber-800'
}

function tonoCriterio(estado: EstadoCriterio) {
  if (estado === 'OK') return 'border border-emerald-200 bg-emerald-50 text-emerald-700'
  if (estado === 'ALERTA') return 'border border-amber-200 bg-amber-50 text-amber-800'
  return 'border border-slate-200 bg-slate-50 text-slate-600'
}

function etiquetaEstado(estado: EstadoCriterio) {
  return estado === 'NO_VISIBLE' ? 'NO VISIBLE' : estado
}

function formato(valor: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }).format(valor)
}

function formato2(valor: number) {
  return new Intl.NumberFormat('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valor)
}

function formatoHh(valor: number) {
  return new Intl.NumberFormat('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(valor)
}

function formatoClp(valor: number) {
  const monto = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(Math.round(valor))
  return `$ ${monto}`
}

function imprimir() {
  window.print()
}

function aplicarCantidad(linea: LineaDespiece, cantidad: number) {
  if (!cantidadValida(cantidad)) return
  avisoRecalculo.value = false
  const despiece = props.cubicacion.despiece.map(item => item.id === linea.id
    ? { ...item, cantidad, pesoTotalKg: pesoLineaKg(cantidad, item.pesoUnitarioKg) }
    : item)
  emit('actualizar', {
    ...props.cubicacion,
    despiece,
    pesoTotalKg: pesoTotalKg(despiece),
  })
}

const MAX_VANOS_LARGO = 12
const MAX_VANOS_ANCHO = 8
const MAX_NIVELES = 8

const conteoCampos = computed(() => [
  { clave: 'vanosLargo' as const, etiqueta: 'Vanos de largo', minimo: 1, maximo: MAX_VANOS_LARGO },
  { clave: 'vanosAncho' as const, etiqueta: 'Vanos de ancho', minimo: 1, maximo: MAX_VANOS_ANCHO },
  { clave: 'nivelesEstructura' as const, etiqueta: 'Niveles de estructura', minimo: 1, maximo: MAX_NIVELES },
  { clave: 'nivelesTrabajo' as const, etiqueta: 'Niveles con bandeja', minimo: 0, maximo: Math.max(0, props.cubicacion.conteo.nivelesEstructura - 1) },
])

function fijarModulo(parcial: Partial<Pick<ConteoVisual, 'anchoVanoM' | 'longitudVanoM'>>) {
  const siguiente = cubicacionConConteo(props.cubicacion, { ...props.cubicacion.conteo, ...parcial })
  emit('actualizar', { ...siguiente, modulacionFijada: true })
}

function alCambiarAncho(evento: Event) {
  const valor = Number((evento.target as HTMLSelectElement).value)
  const ancho = ANCHOS_VANO_M.find(item => Math.abs(item - valor) < 0.001)
  if (ancho != null) fijarModulo({ anchoVanoM: ancho as AnchoVanoM })
}

function alCambiarLargo(evento: Event) {
  const valor = Number((evento.target as HTMLSelectElement).value)
  const largo = LONGITUDES_VANO_M.find(item => Math.abs(item - valor) < 0.001)
  if (largo != null) fijarModulo({ longitudVanoM: largo as LongitudVanoM })
}

function despieceAlterado() {
  const esperado = generarDespieceDeterminista(props.cubicacion.conteo)
  const actual = props.cubicacion.despiece
  if (actual.length !== esperado.length) return true
  return actual.some((linea) => {
    const base = esperado.find(item => item.id === linea.id)
    return !base || base.cantidad !== linea.cantidad
  })
}

function ajustarConteo(clave: 'vanosLargo' | 'vanosAncho' | 'nivelesEstructura' | 'nivelesTrabajo', delta: number) {
  const editado = despieceAlterado()
  const conteo: ConteoVisual = { ...props.cubicacion.conteo }
  if (clave === 'vanosLargo') conteo.vanosLargo = acotar(conteo.vanosLargo + delta, 1, MAX_VANOS_LARGO)
  if (clave === 'vanosAncho') conteo.vanosAncho = acotar(conteo.vanosAncho + delta, 1, MAX_VANOS_ANCHO)
  if (clave === 'nivelesEstructura') {
    conteo.nivelesEstructura = acotar(conteo.nivelesEstructura + delta, 1, MAX_NIVELES)
    if (conteo.nivelesTrabajo > conteo.nivelesEstructura - 1) conteo.nivelesTrabajo = Math.max(0, conteo.nivelesEstructura - 1)
  }
  if (clave === 'nivelesTrabajo') {
    conteo.nivelesTrabajo = acotar(conteo.nivelesTrabajo + delta, 0, Math.max(0, conteo.nivelesEstructura - 1))
  }
  emit('actualizar', cubicacionConConteo(props.cubicacion, conteo))
  if (editado) avisoRecalculo.value = true
}

function acotar(valor: number, minimo: number, maximo: number) {
  return Math.min(maximo, Math.max(minimo, valor))
}

function cambiarCantidad(linea: LineaDespiece, entrada: HTMLInputElement) {
  const texto = entrada.value.trim()
  const cantidad = Number(texto)
  if (texto === '' || !cantidadValida(cantidad)) {
    entrada.value = String(linea.cantidad)
    return
  }
  aplicarCantidad(linea, cantidad)
}
</script>

<template>
  <article class="space-y-5">
    <header class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Ficha de inspección
          </p>
          <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            {{ cubicacion.identificador }}
          </h2>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <span class="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {{ cubicacion.sistema }}
            </span>
            <time v-if="fecha" class="text-xs text-slate-500" :datetime="cubicacion.creadoEn">
              {{ fecha }}
            </time>
          </div>
          <dl class="mt-3 grid gap-2 sm:grid-cols-3">
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Área / Sector</dt>
              <dd class="text-sm font-semibold text-slate-900">{{ cubicacion.areaSector || 'No informado' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">TAG o N° Tarjeta</dt>
              <dd class="text-sm font-semibold text-slate-900">{{ cubicacion.tarjetaAndamio || 'No informado' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Empresa / Contratista</dt>
              <dd class="text-sm font-semibold text-slate-900">{{ cubicacion.contratista || 'No informado' }}</dd>
            </div>
          </dl>
          <p class="mt-3 text-xs leading-5 text-slate-600">
            Origen de modulación: <span class="font-semibold text-slate-900">{{ origenModulacion }}</span>
            · Referencia visual: <span class="font-semibold text-slate-900">{{ referenciaVisualTexto }}</span>
            <template v-if="cotasMedidasTexto">
              · Cotas medidas: <span class="font-semibold text-slate-900">{{ cotasMedidasTexto }}</span>
            </template>
          </p>
        </div>
      </div>
      <div class="acciones mt-4 flex flex-wrap gap-2 print:hidden">
        <button type="button" class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700" @click="emit('limpiar')">
          Nueva inspección
        </button>
        <button v-if="!sinAndamio" type="button" class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" @click="descargarCsv(cubicacion)">
          CSV
        </button>
        <button type="button" class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" @click="imprimir">
          PDF con foto
        </button>
      </div>
    </header>

    <p v-if="!sinAndamio && cubicacion.encuadreCortado" class="break-inside-avoid rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
      <span class="font-semibold">Foto con encuadre parcial:</span>
      {{ notaEncuadre }}. Ajusta los vanos manualmente si falta contabilizar tramos fuera de cuadro.
    </p>

    <p v-if="sinAndamio" class="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-slate-700">
      No se detectó un andamio en la imagen. Se muestra únicamente el análisis visual descriptivo.
    </p>

    <section v-if="!sinAndamio" class="rounded-2xl border border-slate-200 bg-white p-4" aria-label="Precisión de la cubicación">
      <div class="flex items-end justify-between gap-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Certeza
          </p>
          <p class="text-4xl font-extrabold tabular-nums leading-none text-slate-900">
            {{ cubicacion.certezaPorcentaje }}%
          </p>
        </div>
        <span :class="['rounded-full px-2.5 py-1 text-xs font-bold', tono.badge]">
          {{ tono.etiqueta }} · ±{{ cubicacion.margenErrorPorcentaje }}%
        </span>
      </div>
      <div class="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
        <div :class="['h-full rounded-full', tono.barra]" :style="{ width: `${Math.max(0, Math.min(100, cubicacion.certezaPorcentaje))}%` }" />
      </div>
      <p class="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Rango de volumen
      </p>
      <p class="text-2xl font-extrabold tabular-nums text-slate-900">
        {{ formato(rango.minimo) }}–{{ formato(rango.maximo) }} m³
      </p>
      <p class="mt-2 text-sm leading-6 text-slate-600">
        {{ cubicacion.motivoCerteza }}
      </p>
    </section>

    <div v-if="!sinAndamio" class="grid grid-cols-2 gap-3">
      <section
        v-for="indicador in indicadores"
        :key="indicador.etiqueta"
        class="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5"
      >
        <span :class="['absolute inset-x-0 top-0 h-1', indicador.acento]" aria-hidden="true" />
        <div class="flex items-center gap-1.5 text-slate-500">
          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path v-if="indicador.icono === 'caja'" stroke-linecap="round" stroke-linejoin="round" d="M4 8l8-4 8 4-8 4-8-4zm0 4l8 4 8-4M4 16l8 4 8-4" />
            <path v-else-if="indicador.icono === 'plano'" stroke-linecap="round" d="M4 6h16M4 12h10M4 18h16" />
            <path v-else-if="indicador.icono === 'niveles'" stroke-linecap="round" d="M6 20V5M12 20V9M18 20V13" />
            <path v-else stroke-linecap="round" stroke-linejoin="round" d="M12 3v18M8 7h5a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6" />
          </svg>
          <h3 class="text-xs font-semibold uppercase tracking-wide">
            {{ indicador.etiqueta }}
          </h3>
        </div>
        <p class="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
          {{ indicador.valor }}
        </p>
      </section>
    </div>

    <div v-if="!sinAndamio && hayCotaMedida" class="space-y-2">
      <p class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
        {{ notaEjeFijo }}
      </p>
      <p v-if="cotaDiverge" class="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-slate-700">
        La cota medida difiere más de un 15 % de {{ referenciaDesvio }}. Revisa si falta ajustar el conteo de vanos o niveles para que el despiece coincida con la medida real.
      </p>
    </div>

    <section v-if="!sinAndamio" class="rounded-2xl border border-slate-200 bg-white px-4 py-3" aria-label="Volumen de fierro">
      <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Volumen de fierro (carga / bodega)
      </h3>
      <p class="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
        {{ formato2(fierro.estibadoM3) }} m³ estibados
      </p>
      <p class="mt-1 text-xs leading-5 text-slate-500">
        Acero macizo: {{ formato2(fierro.aceroM3) }} m³ · Peso: {{ formato(cubicacion.pesoTotalKg) }} kg
      </p>
    </section>

    <p v-if="!sinAndamio" class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
      <span class="font-semibold text-slate-900">Mano de obra referencial:</span>
      {{ formatoHh(manoObra.armado) }} HH armado · {{ formatoHh(manoObra.desarme) }} HH desarme
      <span class="mt-1 block text-xs leading-5 text-slate-500">Rendimiento referencial para planificar la cuadrilla.</span>
    </p>

    <details v-if="!sinAndamio" class="rounded-2xl border border-slate-200 print:hidden">
      <summary class="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-800">
        Corregir vanos o niveles detectados
      </summary>
      <div class="px-4 pb-4">
        <p class="text-sm leading-5 text-slate-500">
          Ajusta vanos, niveles o modulación. El volumen armado, el volumen de fierro, el despiece y el esquema se recalculan al instante.
        </p>
        <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="block text-sm font-semibold text-slate-800" for="correccion-ancho">
            Ancho de cuerpo
            <select id="correccion-ancho" class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-base font-medium text-slate-900" :value="cubicacion.conteo.anchoVanoM" @change="alCambiarAncho">
              <option :value="0.73">Pasillo / Fachada (0,73 m)</option>
              <option :value="1.09">Estándar (1,09 m)</option>
              <option :value="1.4">Ancho doble (1,40 m)</option>
            </select>
          </label>
          <label class="block text-sm font-semibold text-slate-800" for="correccion-largo">
            Largo de vano
            <select id="correccion-largo" class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-base font-medium text-slate-900" :value="cubicacion.conteo.longitudVanoM" @change="alCambiarLargo">
              <option :value="2.07">2,07 m</option>
              <option :value="2.57">2,57 m</option>
              <option :value="3.07">3,07 m</option>
            </select>
          </label>
        </div>
        <ul class="mt-3 space-y-2">
          <li v-for="campo in conteoCampos" :key="campo.clave" class="flex items-center justify-between gap-3">
            <span class="text-sm font-semibold text-slate-800">{{ campo.etiqueta }}</span>
            <span class="flex items-center gap-1">
              <button
                type="button"
                class="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800 disabled:opacity-40"
                :aria-label="`Quitar un ${campo.etiqueta}`"
                :disabled="cubicacion.conteo[campo.clave] <= campo.minimo"
                @click="ajustarConteo(campo.clave, -1)"
              >
                −
              </button>
              <span class="w-8 text-center text-base font-bold tabular-nums text-slate-900">{{ cubicacion.conteo[campo.clave] }}</span>
              <button
                type="button"
                class="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800 disabled:opacity-40"
                :aria-label="`Agregar un ${campo.etiqueta}`"
                :disabled="cubicacion.conteo[campo.clave] >= campo.maximo"
                @click="ajustarConteo(campo.clave, 1)"
              >
                +
              </button>
            </span>
          </li>
        </ul>
        <p v-if="avisoRecalculo" class="mt-3 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-sm leading-5 text-slate-700">
          El despiece se recalculó según la nueva modulación.
        </p>
      </div>
    </details>

    <div class="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
      <figure v-if="cubicacion.imagenPrincipal" class="foto-informe overflow-hidden rounded-2xl border border-slate-200 bg-slate-50" :class="sinAndamio ? 'md:col-span-2' : ''">
        <img :src="cubicacion.imagenPrincipal" alt="Foto principal de la inspección" class="mx-auto max-h-[210px] w-full object-contain print:max-h-64">
        <figcaption class="px-3 py-2 text-xs font-medium text-slate-500">
          <p>Foto principal de terreno</p>
          <p v-if="imagenHistorial" class="mt-0.5 font-normal text-slate-500">
            Imagen de referencia (historial)
          </p>
        </figcaption>
      </figure>
      <EsquemaAndamioSvg
        v-if="!sinAndamio"
        :class="cubicacion.imagenPrincipal ? '' : 'md:col-span-2'"
        :vanos-largo="cubicacion.conteo.vanosLargo"
        :longitud-vano-m="cubicacion.conteo.longitudVanoM"
        :niveles-estructura="cubicacion.conteo.nivelesEstructura"
        :niveles-trabajo="cubicacion.conteo.nivelesTrabajo"
        :vanos-ancho="cubicacion.conteo.vanosAncho"
        :ancho-vano-m="cubicacion.conteo.anchoVanoM"
        :largo-total-m="cubicacion.dimensionesEstimadas.largoM"
        :alto-total-m="cubicacion.dimensionesEstimadas.altoM"
      />
    </div>

    <section v-if="!sinAndamio && valorizacionClp != null" class="break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
      <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Valorización referencial en CLP
      </h3>
      <p class="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
        {{ formatoClp(valorizacionClp) }}
      </p>
      <p class="mt-1 text-xs leading-5 text-slate-500">
        {{ detalleValorizacion }}
      </p>
    </section>

    <section class="rounded-2xl border border-slate-200 p-4">
      <div class="flex items-center gap-2">
        <span class="grid h-8 w-8 place-items-center rounded-xl bg-blue-600 text-white" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 21V4M10 21V4M15 21V4M4 8h12M4 13h12M4 18h12" />
          </svg>
        </span>
        <h3 class="text-base font-bold text-slate-900">
          ¿Qué es y cómo funciona?
        </h3>
      </div>
      <p class="mt-3 whitespace-pre-line text-sm leading-6 text-slate-800">
        {{ cubicacion.resumenEstructura }}
      </p>
      <ul v-if="cubicacion.comoFunciona.length" class="mt-3 space-y-2 text-sm leading-6 text-slate-800">
        <li v-for="punto in cubicacion.comoFunciona" :key="punto" class="flex gap-2">
          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
          <span>{{ punto }}</span>
        </li>
      </ul>
    </section>

    <section class="rounded-2xl border border-slate-200 p-4">
      <div class="flex items-center gap-2">
        <span class="grid h-8 w-8 place-items-center rounded-xl bg-blue-600 text-white" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z" />
            <circle cx="12" cy="10" r="2" />
          </svg>
        </span>
        <h3 class="text-base font-bold text-slate-900">
          Observaciones de terreno
        </h3>
      </div>
      <p v-if="cubicacion.observacionesTerreno.length === 0" class="mt-3 text-sm leading-6 text-slate-600">
        {{ sinAndamio ? 'Sin notas visuales adicionales.' : 'Sin observaciones de apoyo o interferencias.' }}
      </p>
      <ul v-else class="mt-3 space-y-2 text-sm leading-6 text-slate-800">
        <li v-for="observacion in cubicacion.observacionesTerreno" :key="observacion" class="flex gap-2">
          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
          <span>{{ observacion }}</span>
        </li>
      </ul>
    </section>

    <section v-if="!sinAndamio" class="break-inside-avoid rounded-2xl border border-slate-200 bg-white p-4" aria-label="Pre-certificación visual">
      <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Pre-certificación visual
      </h3>
      <div class="mt-2 flex items-center justify-between gap-3">
        <span :class="['inline-flex rounded-full px-2.5 py-1 text-xs font-bold', tonoVeredicto(evaluacion.veredicto)]" style="print-color-adjust: exact; -webkit-print-color-adjust: exact">
          {{ etiquetaVeredicto(evaluacion.veredicto) }}
        </span>
        <p class="text-sm font-bold tabular-nums text-slate-900">
          {{ evaluacion.puntajeConstructivo }}/100
        </p>
      </div>
      <p class="mt-2 text-sm leading-6 text-slate-800">
        {{ evaluacion.resumenVeredicto }}
      </p>
      <div v-if="evaluacion.piezasFaltantesDetectadas.length" class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
        <p class="text-sm font-semibold text-slate-900">
          Piezas faltantes respecto al estándar
        </p>
        <p class="mt-1 text-xs leading-5 text-slate-600">
          El despiece de abajo muestra las piezas completas que exige el estándar. Esta alerta indica lo que falta en terreno.
        </p>
        <ul class="mt-2 space-y-1 text-sm leading-6 text-slate-800">
          <li v-for="pieza in evaluacion.piezasFaltantesDetectadas" :key="pieza">
            {{ pieza }}
          </li>
        </ul>
      </div>
      <ul class="mt-3 space-y-2">
        <li v-for="criterio in evaluacion.criterios" :key="criterio.id" class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-900">
              {{ criterio.titulo }}
            </p>
            <p class="text-xs leading-5 text-slate-600">
              {{ criterio.detalle }}
            </p>
          </div>
          <span :class="['shrink-0 rounded-full px-2 py-1 text-[11px] font-bold', tonoCriterio(criterio.estado)]" style="print-color-adjust: exact; -webkit-print-color-adjust: exact">
            {{ etiquetaEstado(criterio.estado) }}
          </span>
        </li>
      </ul>
      <p class="mt-3 text-xs leading-5 text-slate-500">
        Referencia visual NCh 2501 / NCh 998. No reemplaza una inspección certificada.
      </p>
    </section>

    <section v-if="!sinAndamio">
      <div class="flex items-end justify-between gap-3">
        <div class="min-w-0">
          <h3 class="text-base font-bold text-slate-900">
            Despiece de materiales
          </h3>
          <p class="mt-1 text-sm leading-5 text-slate-500">
            Estimación de piezas para pedido a bodega o transporte (puedes ajustar cantidades con + y -)
          </p>
        </div>
        <p class="shrink-0 text-sm font-bold tabular-nums text-slate-900">
          {{ formato(cubicacion.pesoTotalKg) }} kg
        </p>
      </div>
      <ul class="mt-3 space-y-2">
        <li
          v-for="linea in cubicacion.despiece"
          :key="linea.id"
          class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3"
        >
          <div class="min-w-0 w-full sm:w-auto sm:flex-1">
            <p class="font-semibold text-slate-900">
              {{ linea.tipo }}
            </p>
            <p class="text-xs leading-5 text-slate-500">
              {{ linea.descripcion }} · {{ formato(linea.pesoUnitarioKg) }} kg c/u
            </p>
          </div>
          <p class="hidden text-sm font-bold tabular-nums text-slate-900 print:block">
            {{ linea.cantidad }}
          </p>
          <div class="no-imprimir flex items-center gap-1 print:hidden">
            <button
              type="button"
              class="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800"
              :aria-label="`Quitar un ${linea.tipo}`"
              @click="aplicarCantidad(linea, linea.cantidad - 1)"
            >
              −
            </button>
            <input
              :aria-label="`Cantidad de ${linea.tipo}`"
              class="w-14 rounded-xl border border-slate-200 bg-slate-50/80 px-1 py-2 text-center text-base font-bold tabular-nums text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              :value="linea.cantidad"
              @change="cambiarCantidad(linea, $event.target as HTMLInputElement)"
            >
            <button
              type="button"
              class="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800"
              :aria-label="`Agregar un ${linea.tipo}`"
              @click="aplicarCantidad(linea, linea.cantidad + 1)"
            >
              +
            </button>
          </div>
          <p class="w-16 shrink-0 text-right text-sm font-bold tabular-nums text-slate-900">
            {{ formato(linea.pesoTotalKg) }} kg
          </p>
        </li>
      </ul>
    </section>

    <details v-if="!sinAndamio" class="rounded-2xl border border-slate-200">
      <summary class="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-800">
        Supuestos técnicos
      </summary>
      <ul class="space-y-2 px-4 pb-2 text-sm leading-6 text-slate-700">
        <li v-for="supuesto in supuestosVisibles" :key="supuesto">
          {{ supuesto }}
        </li>
      </ul>
      <p v-if="!sinAndamio" class="px-4 pb-2 text-sm leading-6 text-slate-700">
        Las horas-hombre de armado y desarme son un rendimiento referencial para planificar la cuadrilla, no un valor certificado.
      </p>
      <p class="px-4 pb-4 text-xs leading-5 text-slate-500">
        Estimación no certificada. Los pesos unitarios son una referencia.
      </p>
    </details>
  </article>
</template>
