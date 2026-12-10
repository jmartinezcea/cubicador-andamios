<script setup lang="ts">
import type { Cubicacion, LineaDespiece } from '#shared/types/cubicacion'
import { cantidadValida, pesoLineaKg, pesoTotalKg, rangoVolumenM3 } from '#shared/utils/metricasCubicacion'
import { descargarCsv } from '../utils/exportarCsv'

const props = defineProps<{ cubicacion: Cubicacion }>()
const emit = defineEmits<{
  actualizar: [cubicacion: Cubicacion]
  limpiar: []
}>()

const tono = computed(() => {
  const certeza = props.cubicacion.certezaPorcentaje
  if (certeza >= 80) {
    return { etiqueta: 'Alta', trazo: 'stroke-emerald-500', barra: 'bg-emerald-500', badge: 'bg-emerald-600 text-white' }
  }
  if (certeza >= 65) {
    return { etiqueta: 'Media', trazo: 'stroke-amber-500', barra: 'bg-amber-500', badge: 'bg-amber-500 text-slate-950' }
  }
  return { etiqueta: 'Baja', trazo: 'stroke-red-500', barra: 'bg-red-500', badge: 'bg-red-600 text-white' }
})

const arco = computed(() => {
  const certeza = Math.max(0, Math.min(100, props.cubicacion.certezaPorcentaje))
  return `${certeza} ${100 - certeza}`
})

const rango = computed(() => rangoVolumenM3(props.cubicacion.volumenNetoM3, props.cubicacion.margenErrorPorcentaje))

const indicadores = computed(() => [
  { etiqueta: 'Volumen', valor: `${formato(props.cubicacion.volumenNetoM3)} m³` },
  { etiqueta: 'Superficie', valor: `${formato(props.cubicacion.superficiePlataformasM2)} m²` },
  {
    etiqueta: 'Niveles / alto',
    valor: `${props.cubicacion.dimensionesEstimadas.niveles} / ${formato(props.cubicacion.dimensionesEstimadas.altoM)} m`,
  },
  { etiqueta: 'Peso', valor: `${formato(props.cubicacion.pesoTotalKg)} kg` },
])

function formato(valor: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }).format(valor)
}

function formatoClp(valor: number) {
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(valor)
}

function imprimir() {
  window.print()
}

function cambiarCantidad(linea: LineaDespiece, entrada: HTMLInputElement) {
  const texto = entrada.value.trim()
  const cantidad = Number(texto)
  if (texto === '' || !cantidadValida(cantidad)) {
    entrada.value = String(linea.cantidad)
    return
  }
  const despiece = props.cubicacion.despiece.map(item => item.id === linea.id
    ? { ...item, cantidad, pesoTotalKg: pesoLineaKg(cantidad, item.pesoUnitarioKg) }
    : item)
  emit('actualizar', {
    ...props.cubicacion,
    despiece,
    pesoTotalKg: pesoTotalKg(despiece),
  })
}
</script>

<template>
  <article class="space-y-5">
    <header class="border-b border-slate-200 pb-4">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Ficha de inspección
        </p>
        <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
          {{ cubicacion.identificador }}
        </h2>
        <span class="mt-2 inline-flex rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
          {{ cubicacion.sistema }}
        </span>
      </div>
      <div class="acciones mt-4 flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white"
          @click="emit('limpiar')"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" d="M3 12a9 9 0 1 0 3-6.7" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 4v5h5" />
          </svg>
          Nueva inspección
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
          @click="descargarCsv(cubicacion)"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v10m0 0l-3.5-3.5M12 14l3.5-3.5M5 19h14" />
          </svg>
          Exportar CSV
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
          @click="imprimir"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M7 14h10v6H7z" />
          </svg>
          Imprimir / PDF
        </button>
      </div>
    </header>

    <section class="rounded-2xl border border-slate-200 bg-white p-4" aria-label="Precisión de la cubicación">
      <div class="flex items-center gap-4">
        <div class="relative h-20 w-20 shrink-0" aria-hidden="true">
          <svg viewBox="0 0 36 36" class="h-20 w-20 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" class="stroke-slate-200" stroke-width="3" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke-width="3"
              stroke-linecap="round"
              pathLength="100"
              :class="tono.trazo"
              :stroke-dasharray="arco"
            />
          </svg>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Certeza
          </p>
          <p class="text-4xl font-extrabold tabular-nums leading-none text-slate-900">
            {{ cubicacion.certezaPorcentaje }}%
          </p>
          <span :class="['mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold', tono.badge]">
            {{ tono.etiqueta }} · ±{{ cubicacion.margenErrorPorcentaje }}%
          </span>
        </div>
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

    <div class="grid grid-cols-2 gap-3">
      <section
        v-for="indicador in indicadores"
        :key="indicador.etiqueta"
        class="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5"
      >
        <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {{ indicador.etiqueta }}
        </h3>
        <p class="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
          {{ indicador.valor }}
        </p>
      </section>
    </div>

    <section v-if="cubicacion.costoClp != null" class="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
      <h3 class="text-xs font-semibold uppercase tracking-wide text-amber-800">
        Costo estimado
      </h3>
      <p class="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
        {{ formatoClp(cubicacion.costoClp) }}
      </p>
    </section>

    <section class="rounded-2xl border border-slate-200 p-4">
      <div class="flex items-center gap-2">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-white" aria-hidden="true">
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
      <ul class="mt-3 space-y-2 text-sm leading-6 text-slate-800">
        <li v-for="punto in cubicacion.comoFunciona" :key="punto" class="flex gap-2">
          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
          <span>{{ punto }}</span>
        </li>
      </ul>
    </section>

    <section class="rounded-2xl border border-slate-200 p-4">
      <div class="flex items-center gap-2">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-white" aria-hidden="true">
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
        Sin observaciones de apoyo o interferencias.
      </p>
      <ul v-else class="mt-3 space-y-2 text-sm leading-6 text-slate-800">
        <li v-for="observacion in cubicacion.observacionesTerreno" :key="observacion" class="flex gap-2">
          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
          <span>{{ observacion }}</span>
        </li>
      </ul>
    </section>

    <section>
      <div class="flex items-end justify-between gap-3">
        <h3 class="text-base font-bold text-slate-900">
          Despiece de materiales
        </h3>
        <p class="text-sm font-bold tabular-nums text-slate-900">
          {{ formato(cubicacion.pesoTotalKg) }} kg
        </p>
      </div>
      <ul class="mt-3 space-y-2">
        <li
          v-for="linea in cubicacion.despiece"
          :key="linea.id"
          class="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3"
        >
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-slate-900">
              {{ linea.tipo }}
            </p>
            <p class="text-xs leading-5 text-slate-500">
              {{ linea.descripcion }} · {{ formato(linea.pesoUnitarioKg) }} kg c/u
            </p>
          </div>
          <input
            :aria-label="`Cantidad de ${linea.tipo}`"
            class="w-16 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-center text-base font-bold tabular-nums text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            :value="linea.cantidad"
            @change="cambiarCantidad(linea, $event.target as HTMLInputElement)"
          >
          <p class="w-16 shrink-0 text-right text-sm font-bold tabular-nums text-slate-900">
            {{ formato(linea.pesoTotalKg) }} kg
          </p>
        </li>
      </ul>
    </section>

    <details class="rounded-2xl border border-slate-200">
      <summary class="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-800">
        Supuestos técnicos
      </summary>
      <ul class="space-y-2 px-4 pb-2 text-sm leading-6 text-slate-700">
        <li v-for="supuesto in cubicacion.supuestos" :key="supuesto">
          {{ supuesto }}
        </li>
      </ul>
      <p class="px-4 pb-4 text-xs leading-5 text-slate-500">
        Estimación no certificada. Los pesos unitarios son una referencia.
      </p>
    </details>
  </article>
</template>
