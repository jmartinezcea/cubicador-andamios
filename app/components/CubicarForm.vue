<script setup lang="ts">
import { MODELOS, MODELO_POR_DEFECTO, SISTEMAS, MODOS_TARIFA, type ModoTarifa, type SistemaAndamio, type SolicitudCubicacion } from '#shared/types/cubicacion'
import { motivoRechazoArchivo } from '#shared/utils/archivosCubicacion'
import { comprimirImagen } from '../utils/prepararImagen'

const props = defineProps<{
  enviando?: boolean
  hayInspeccion?: boolean
}>()

const emit = defineEmits<{
  enviar: [solicitud: SolicitudCubicacion]
  limpiar: []
}>()

interface ImagenLista {
  id: string
  nombre: string
  dataUrl: string
}

const sistemaInicial: SistemaAndamio = 'Multidireccional (Layher/Peri)'
const modoInicial: ModoTarifa = 'por m³/día'

const identificador = ref('')
const sistema = ref<SistemaAndamio>(sistemaInicial)
const largoM = ref('')
const anchoM = ref('')
const altoM = ref('')
const niveles = ref('')
const diasArriendo = ref('')
const tarifaClp = ref('')
const modoTarifa = ref<ModoTarifa>(modoInicial)
const notas = ref('')
const modelo = ref(MODELO_POR_DEFECTO)
const imagenes = ref<ImagenLista[]>([])
const errores = reactive<Record<string, string>>({})
const errorArchivo = ref('')
const inputCamara = ref<HTMLInputElement | null>(null)
const inputGaleria = ref<HTMLInputElement | null>(null)

const campo = 'mt-1 w-full rounded-2xl border border-slate-200/70 bg-slate-50 px-3 py-3 text-base text-slate-900 outline-none transition focus:bg-white focus:ring-2 focus:ring-emerald-400'

const sucio = computed(() => imagenes.value.length > 0
  || identificador.value.trim() !== ''
  || notas.value.trim() !== ''
  || largoM.value !== ''
  || anchoM.value !== ''
  || altoM.value !== ''
  || niveles.value !== ''
  || diasArriendo.value !== ''
  || tarifaClp.value !== ''
  || sistema.value !== sistemaInicial
  || modoTarifa.value !== modoInicial
  || modelo.value !== MODELO_POR_DEFECTO)

const mostrarLimpiar = computed(() => sucio.value || Boolean(props.hayInspeccion))

function limpiarErrores() {
  for (const clave of Object.keys(errores)) delete errores[clave]
}

function reiniciar() {
  identificador.value = ''
  sistema.value = sistemaInicial
  largoM.value = ''
  anchoM.value = ''
  altoM.value = ''
  niveles.value = ''
  diasArriendo.value = ''
  tarifaClp.value = ''
  modoTarifa.value = modoInicial
  notas.value = ''
  modelo.value = MODELO_POR_DEFECTO
  imagenes.value = []
  errorArchivo.value = ''
  limpiarErrores()
}

defineExpose({ reiniciar })

function numeroOpcional(valor: unknown, clave: string, etiqueta: string): number | null | undefined {
  if (valor == null || valor === '') return null
  const numero = typeof valor === 'number' ? valor : Number(String(valor).trim())
  if (!Number.isFinite(numero) || numero <= 0) {
    errores[clave] = `${etiqueta} debe ser mayor que cero.`
    return undefined
  }
  return numero
}

async function incorporar(archivos: File[]) {
  const avisos: string[] = []
  const siguientes = [...imagenes.value]
  for (const archivo of archivos) {
    const motivo = motivoRechazoArchivo(archivo, siguientes.length)
    if (motivo) {
      avisos.push(`${archivo.name}: ${motivo}`)
      continue
    }
    try {
      const preparada = await comprimirImagen(archivo)
      siguientes.push({ id: crypto.randomUUID(), nombre: archivo.name, dataUrl: preparada.dataUrl })
    }
    catch {
      avisos.push(`${archivo.name}: no se pudo preparar la imagen.`)
    }
  }
  imagenes.value = siguientes
  errorArchivo.value = avisos.join(' ')
  if (siguientes.length > 0) delete errores.imagenes
}

function alElegir(evento: Event) {
  const entrada = evento.target as HTMLInputElement
  const archivos = entrada.files ? Array.from(entrada.files) : []
  void incorporar(archivos)
  entrada.value = ''
}

function alSoltar(evento: DragEvent) {
  const archivos = evento.dataTransfer ? Array.from(evento.dataTransfer.files) : []
  void incorporar(archivos)
}

function quitar(id: string) {
  imagenes.value = imagenes.value.filter(imagen => imagen.id !== id)
}

function enviar() {
  if (props.enviando) return
  limpiarErrores()
  errorArchivo.value = ''
  if (imagenes.value.length < 1) errores.imagenes = 'Agrega al menos una foto.'
  if ([...notas.value].length > 2000) errores.notas = 'Las notas superan 2000 caracteres.'

  const largos = numeroOpcional(largoM.value, 'largoM', 'El largo')
  const anchos = numeroOpcional(anchoM.value, 'anchoM', 'El ancho')
  const altos = numeroOpcional(altoM.value, 'altoM', 'El alto')
  const nivelesNumero = numeroOpcional(niveles.value, 'niveles', 'El número de niveles')
  const dias = numeroOpcional(diasArriendo.value, 'diasArriendo', 'Los días de arriendo')
  const tarifa = numeroOpcional(tarifaClp.value, 'tarifaClp', 'La tarifa')

  if (Object.keys(errores).length > 0 || [largos, anchos, altos, nivelesNumero, dias, tarifa].includes(undefined)) {
    return
  }

  emit('enviar', {
    identificador: identificador.value.trim(),
    sistema: sistema.value,
    largoM: largos ?? null,
    anchoM: anchos ?? null,
    altoM: altos ?? null,
    niveles: nivelesNumero ?? null,
    diasArriendo: dias ?? null,
    tarifaClp: tarifa ?? null,
    modoTarifa: modoTarifa.value,
    notas: notas.value.trim(),
    modelo: modelo.value,
    imagenes: imagenes.value.map(imagen => ({ mimeType: 'image/jpeg', dataUrl: imagen.dataUrl })),
  })
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="enviar">
    <div
      class="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 px-4 py-8 text-center text-slate-900"
      @dragover.prevent
      @drop.prevent="alSoltar"
    >
      <span class="pointer-events-none absolute left-3 top-3 h-7 w-7 border-l-2 border-t-2 border-emerald-500" aria-hidden="true" />
      <span class="pointer-events-none absolute right-3 top-3 h-7 w-7 border-r-2 border-t-2 border-cyan-500" aria-hidden="true" />
      <span class="pointer-events-none absolute bottom-3 left-3 h-7 w-7 border-b-2 border-l-2 border-cyan-500" aria-hidden="true" />
      <span class="pointer-events-none absolute bottom-3 right-3 h-7 w-7 border-b-2 border-r-2 border-emerald-500" aria-hidden="true" />
      <div v-if="enviando" class="pointer-events-none absolute inset-x-0 top-0 h-0.5 animate-escaneo bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.85)]" aria-hidden="true" />
      <div class="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-white text-emerald-600 shadow-lg shadow-emerald-200/70" aria-hidden="true">
        <svg viewBox="0 0 24 24" class="h-9 w-9" fill="none" stroke="currentColor" stroke-width="1.7">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4V8.5z" />
          <circle cx="12" cy="13.5" r="3.2" />
        </svg>
      </div>
      <p class="mt-3 text-base font-semibold">
        Visor de terreno
      </p>
      <p class="mt-1 text-sm text-slate-500">
        Hasta 4 fotos. JPEG, PNG o WebP. También puedes soltarlas aquí.
      </p>
      <button
        type="button"
        class="mt-4 min-h-14 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-4 text-base font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-105"
        @click="inputCamara?.click()"
      >
        Tomar foto en terreno
      </button>
      <button
        type="button"
        class="mt-2 min-h-12 w-full rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-cyan-300"
        @click="inputGaleria?.click()"
      >
        Elegir de galería
      </button>
      <input
        id="camara"
        ref="inputCamara"
        class="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        @change="alElegir"
      >
      <input
        id="galeria"
        ref="inputGaleria"
        class="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        @change="alElegir"
      >
    </div>

    <ul v-if="imagenes.length" class="grid grid-cols-3 gap-3 sm:grid-cols-4">
      <li v-for="(imagen, indice) in imagenes" :key="imagen.id" class="relative aspect-square">
        <img :src="imagen.dataUrl" alt="" class="h-full w-full rounded-xl object-cover">
        <span v-if="indice === 0" class="absolute bottom-1.5 left-1.5 rounded-md bg-gradient-to-r from-emerald-500 to-cyan-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
          Foto principal
        </span>
        <button
          type="button"
          class="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-slate-900/75 text-base leading-none text-white"
          :aria-label="`Quitar ${imagen.nombre}`"
          @click="quitar(imagen.id)"
        >
          ×
        </button>
      </li>
    </ul>
    <p v-if="errores.imagenes" role="alert" class="text-sm font-medium text-red-700">
      {{ errores.imagenes }}
    </p>
    <p v-if="errorArchivo" role="alert" class="text-sm font-medium text-red-700">
      {{ errorArchivo }}
    </p>

    <div>
      <label class="block text-sm font-semibold text-slate-700" for="identificador">Ubicación / TAG</label>
      <input
        id="identificador"
        v-model="identificador"
        maxlength="120"
        autocomplete="off"
        :class="campo"
        placeholder="Caldera Recuperadora - Nivel 3"
      >
    </div>

    <div>
      <label class="block text-sm font-semibold text-slate-700" for="notas">Notas rápidas</label>
      <textarea
        id="notas"
        v-model="notas"
        maxlength="2000"
        rows="2"
        :class="campo"
        placeholder="Cañerías, desniveles, acceso"
      />
      <p v-if="errores.notas" role="alert" class="mt-1 text-sm text-red-700">
        {{ errores.notas }}
      </p>
    </div>

    <details class="group rounded-2xl border border-slate-200 bg-white">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
        <span>Medidas y tarifa opcionales</span>
        <svg viewBox="0 0 24 24" class="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div class="space-y-3 border-t border-slate-200 px-4 py-4">
        <p class="text-xs leading-5 text-slate-500">
          Si las conoces, mejoran la certeza. Si no, el cálculo sale solo de la foto.
        </p>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="sistema">Sistema de andamio</label>
          <select id="sistema" v-model="sistema" :class="campo">
            <option v-for="opcion in SISTEMAS" :key="opcion" :value="opcion">
              {{ opcion }}
            </option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="largoM">Largo (m)</label>
            <input id="largoM" v-model="largoM" type="number" min="0" step="any" inputmode="decimal" :class="campo">
            <p v-if="errores.largoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.largoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="anchoM">Ancho (m)</label>
            <input id="anchoM" v-model="anchoM" type="number" min="0" step="any" inputmode="decimal" :class="campo">
            <p v-if="errores.anchoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.anchoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="altoM">Alto (m)</label>
            <input id="altoM" v-model="altoM" type="number" min="0" step="any" inputmode="decimal" :class="campo">
            <p v-if="errores.altoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.altoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="niveles">N° niveles</label>
            <input id="niveles" v-model="niveles" type="number" min="0" step="any" inputmode="decimal" :class="campo">
            <p v-if="errores.niveles" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.niveles }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="diasArriendo">Días de arriendo</label>
            <input id="diasArriendo" v-model="diasArriendo" type="number" min="0" step="any" inputmode="decimal" :class="campo">
            <p v-if="errores.diasArriendo" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.diasArriendo }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="tarifaClp">Tarifa (CLP)</label>
            <input id="tarifaClp" v-model="tarifaClp" type="number" min="0" step="any" inputmode="decimal" :class="campo">
            <p v-if="errores.tarifaClp" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.tarifaClp }}
            </p>
          </div>
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="modo-tarifa">Modo de tarifa</label>
          <select id="modo-tarifa" v-model="modoTarifa" :class="campo">
            <option v-for="modo in MODOS_TARIFA" :key="modo" :value="modo">
              {{ modo }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="modelo">Modelo</label>
          <select id="modelo" v-model="modelo" :class="campo">
            <option v-for="opcion in MODELOS" :key="opcion" :value="opcion">
              {{ opcion }}
            </option>
          </select>
        </div>
      </div>
    </details>

    <div v-if="imagenes.length" class="h-24 sm:hidden" aria-hidden="true" />
    <div class="flex flex-col gap-2 sm:flex-row">
      <button
        type="submit"
        class="relative inline-flex min-h-14 flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-4 text-base font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-105 disabled:cursor-wait disabled:opacity-80"
        :class="imagenes.length ? 'max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:z-20' : ''"
        :disabled="enviando"
        :aria-busy="enviando"
      >
        <span v-if="enviando" class="absolute inset-0 animate-pulse bg-white/25" aria-hidden="true" />
        <svg v-if="enviando" viewBox="0 0 24 24" class="relative h-5 w-5 animate-spin" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" class="opacity-25" stroke="currentColor" stroke-width="3" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        </svg>
        <span class="relative">{{ enviando ? 'Analizando geometría y despiece...' : 'Analizar estructura' }}</span>
      </button>
      <button
        v-if="mostrarLimpiar"
        type="button"
        class="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
        @click="emit('limpiar')"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" d="M3 12a9 9 0 1 0 3-6.7" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 4v5h5" />
        </svg>
        Limpiar / Nueva inspección
      </button>
    </div>
  </form>
</template>

<style>
@keyframes escaneo {
  0% { top: 0; }
  100% { top: 100%; }
}
.animate-escaneo {
  animation: escaneo 1.4s ease-in-out infinite alternate;
}
</style>
