<script setup lang="ts">
import type { Cubicacion, SolicitudCubicacion } from '#shared/types/cubicacion'
import { ejemplosCubicacion } from '../data/ejemplosCubicacion'

useHead({ title: 'Cubicador Pro' })

const { entradas, activa, listo, cargar, seleccionar, anteponer, actualizar, cerrar } = useHistorialCubicacion()
const errorCalculo = ref('')
const enviando = ref(false)
const historialAbierto = ref(false)
const formulario = ref<{ reiniciar: () => void } | null>(null)

const ejemplos = ejemplosCubicacion()
const idsEjemplo = new Set(ejemplos.map(ejemplo => ejemplo.id))
const guardados = computed(() => entradas.value.filter(entrada => !idsEjemplo.has(entrada.id)))

watch(historialAbierto, (abierto) => {
  if (!import.meta.client) return
  document.body.style.overflow = abierto ? 'hidden' : ''
})

function onEscape(evento: KeyboardEvent) {
  if (evento.key === 'Escape') historialAbierto.value = false
}

onMounted(() => {
  cargar()
  window.addEventListener('keydown', onEscape)
})

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onEscape)
})

function casoEjemplo(ejemplo: Cubicacion) {
  return entradas.value.find(entrada => entrada.id === ejemplo.id) ?? ejemplo
}

function desplazar(destino: 'resultado' | 'inicio') {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  if (destino === 'inicio') {
    window.scrollTo({ top: 0, behavior })
    return
  }
  document.getElementById('resultado')?.scrollIntoView({ behavior, block: 'start' })
}

async function alEnviar(solicitud: SolicitudCubicacion) {
  errorCalculo.value = ''
  enviando.value = true
  try {
    anteponer(await $fetch<Cubicacion>('/api/cubicar', { method: 'POST', body: solicitud }))
    await nextTick()
    desplazar('resultado')
  }
  catch (error) {
    errorCalculo.value = mensajeError(error)
  }
  finally {
    enviando.value = false
  }
}

function mensajeError(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { error?: string } }).data
    if (typeof data?.error === 'string' && data.error.trim()) return data.error
  }
  return 'No se pudo completar el cálculo.'
}

async function abrirCaso(cubicacion: Cubicacion) {
  if (entradas.value.some(entrada => entrada.id === cubicacion.id)) seleccionar(cubicacion.id)
  else anteponer(cubicacion)
  historialAbierto.value = false
  errorCalculo.value = ''
  await nextTick()
  desplazar('resultado')
}

async function limpiarInspeccion() {
  formulario.value?.reiniciar()
  cerrar()
  errorCalculo.value = ''
  historialAbierto.value = false
  await nextTick()
  desplazar('inicio')
}

function alActualizar(cubicacion: Cubicacion) {
  actualizar(cubicacion)
}

function formato(valor: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }).format(valor)
}
</script>

<template>
  <div class="min-h-screen bg-slate-100 text-slate-900 antialiased">
    <header class="no-imprimir sticky top-0 z-30 bg-slate-900 text-white print:hidden">
      <div class="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-500 text-slate-950" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" d="M5 21V4M10 21V4M15 21V4M19 21V4M5 8h14M5 13h14M5 18h14" />
          </svg>
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="text-lg font-bold leading-tight tracking-tight">
            Cubicador Pro
          </h1>
          <p class="text-xs leading-4 text-slate-300">
            <span class="sm:hidden">
              <span class="block">Inspección Estructural</span>
              <span class="block">Estándar Chile</span>
            </span>
            <span class="hidden sm:inline">Inspección Estructural · Estándar Chile</span>
          </p>
        </div>
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
          aria-haspopup="dialog"
          :aria-expanded="historialAbierto"
          @click="historialAbierto = true"
        >
          Historial
          <span v-if="listo && guardados.length" class="rounded-full bg-white/15 px-1.5 text-xs tabular-nums">
            {{ guardados.length }}
          </span>
        </button>
      </div>
      <div class="h-1 bg-amber-500" />
    </header>

    <main class="mx-auto max-w-3xl px-4 py-5">
      <section aria-label="Captura de inspección" class="no-imprimir rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 print:hidden">
        <CubicarForm
          ref="formulario"
          :enviando="enviando"
          :hay-inspeccion="Boolean(activa)"
          @enviar="alEnviar"
          @limpiar="limpiarInspeccion"
        />
        <p v-if="errorCalculo" role="alert" class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {{ errorCalculo }}
        </p>
      </section>

      <section
        v-if="activa"
        id="resultado"
        aria-label="Resultado de cubicación"
        class="mt-5 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <ResultadoCubicacion :cubicacion="activa" @actualizar="alActualizar" @limpiar="limpiarInspeccion" />
      </section>
    </main>

    <Teleport to="body">
      <div v-if="historialAbierto" class="historial fixed inset-0 z-50 print:hidden">
        <button type="button" class="absolute inset-0 bg-slate-950/60" aria-label="Cerrar historial" @click="historialAbierto = false" />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Historial"
          class="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-4 py-4">
            <div>
              <h2 class="text-lg font-bold text-slate-900">
                Historial
              </h2>
              <p class="text-xs text-slate-500">
                Casos de ejemplo y inspecciones de este dispositivo
              </p>
            </div>
            <button
              type="button"
              class="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-lg text-slate-700 hover:bg-slate-50"
              aria-label="Cerrar"
              @click="historialAbierto = false"
            >
              ×
            </button>
          </div>
          <div class="flex-1 space-y-6 overflow-y-auto px-4 py-4">
            <section aria-label="Casos de ejemplo">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Casos de ejemplo
              </h3>
              <ul class="mt-2 space-y-2">
                <li v-for="ejemplo in ejemplos" :key="ejemplo.id">
                  <button
                    type="button"
                    class="w-full rounded-2xl border px-3 py-3 text-left"
                    :class="activa?.id === ejemplo.id ? 'border-amber-400 bg-amber-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'"
                    @click="abrirCaso(casoEjemplo(ejemplo))"
                  >
                    <span class="block font-semibold text-slate-900">{{ casoEjemplo(ejemplo).identificador }}</span>
                    <span class="mt-0.5 block text-xs text-slate-500">
                      {{ casoEjemplo(ejemplo).sistema }} · {{ casoEjemplo(ejemplo).certezaPorcentaje }}% · {{ formato(casoEjemplo(ejemplo).volumenNetoM3) }} m³
                    </span>
                  </button>
                </li>
              </ul>
            </section>
            <section aria-label="Inspecciones guardadas">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                En este dispositivo
              </h3>
              <ul v-if="guardados.length" class="mt-2 space-y-2">
                <li v-for="entrada in guardados" :key="entrada.id">
                  <button
                    type="button"
                    class="w-full rounded-2xl border px-3 py-3 text-left"
                    :class="activa?.id === entrada.id ? 'border-amber-400 bg-amber-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'"
                    @click="abrirCaso(entrada)"
                  >
                    <span class="block font-semibold text-slate-900">{{ entrada.identificador }}</span>
                    <span class="mt-0.5 block text-xs text-slate-500">
                      {{ entrada.sistema }} · {{ entrada.certezaPorcentaje }}% · {{ formato(entrada.volumenNetoM3) }} m³
                    </span>
                  </button>
                </li>
              </ul>
              <p v-else class="mt-2 rounded-2xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                Todavía no hay inspecciones guardadas en este navegador.
              </p>
            </section>
          </div>
        </aside>
      </div>
    </Teleport>
  </div>
</template>

<style>
@media print {
  .no-imprimir,
  .historial,
  .acciones {
    display: none !important;
  }
}
</style>
