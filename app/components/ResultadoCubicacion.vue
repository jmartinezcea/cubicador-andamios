<script setup lang="ts">
import type { Cubicacion, LineaDespiece } from '#shared/types/cubicacion'
import { cantidadValida, pesoLineaKg, pesoTotalKg, rangoVolumenM3 } from '#shared/utils/metricasCubicacion'
import { descargarCsv } from '../utils/exportarCsv'

const props = defineProps<{ cubicacion: Cubicacion }>()
const emit = defineEmits<{ actualizar: [cubicacion: Cubicacion] }>()

const tono = computed(() => {
  const certeza = props.cubicacion.certezaPorcentaje
  if (certeza >= 80) {
    return { etiqueta: 'Verde', badge: 'bg-emerald-600 text-white', barra: 'bg-emerald-500', marco: 'border-emerald-200 bg-emerald-50' }
  }
  if (certeza >= 65) {
    return { etiqueta: 'Ámbar', badge: 'bg-amber-500 text-slate-950', barra: 'bg-amber-400', marco: 'border-amber-200 bg-amber-50' }
  }
  return { etiqueta: 'Rojo', badge: 'bg-red-600 text-white', barra: 'bg-red-500', marco: 'border-red-200 bg-red-50' }
})

const rango = computed(() => rangoVolumenM3(props.cubicacion.volumenNetoM3, props.cubicacion.margenErrorPorcentaje))

const indicadores = computed(() => [
  { etiqueta: 'm³', valor: formato(props.cubicacion.volumenNetoM3) },
  { etiqueta: 'm²', valor: formato(props.cubicacion.superficiePlataformasM2) },
  {
    etiqueta: 'Niveles/Alto',
    valor: `${props.cubicacion.dimensionesEstimadas.niveles} / ${formato(props.cubicacion.dimensionesEstimadas.altoM)} m`,
  },
  { etiqueta: 'kg', valor: formato(props.cubicacion.pesoTotalKg) },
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
  <article class="space-y-4">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold">
          {{ cubicacion.identificador }}
        </h3>
        <p class="text-sm text-slate-600">
          {{ cubicacion.sistema }}
        </p>
      </div>
      <div class="acciones flex gap-2 print:hidden">
        <button type="button" class="rounded-md border border-slate-300 px-3 py-1.5 text-sm" @click="descargarCsv(cubicacion)">
          Exportar resumen
        </button>
        <button type="button" class="rounded-md border border-slate-300 px-3 py-1.5 text-sm" @click="imprimir">
          Estado de pago
        </button>
      </div>
    </header>

    <section :class="['rounded-xl border p-3', tono.marco]" aria-label="Precisión de la cubicación">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-semibold">
          Certeza {{ cubicacion.certezaPorcentaje }}%
        </p>
        <span :class="['rounded-full px-2.5 py-1 text-xs font-semibold', tono.badge]">
          {{ tono.etiqueta }} · ±{{ cubicacion.margenErrorPorcentaje }}%
        </span>
      </div>
      <div class="mt-2 h-2 overflow-hidden rounded-full bg-white/80">
        <div :class="['h-full rounded-full', tono.barra]" :style="{ width: `${cubicacion.certezaPorcentaje}%` }" />
      </div>
      <p class="mt-2 text-sm font-medium">
        Margen de error ±{{ cubicacion.margenErrorPorcentaje }}%
      </p>
      <p class="text-sm text-slate-800">
        Rango de volumen {{ formato(rango.minimo) }}–{{ formato(rango.maximo) }} m³
      </p>
      <p class="mt-1 text-sm leading-5 text-slate-700">
        {{ cubicacion.motivoCerteza }}
      </p>
    </section>

    <div class="grid grid-cols-2 gap-2">
      <section v-for="indicador in indicadores" :key="indicador.etiqueta" class="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
        <h4 class="text-xs font-medium uppercase tracking-wide text-slate-500">
          {{ indicador.etiqueta }}
        </h4>
        <p class="mt-0.5 text-lg font-semibold">
          {{ indicador.valor }}
        </p>
      </section>
    </div>

    <section>
      <h4 class="font-semibold">
        ¿Qué es y cómo funciona?
      </h4>
      <p class="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
        {{ cubicacion.resumenEstructura }}
      </p>
      <ul class="mt-2 list-disc pl-5 text-sm text-slate-700">
        <li v-for="punto in cubicacion.comoFunciona" :key="punto">
          {{ punto }}
        </li>
      </ul>
    </section>

    <section>
      <h4 class="font-semibold">
        Observaciones de terreno
      </h4>
      <p v-if="cubicacion.observacionesTerreno.length === 0" class="mt-2 text-sm text-slate-700">
        Sin observaciones de apoyo o interferencias.
      </p>
      <ul v-else class="mt-2 list-disc pl-5 text-sm text-slate-700">
        <li v-for="observacion in cubicacion.observacionesTerreno" :key="observacion">
          {{ observacion }}
        </li>
      </ul>
    </section>

    <section>
      <h4 class="font-semibold">
        Despiece
      </h4>
      <div class="mt-2 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="py-2 pr-2">
                Pieza
              </th>
              <th class="py-2 pr-2">
                Cantidad
              </th>
              <th class="py-2">
                Peso total
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="linea in cubicacion.despiece" :key="linea.id" class="border-b border-slate-100">
              <td class="py-2 pr-2">
                <span class="font-medium">{{ linea.tipo }}</span>
                <span class="block text-xs text-slate-500">{{ linea.descripcion }}</span>
              </td>
              <td class="py-2 pr-2">
                <input
                  :aria-label="`Cantidad de ${linea.tipo}`"
                  class="w-20 rounded border border-slate-300 px-2 py-1"
                  type="number"
                  min="0"
                  step="1"
                  :value="linea.cantidad"
                  @change="cambiarCantidad(linea, $event.target as HTMLInputElement)"
                >
              </td>
              <td class="py-2">
                {{ formato(linea.pesoTotalKg) }} kg
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="cubicacion.costoClp != null" class="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
      <h4 class="text-xs font-medium uppercase tracking-wide text-slate-500">
        Costo estimado
      </h4>
      <p class="mt-0.5 text-lg font-semibold">
        {{ formatoClp(cubicacion.costoClp) }}
      </p>
    </section>

    <details class="rounded-lg border border-slate-200">
      <summary class="cursor-pointer px-3 py-2 text-sm font-medium">
        Supuestos técnicos
      </summary>
      <ul class="list-disc px-8 pb-3 text-sm text-slate-700">
        <li v-for="supuesto in cubicacion.supuestos" :key="supuesto">
          {{ supuesto }}
        </li>
      </ul>
      <p class="px-3 pb-3 text-xs text-slate-500">
        Estimación no certificada. Los pesos unitarios son una referencia.
      </p>
    </details>
  </article>
</template>
