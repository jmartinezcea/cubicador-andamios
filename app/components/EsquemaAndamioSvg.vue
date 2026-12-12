<script setup lang="ts">
import { ALTO_NIVEL_M } from '#shared/types/cubicacion'

const props = defineProps<{
  vanosLargo: number
  longitudVanoM: number
  nivelesEstructura: number
  nivelesTrabajo: number
  vanosAncho: number
  anchoVanoM: number
  largoTotalM?: number
  altoTotalM?: number
}>()

const MAX_VANOS = 12
const MAX_NIVELES = 8
const CELDA = 28

const vanos = computed(() => Math.max(1, Math.min(MAX_VANOS, Math.floor(props.vanosLargo) || 1)))
const niveles = computed(() => Math.max(1, Math.min(MAX_NIVELES, Math.floor(props.nivelesEstructura) || 1)))
const recortado = computed(() => props.vanosLargo > MAX_VANOS || props.nivelesEstructura > MAX_NIVELES)
const largoTotal = computed(() => props.largoTotalM ?? props.vanosLargo * props.longitudVanoM)
const altoTotal = computed(() => props.altoTotalM ?? props.nivelesEstructura * ALTO_NIVEL_M)

const vanosProfundidad = computed(() => Math.max(1, Math.min(8, Math.floor(props.vanosAncho) || 1)))
const profundidadM = computed(() => vanosProfundidad.value * props.anchoVanoM)
const anchoPerfil = computed(() => Math.min(72, Math.max(18, profundidadM.value * CELDA)))
const margen = { izq: 68, sup: 8, inf: 28 }
const anchoGrilla = computed(() => vanos.value * CELDA)
const altoGrilla = computed(() => niveles.value * CELDA)
const xPerfil = computed(() => margen.izq + anchoGrilla.value + 96)
const anchoSvg = computed(() => xPerfil.value + anchoPerfil.value + 156)
const viewBox = computed(() => {
  const alto = margen.sup + altoGrilla.value + margen.inf
  return `0 0 ${anchoSvg.value} ${alto}`
})

function conBandeja(filaDesdeArriba: number) {
  const desdeAbajo = niveles.value - 1 - filaDesdeArriba
  return desdeAbajo < Math.max(0, props.nivelesTrabajo)
}

function metros(valor: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 }).format(valor)
}
</script>

<template>
  <section class="esquema-referencial h-full rounded-2xl border border-slate-200 bg-white p-3" aria-label="Esquema referencial del conteo">
    <h3 class="text-sm font-bold text-slate-900">
      Esquema referencial del conteo
    </h3>
    <p class="mt-0.5 text-xs leading-4 text-slate-500">
      Alzado frontal. Las cotas usan el conteo y, si las hay, las medidas de terreno.
    </p>
    <svg
      class="mx-auto mt-2 h-auto max-h-[210px] w-auto print:max-h-[380px]"
      :viewBox="viewBox"
      role="img"
      :aria-label="`Alzado de ${vanosLargo} vanos y ${nivelesEstructura} niveles`"
    >
      <g v-for="fila in niveles" :key="fila">
        <rect
          v-for="columna in vanos"
          :key="`${fila}-${columna}`"
          :x="margen.izq + (columna - 1) * CELDA"
          :y="margen.sup + (fila - 1) * CELDA"
          :width="CELDA"
          :height="CELDA"
          :fill="conBandeja(fila - 1) ? '#dbeafe' : '#ffffff'"
          :stroke="conBandeja(fila - 1) ? '#2563eb' : '#cbd5e1'"
          style="print-color-adjust: exact; -webkit-print-color-adjust: exact"
        />
      </g>
      <line
        :x1="margen.izq"
        :y1="margen.sup + altoGrilla + 14"
        :x2="margen.izq + anchoGrilla"
        :y2="margen.sup + altoGrilla + 14"
        stroke="#2563eb"
      />
      <line :x1="margen.izq" :y1="margen.sup + altoGrilla + 9" :x2="margen.izq" :y2="margen.sup + altoGrilla + 19" stroke="#2563eb" />
      <line
        :x1="margen.izq + anchoGrilla"
        :y1="margen.sup + altoGrilla + 9"
        :x2="margen.izq + anchoGrilla"
        :y2="margen.sup + altoGrilla + 19"
        stroke="#2563eb"
      />
      <text
        :x="margen.izq + anchoGrilla / 2"
        :y="margen.sup + altoGrilla + 26"
        text-anchor="middle"
        fill="#1e293b"
        font-size="10"
      >
        Largo total {{ metros(largoTotal) }} m
      </text>
      <line
        :x1="margen.izq + anchoGrilla + 16"
        :y1="margen.sup"
        :x2="margen.izq + anchoGrilla + 16"
        :y2="margen.sup + altoGrilla"
        stroke="#2563eb"
      />
      <line :x1="margen.izq + anchoGrilla + 11" :y1="margen.sup" :x2="margen.izq + anchoGrilla + 21" :y2="margen.sup" stroke="#2563eb" />
      <line
        :x1="margen.izq + anchoGrilla + 11"
        :y1="margen.sup + altoGrilla"
        :x2="margen.izq + anchoGrilla + 21"
        :y2="margen.sup + altoGrilla"
        stroke="#2563eb"
      />
      <text
        :x="margen.izq + anchoGrilla + 22"
        :y="margen.sup + altoGrilla / 2"
        fill="#1e293b"
        font-size="10"
      >
        Alto {{ metros(altoTotal) }} m
      </text>
      <g v-for="fila in niveles" :key="`perfil-${fila}`">
        <rect
          v-for="cuerpo in vanosProfundidad"
          :key="`perfil-${fila}-${cuerpo}`"
          :x="xPerfil + (cuerpo - 1) * (anchoPerfil / vanosProfundidad)"
          :y="margen.sup + (fila - 1) * CELDA"
          :width="anchoPerfil / vanosProfundidad"
          :height="CELDA"
          :fill="conBandeja(fila - 1) ? '#dbeafe' : '#ffffff'"
          :stroke="conBandeja(fila - 1) ? '#2563eb' : '#cbd5e1'"
          style="print-color-adjust: exact; -webkit-print-color-adjust: exact"
        />
      </g>
      <text
        :x="xPerfil + anchoPerfil + 8"
        :y="margen.sup + altoGrilla / 2 - 4"
        fill="#1e293b"
        font-size="10"
      >
        Profundidad total
      </text>
      <text
        :x="xPerfil + anchoPerfil + 8"
        :y="margen.sup + altoGrilla / 2 + 10"
        fill="#1e293b"
        font-size="10"
      >
        {{ vanosProfundidad }} × {{ metros(anchoVanoM) }} m = {{ metros(profundidadM) }} m
      </text>
    </svg>
    <p class="mt-1 text-xs text-slate-700">
      Profundidad total: {{ vanosProfundidad }} × {{ metros(anchoVanoM) }} m = {{ metros(profundidadM) }} m
    </p>
    <p v-if="recortado" class="mt-1 text-xs leading-5 text-slate-500">
      El dibujo muestra hasta 12 vanos y 8 niveles. Las cotas corresponden al conteo completo.
    </p>
  </section>
</template>

<style>
.esquema-referencial,
.esquema-referencial rect {
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

@media print {
  .esquema-referencial {
    break-inside: avoid;
  }

  .esquema-referencial svg {
    max-height: 380px;
  }
}
</style>
