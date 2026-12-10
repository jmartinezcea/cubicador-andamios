<script setup lang="ts">
import type { Cubicacion, SolicitudCubicacion } from '#shared/types/cubicacion'

const { entradas, activa, listo, cargar, seleccionar, anteponer, actualizar } = useHistorialCubicacion()
const errorCalculo = ref('')
const enviando = ref(false)

onMounted(() => {
  cargar()
})

async function alEnviar(solicitud: SolicitudCubicacion) {
  errorCalculo.value = ''
  enviando.value = true
  try {
    anteponer(await $fetch<Cubicacion>('/api/cubicar', { method: 'POST', body: solicitud }))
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

function alActualizar(cubicacion: Cubicacion) {
  actualizar(cubicacion)
}
</script>

<template>
  <div class="min-h-screen bg-slate-100 text-slate-900">
    <NuxtRouteAnnouncer />
    <header class="border-b border-slate-200 bg-white print:hidden">
      <div class="mx-auto max-w-7xl px-4 py-4">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Inspección en terreno · estándar Chile
        </p>
        <h1 class="text-xl font-semibold text-slate-900">
          Cubicador de andamios
        </h1>
      </div>
    </header>
    <main class="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-2">
      <section
        aria-label="Formulario de solicitud"
        class="no-imprimir rounded-lg border border-slate-200 bg-white p-5 shadow-sm print:hidden"
      >
        <h2 class="mb-4 text-lg font-semibold">
          Foto de terreno
        </h2>
        <CubicarForm @enviar="alEnviar" />
        <p v-if="enviando" class="mt-3 text-sm text-slate-600">
          Calculando…
        </p>
      </section>
      <section aria-label="Resultado de cubicación" class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 class="mb-4 text-lg font-semibold print:hidden">
          Resultado
        </h2>
        <p v-if="errorCalculo" role="alert" class="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 print:hidden">
          {{ errorCalculo }}
        </p>
        <ResultadoCubicacion v-if="activa" :cubicacion="activa" @actualizar="alActualizar" />
        <p v-else-if="listo" class="text-sm text-slate-600">
          Selecciona un caso del historial.
        </p>
        <aside aria-label="Historial" class="historial mt-6 border-t border-slate-200 pt-4 print:hidden">
          <h2 class="text-sm font-semibold">
            Historial
          </h2>
          <ul v-if="entradas.length" class="mt-2 space-y-1">
            <li v-for="entrada in entradas" :key="entrada.id">
              <button
                type="button"
                class="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-slate-100"
                :class="activa?.id === entrada.id ? 'bg-slate-100 font-medium' : ''"
                @click="seleccionar(entrada.id)"
              >
                {{ entrada.identificador }}
              </button>
            </li>
          </ul>
          <p v-else class="mt-1 text-sm text-slate-600">
            No hay casos guardados en este navegador.
          </p>
        </aside>
      </section>
    </main>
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
