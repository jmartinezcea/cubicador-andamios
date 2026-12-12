<script setup lang="ts">
import type { Cubicacion, SolicitudCubicacion } from '#shared/types/cubicacion'
import { horasHombreReferenciales, volumenesFierro } from '#shared/utils/despieceDeterminista'
import { descargarCsvConsolidado } from '../utils/exportarCsv'

useHead({ title: 'Cubicador Online' })

const { autenticado, salir } = useAcceso()
const {
  entradas,
  activa,
  listo,
  avisoCapacidad,
  fotoCompleta,
  cargar,
  seleccionar,
  anteponer,
  actualizar,
  eliminar,
  vaciarDispositivo,
  olvidarFotos,
  cerrar,
} = useHistorialCubicacion()
const MENSAJE_RED = 'La conexión tardó demasiado o se interrumpió la señal. Revisa tu red e intenta nuevamente.'

const errorCalculo = ref('')
const puedeReintentar = ref(false)
const enviando = ref(false)
const historialAbierto = ref(false)
const guiaAbierta = ref(false)
const confirmarBorrado = ref(false)
const seleccionadas = ref<string[]>([])
const formulario = ref<{ reiniciar: () => void } | null>(null)
let temporizadorBorrado = 0
let temporizadorRed = 0
let controlador: AbortController | null = null
let motivoAborto: 'usuario' | 'timeout' | null = null
let ultimaSolicitud: SolicitudCubicacion | null = null

const guardados = computed(() => entradas.value)
const visible = computed(() => {
  if (!activa.value) return null
  if (fotoCompleta.value?.id === activa.value.id) {
    return { ...activa.value, imagenPrincipal: fotoCompleta.value.dataUrl }
  }
  return activa.value
})

function cancelarConfirmacion() {
  confirmarBorrado.value = false
  if (!import.meta.client || !temporizadorBorrado) return
  window.clearTimeout(temporizadorBorrado)
  temporizadorBorrado = 0
}

watch(historialAbierto, (abierto) => {
  if (!import.meta.client) return
  document.body.style.overflow = abierto ? 'hidden' : ''
  if (!abierto) cancelarConfirmacion()
})

watch(guardados, (lista) => {
  if (!lista.length) cancelarConfirmacion()
  const ids = new Set(lista.map(item => item.id))
  seleccionadas.value = seleccionadas.value.filter(id => ids.has(id))
})

function onEscape(evento: KeyboardEvent) {
  if (evento.key !== 'Escape') return
  if (guiaAbierta.value) {
    guiaAbierta.value = false
    return
  }
  historialAbierto.value = false
}

onMounted(() => {
  cargar()
  window.addEventListener('keydown', onEscape)
})

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onEscape)
  cancelarConfirmacion()
  window.clearTimeout(temporizadorRed)
  motivoAborto = 'usuario'
  controlador?.abort()
})

function desplazar(destino: 'resultado' | 'inicio') {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  if (destino === 'inicio') {
    window.scrollTo({ top: 0, behavior })
    return
  }
  document.getElementById('resultado')?.scrollIntoView({ behavior, block: 'start' })
}

async function alEnviar(solicitud: SolicitudCubicacion) {
  if (enviando.value) return
  ultimaSolicitud = solicitud
  errorCalculo.value = ''
  puedeReintentar.value = false
  enviando.value = true
  motivoAborto = null
  const actual = new AbortController()
  controlador = actual
  window.clearTimeout(temporizadorRed)
  temporizadorRed = window.setTimeout(() => {
    if (motivoAborto) return
    motivoAborto = 'timeout'
    actual.abort()
  }, 45000)
  try {
    await anteponer(await $fetch<Cubicacion>('/api/cubicar', {
      method: 'POST',
      body: solicitud,
      signal: actual.signal,
    }))
    await nextTick()
    desplazar('resultado')
  }
  catch (error) {
    if (motivoAborto === 'usuario') {
      errorCalculo.value = ''
      puedeReintentar.value = false
    }
    else if (motivoAborto === 'timeout' || esFalloDeRed(error)) {
      errorCalculo.value = MENSAJE_RED
      puedeReintentar.value = true
    }
    else {
      errorCalculo.value = mensajeError(error)
      puedeReintentar.value = errorCalculo.value === MENSAJE_RED
    }
  }
  finally {
    window.clearTimeout(temporizadorRed)
    temporizadorRed = 0
    if (controlador === actual) controlador = null
    enviando.value = false
  }
}

function cancelarAnalisis() {
  motivoAborto = 'usuario'
  controlador?.abort()
}

function reintentarAnalisis() {
  if (ultimaSolicitud) void alEnviar(ultimaSolicitud)
}

function esFalloDeRed(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') return true
  if (!error || typeof error !== 'object') return false
  const detalle = error as { statusCode?: number, message?: string, data?: { message?: unknown } }
  if (detalle.statusCode === 504) return true
  if (detalle.data?.message === MENSAJE_RED) return true
  return !detalle.statusCode && /fetch|network|abort|timeout|failed/i.test(detalle.message || '')
}

function mensajeError(error: unknown): string {
  if (error && typeof error === 'object' && 'statusCode' in error && (error as { statusCode?: number }).statusCode === 401) {
    autenticado.value = false
    return 'La sesión expiró. Vuelve a ingresar.'
  }
  if (error && typeof error === 'object') {
    const detalle = error as { data?: { message?: unknown, error?: unknown }, statusMessage?: unknown }
    const mensaje = detalle.data?.message || detalle.statusMessage || detalle.data?.error
    if (typeof mensaje === 'string' && mensaje.trim()) return mensaje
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

async function cerrarSesion() {
  historialAbierto.value = false
  formulario.value?.reiniciar()
  olvidarFotos()
  await salir()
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

function pedirBorradoHistorial() {
  if (!guardados.value.length) return
  if (!confirmarBorrado.value) {
    confirmarBorrado.value = true
    temporizadorBorrado = window.setTimeout(() => {
      confirmarBorrado.value = false
      temporizadorBorrado = 0
    }, 4000)
    return
  }
  cancelarConfirmacion()
  vaciarDispositivo()
}

function eliminarGuardada(id: string) {
  eliminar(id)
}

function formato(valor: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }).format(valor)
}

function esCubicable(entrada: Cubicacion) {
  return entrada.esAndamio !== false && entrada.despiece.length > 0
}

function alternarSeleccion(id: string) {
  seleccionadas.value = seleccionadas.value.includes(id)
    ? seleccionadas.value.filter(item => item !== id)
    : [...seleccionadas.value, id]
}

const consolidado = computed(() => {
  const items = guardados.value.filter(item => seleccionadas.value.includes(item.id) && esCubicable(item))
  return items.reduce((suma, item) => {
    const horas = horasHombreReferenciales(item.volumenNetoM3, item.conteo.nivelesEstructura)
    const fierro = volumenesFierro(item.despiece, item.pesoTotalKg, item.conteo.longitudVanoM, item.conteo.anchoVanoM)
    return {
      items,
      volumen: suma.volumen + item.volumenNetoM3,
      superficie: suma.superficie + item.superficiePlataformasM2,
      peso: suma.peso + item.pesoTotalKg,
      estibado: suma.estibado + fierro.estibadoM3,
      armado: suma.armado + horas.armado,
      desarme: suma.desarme + horas.desarme,
    }
  }, { items: [] as Cubicacion[], volumen: 0, superficie: 0, peso: 0, estibado: 0, armado: 0, desarme: 0 })
})

function exportarConsolidado() {
  if (consolidado.value.items.length < 2) return
  descargarCsvConsolidado(consolidado.value.items)
}
</script>

<template>
  <AccesoRestringido v-if="autenticado === false" />
  <div v-else-if="autenticado" class="min-h-screen bg-white text-slate-900 antialiased">
    <header class="no-imprimir sticky top-0 z-30 border-b border-slate-100 bg-white print:hidden">
      <div class="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-3 sm:gap-3">
        <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" d="M5 21V4M10 21V4M15 21V4M19 21V4M5 8h14M5 13h14M5 18h14" />
          </svg>
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="text-base font-extrabold leading-tight tracking-tight text-slate-900 sm:text-lg">
            Cubicador Online
          </h1>
          <p class="text-xs leading-4 text-slate-500">
            Inspección y cubicación · Chile
          </p>
        </div>
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          aria-label="Guía de auditoría"
          aria-haspopup="dialog"
          :aria-expanded="guiaAbierta"
          @click="guiaAbierta = true"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 5.5A2.5 2.5 0 0 1 8.5 3H19v15H8.5A2.5 2.5 0 0 0 6 20.5z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 5.5A2.5 2.5 0 0 0 8.5 8H19" />
          </svg>
          <span class="hidden min-[420px]:inline">Guía de auditoría</span>
          <span class="min-[420px]:hidden">Guía</span>
        </button>
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          aria-haspopup="dialog"
          :aria-expanded="historialAbierto"
          @click="historialAbierto = true"
        >
          Historial
          <span v-if="listo && entradas.length" class="grid h-5 min-w-5 place-items-center rounded-full bg-blue-600 px-1 text-xs font-bold tabular-nums text-white">
            {{ entradas.length }}
          </span>
        </button>
        <button
          type="button"
          class="shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          @click="cerrarSesion"
        >
          Salir
        </button>
      </div>
    </header>

    <main class="mx-auto max-w-3xl bg-white px-4 py-6">
      <section aria-label="Captura de inspección" class="no-imprimir rounded-2xl border border-slate-200/80 bg-white p-4 shadow-lg shadow-slate-200/40 sm:p-6 print:hidden">
        <CubicarForm
          ref="formulario"
          :enviando="enviando"
          :hay-inspeccion="Boolean(activa)"
          @enviar="alEnviar"
          @cancelar="cancelarAnalisis"
          @limpiar="limpiarInspeccion"
        />
        <p v-if="avisoCapacidad" role="alert" class="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
          {{ avisoCapacidad }}
        </p>
        <div v-if="errorCalculo" role="alert" class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
          <p>{{ errorCalculo }}</p>
          <button
            v-if="puedeReintentar"
            type="button"
            class="mt-3 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700"
            @click="reintentarAnalisis"
          >
            Reintentar análisis
          </button>
        </div>
      </section>

      <section
        v-if="visible"
        id="resultado"
        aria-label="Resultado de cubicación"
        class="relative mt-5 scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-lg shadow-slate-200/40 sm:p-6"
      >
        <ResultadoCubicacion :cubicacion="visible" :imagen-historial="fotoCompleta?.id !== visible?.id" @actualizar="alActualizar" @limpiar="limpiarInspeccion" />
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
                Inspecciones guardadas en este dispositivo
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
            <section v-if="consolidado.items.length >= 2" aria-label="Consolidado seleccionado" class="rounded-2xl border border-slate-200 bg-white p-3">
              <h3 class="text-sm font-bold text-slate-900">
                Consolidado seleccionado ({{ consolidado.items.length }} inspecciones)
              </h3>
              <dl class="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Volumen</dt>
                  <dd class="font-bold tabular-nums text-slate-900">{{ formato(consolidado.volumen) }} m³</dd>
                </div>
                <div>
                  <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Superficie</dt>
                  <dd class="font-bold tabular-nums text-slate-900">{{ formato(consolidado.superficie) }} m²</dd>
                </div>
                <div>
                  <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Peso total</dt>
                  <dd class="font-bold tabular-nums text-slate-900">{{ formato(consolidado.peso) }} kg</dd>
                </div>
                <div>
                  <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">HH totales</dt>
                  <dd class="font-bold tabular-nums text-slate-900">{{ formato(consolidado.armado) }} / {{ formato(consolidado.desarme) }}</dd>
                </div>
              </dl>
              <p class="mt-2 text-sm text-slate-700">
                <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">Fierro estibado</span>
                <span class="ml-2 font-bold tabular-nums text-slate-900">{{ new Intl.NumberFormat('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(consolidado.estibado) }} m³</span>
              </p>
              <p class="mt-1 text-xs text-slate-500">
                Armado / desarme, en horas-hombre referenciales.
              </p>
              <button
                type="button"
                class="mt-3 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700"
                @click="exportarConsolidado"
              >
                Exportar CSV consolidado
              </button>
            </section>
            <section aria-label="Inspecciones guardadas">
              <div class="flex items-center justify-between gap-3">
                <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  En este dispositivo
                </h3>
                <button
                  v-if="guardados.length"
                  type="button"
                  class="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                  @click="pedirBorradoHistorial"
                >
                  <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 7h14M9 7V5h6v2M8 7l.7 13h6.6L16 7" />
                  </svg>
                  {{ confirmarBorrado ? '¿Confirmar?' : 'Borrar historial' }}
                </button>
              </div>
              <ul v-if="guardados.length" class="mt-2 space-y-2">
                <li v-for="entrada in guardados" :key="entrada.id" class="flex items-center gap-2">
                  <input
                    v-if="esCubicable(entrada)"
                    type="checkbox"
                    class="h-5 w-5 shrink-0 accent-blue-600"
                    :checked="seleccionadas.includes(entrada.id)"
                    :aria-label="`Incluir ${entrada.identificador} en el consolidado`"
                    @change="alternarSeleccion(entrada.id)"
                  >
                  <div class="relative min-w-0 flex-1">
                  <button
                    type="button"
                    class="w-full rounded-2xl border px-3 py-3 pr-11 text-left"
                    :class="activa?.id === entrada.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'"
                    @click="abrirCaso(entrada)"
                  >
                    <span class="block font-semibold text-slate-900">{{ entrada.identificador }}</span>
                    <span class="mt-0.5 block text-xs text-slate-500">
                      {{ entrada.esAndamio === false ? `${entrada.sistema} · Sin andamio` : `${entrada.sistema} · ${entrada.certezaPorcentaje}% · ${formato(entrada.volumenNetoM3)} m³` }}
                    </span>
                  </button>
                  <button
                    type="button"
                    class="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-lg leading-none text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    :aria-label="`Eliminar ${entrada.identificador}`"
                    @click.stop="eliminarGuardada(entrada.id)"
                  >
                    ×
                  </button>
                  </div>
                </li>
              </ul>
              <p v-else class="mt-2 rounded-2xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                Aún no hay inspecciones realizadas en este dispositivo.
              </p>
            </section>
          </div>
        </aside>
      </div>
    </Teleport>
    <GuiaAuditoriaModal :abierta="guiaAbierta" @cerrar="guiaAbierta = false" />
  </div>
  <div v-else class="min-h-screen bg-white" />
</template>

<style>
@media print {
  .no-imprimir,
  .historial,
  .acciones {
    display: none !important;
  }
  .foto-informe,
  .esquema-referencial {
    break-inside: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style>
