<script setup lang="ts">
import { ANCHOS_VANO_M, LONGITUDES_VANO_M, MODELOS, MODELO_POR_DEFECTO, SISTEMAS, MODOS_TARIFA, type MimeImagen, type ModeloCubicacion, type ModoTarifa, type SistemaAndamio, type SolicitudCubicacion } from '#shared/types/cubicacion'
import { motivoRechazoArchivo } from '#shared/utils/archivosCubicacion'
import { CALIDAD_JPEG, LADO_MAXIMO_IMAGEN, comprimirImagen } from '../utils/prepararImagen'

const props = defineProps<{
  enviando?: boolean
  hayInspeccion?: boolean
}>()

const emit = defineEmits<{
  enviar: [solicitud: SolicitudCubicacion]
  cancelar: []
  limpiar: []
}>()

interface ImagenLista {
  id: string
  nombre: string
  dataUrl: string
  mimeType: MimeImagen
}

const sistemaInicial: SistemaAndamio = 'Multidireccional (Layher/Peri)'
const modoInicial: ModoTarifa = 'por m³/día'

const areaSector = ref('')
const tarjetaAndamio = ref('')
const contratista = ref('')
const sistema = ref<SistemaAndamio>(sistemaInicial)
const anchoCuerpo = ref('')
const longitudVano = ref('')
const largoM = ref('')
const altoM = ref('')
const referenciaVisual = ref(false)
const diasArriendo = ref('')
const tarifaClp = ref('')
const modoTarifa = ref<ModoTarifa>(modoInicial)
const notas = ref('')
const modelo = ref(MODELO_POR_DEFECTO)
const etiquetasModelo: Record<ModeloCubicacion, string> = {
  'google/gemini-3.5-flash': 'Estándar rápido (Recomendado)',
  'deepseek/deepseek-v4.1-flash': 'Análisis profundo',
  'qwen/qwen4-35b-a3b': 'Lectura detallada',
  'minimax/minimax-m3.1-flash': 'Alternativa rápida',
}
const imagenes = ref<ImagenLista[]>([])
const errores = reactive<Record<string, string>>({})
const errorArchivo = ref('')
const inputCamara = ref<HTMLInputElement | null>(null)
const inputGaleria = ref<HTMLInputElement | null>(null)
const opcionales = ref<HTMLDetailsElement | null>(null)

const campo = 'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-base text-slate-900 outline-none transition focus:bg-white focus:ring-2 focus:ring-blue-600'

const sucio = computed(() => imagenes.value.length > 0
  || areaSector.value.trim() !== ''
  || tarjetaAndamio.value.trim() !== ''
  || contratista.value.trim() !== ''
  || notas.value.trim() !== ''
  || anchoCuerpo.value !== ''
  || longitudVano.value !== ''
  || largoM.value !== ''
  || altoM.value !== ''
  || referenciaVisual.value
  || diasArriendo.value !== ''
  || tarifaClp.value !== ''
  || sistema.value !== sistemaInicial
  || modoTarifa.value !== modoInicial
  || modelo.value !== MODELO_POR_DEFECTO)

const mostrarLimpiar = computed(() => sucio.value || Boolean(props.hayInspeccion))
const barraFlotante = computed(() => imagenes.value.length > 0 && !props.hayInspeccion)

function limpiarErrores() {
  for (const clave of Object.keys(errores)) delete errores[clave]
}

function reiniciar() {
  areaSector.value = ''
  tarjetaAndamio.value = ''
  contratista.value = ''
  sistema.value = sistemaInicial
  anchoCuerpo.value = ''
  longitudVano.value = ''
  largoM.value = ''
  altoM.value = ''
  referenciaVisual.value = false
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

const COTA_MIN_M = 0.5
const COTA_MAX_M = 200

function numeroOpcional(valor: unknown, clave: string, etiqueta: string): number | null | undefined {
  if (valor == null || valor === '') return null
  const numero = typeof valor === 'number' ? valor : Number(String(valor).trim())
  if (!Number.isFinite(numero) || numero <= 0) {
    errores[clave] = `${etiqueta} debe ser mayor que cero.`
    return undefined
  }
  return numero
}

function cotaDeFaena(valor: unknown, clave: string, etiqueta: string): number | null | undefined {
  const numero = numeroOpcional(valor, clave, etiqueta)
  if (numero == null || numero === undefined) return numero
  if (numero < COTA_MIN_M || numero > COTA_MAX_M) {
    errores[clave] = `${etiqueta} debe estar entre 0,5 m y 200 m.`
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
      if (!avisos.includes(motivo)) avisos.push(motivo)
      continue
    }
    try {
      const preparada = await comprimirImagen(archivo, LADO_MAXIMO_IMAGEN, CALIDAD_JPEG)
      siguientes.push({ id: crypto.randomUUID(), nombre: archivo.name, dataUrl: preparada.dataUrl, mimeType: preparada.mimeType })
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

function medidaCatalogo<T extends number>(valor: string, permitidas: readonly T[]): T | null {
  if (!valor) return null
  const numero = Number(valor)
  return permitidas.find(item => Math.abs(item - numero) < 0.001) ?? null
}

function identificadorAutomatico(fecha = new Date()) {
  const dia = String(fecha.getDate()).padStart(2, '0')
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const hora = String(fecha.getHours()).padStart(2, '0')
  const minuto = String(fecha.getMinutes()).padStart(2, '0')
  return `Inspección ${dia}/${mes} ${hora}:${minuto}`
}

function enviar() {
  if (props.enviando) return
  limpiarErrores()
  errorArchivo.value = ''
  if (imagenes.value.length < 1) errores.imagenes = 'Agrega al menos una foto.'
  if ([...notas.value].length > 2000) errores.notas = 'Las notas superan 2000 caracteres.'

  const largos = cotaDeFaena(largoM.value, 'largoM', 'El largo total medido')
  const altos = cotaDeFaena(altoM.value, 'altoM', 'El alto total medido')
  const dias = numeroOpcional(diasArriendo.value, 'diasArriendo', 'Los días de arriendo')
  const tarifa = numeroOpcional(tarifaClp.value, 'tarifaClp', 'La tarifa')

  if (Object.keys(errores).length > 0 || [largos, altos, dias, tarifa].includes(undefined)) {
    if (opcionales.value && Object.keys(errores).some(clave => clave !== 'imagenes')) opcionales.value.open = true
    return
  }

  const titulo = [areaSector.value.trim(), tarjetaAndamio.value.trim()].filter(Boolean).join(' · ')
  emit('enviar', {
    identificador: [...(titulo || identificadorAutomatico())].slice(0, 120).join(''),
    areaSector: areaSector.value.trim(),
    tarjetaAndamio: tarjetaAndamio.value.trim(),
    contratista: contratista.value.trim(),
    sistema: sistema.value,
    largoM: largos ?? null,
    anchoM: null,
    altoM: altos ?? null,
    niveles: null,
    anchoCuerpoM: medidaCatalogo(anchoCuerpo.value, ANCHOS_VANO_M),
    longitudVanoM: medidaCatalogo(longitudVano.value, LONGITUDES_VANO_M),
    referenciaVisual: referenciaVisual.value,
    diasArriendo: dias ?? null,
    tarifaClp: tarifa ?? null,
    modoTarifa: modoTarifa.value,
    notas: notas.value.trim(),
    modelo: modelo.value,
    imagenes: imagenes.value.map(imagen => ({ mimeType: imagen.mimeType, dataUrl: imagen.dataUrl })),
  })
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="enviar">
    <div
      class="relative overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-900"
      @dragover.prevent
      @drop.prevent="alSoltar"
    >
      <div v-if="enviando" class="pointer-events-none absolute inset-x-0 top-0 h-0.5 animate-escaneo bg-blue-600" aria-hidden="true" />
      <div class="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-slate-200 bg-white text-blue-600" aria-hidden="true">
        <svg viewBox="0 0 24 24" class="h-7 w-7" fill="none" stroke="currentColor" stroke-width="1.7">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4V8.5z" />
          <circle cx="12" cy="13.5" r="3.2" />
        </svg>
      </div>
      <p class="mt-3 text-base font-extrabold tracking-tight text-slate-900">
        Visor de terreno
      </p>
      <p class="mt-1 text-sm text-slate-500">
        Hasta 4 fotos · JPG, PNG o WebP (máx. 15 MB c/u)
      </p>
      <p class="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500">
        Puedes subir hasta 4 fotos de distintos ángulos del mismo andamio sin duplicar piezas.
      </p>
      <span
        v-if="imagenes.length && !enviando"
        class="mt-3 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
      >
        Listo para analizar
      </span>
      <button
        type="button"
        class="mt-4 min-h-14 w-full rounded-xl bg-blue-600 px-4 py-4 text-base font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
        @click="inputCamara?.click()"
      >
        Tomar foto en terreno
      </button>
      <button
        type="button"
        class="mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        @click="inputGaleria?.click()"
      >
        Elegir de galería
      </button>
      <input
        id="camara"
        ref="inputCamara"
        class="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        capture="environment"
        @change="alElegir"
      >
      <input
        id="galeria"
        ref="inputGaleria"
        class="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        multiple
        @change="alElegir"
      >
    </div>

    <ul v-if="imagenes.length" class="grid grid-cols-3 gap-3 sm:grid-cols-4">
      <li v-for="(imagen, indice) in imagenes" :key="imagen.id" class="relative aspect-square">
        <img :src="imagen.dataUrl" alt="" class="h-full w-full rounded-xl object-cover">
        <span v-if="indice === 0" class="absolute bottom-1.5 left-1.5 rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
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

    <div v-if="barraFlotante" class="h-24 sm:hidden" aria-hidden="true" />
    <div class="flex flex-col gap-2 sm:flex-row">
      <button
        type="submit"
        class="relative inline-flex min-h-14 flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-blue-600 px-4 py-4 text-base font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-80"
        :class="barraFlotante ? 'max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:z-20' : ''"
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
        v-if="enviando"
        type="button"
        class="inline-flex min-h-14 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        @click="emit('cancelar')"
      >
        Cancelar
      </button>
      <button
        v-if="mostrarLimpiar"
        type="button"
        class="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        @click="emit('limpiar')"
      >
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" d="M3 12a9 9 0 1 0 3-6.7" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 4v5h5" />
        </svg>
        Limpiar / Nueva inspección
      </button>
    </div>

    <details ref="opcionales" class="group rounded-2xl border border-slate-200 bg-white">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
        <span>Calibración y datos avanzados (opcional)</span>
        <svg viewBox="0 0 24 24" class="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div class="space-y-3 border-t border-slate-200 px-4 py-4">
        <p class="text-xs leading-5 text-slate-500">
          El análisis rápido no necesita estos datos. Si los completas, la modulación y las cotas medidas gobiernan el volumen, el despiece y el esquema. Área, tarjeta y contratista quedan en la ficha y en el CSV.
        </p>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="area-sector">Área / Sector</label>
          <input
            id="area-sector"
            v-model="areaSector"
            maxlength="120"
            autocomplete="off"
            :class="campo"
            placeholder="Ej. Caldera / Sector Norte"
          >
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="tarjeta-andamio">TAG o N° Tarjeta Andamio</label>
          <input
            id="tarjeta-andamio"
            v-model="tarjetaAndamio"
            maxlength="120"
            autocomplete="off"
            :class="campo"
            placeholder="Ej. AND-1042"
          >
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="contratista">Empresa / Contratista</label>
          <input
            id="contratista"
            v-model="contratista"
            maxlength="120"
            autocomplete="off"
            :class="campo"
            placeholder="Ej. Contratista de andamios"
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
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="sistema">Sistema de andamio</label>
          <select id="sistema" v-model="sistema" :class="campo">
            <option v-for="opcion in SISTEMAS" :key="opcion" :value="opcion">
              {{ opcion }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="ancho-cuerpo">Ancho de cuerpo</label>
          <select id="ancho-cuerpo" v-model="anchoCuerpo" :class="campo">
            <option value="">Automático (IA)</option>
            <option value="1.09">Estándar (1,09 m - 3 bandejas)</option>
            <option value="0.73">Pasillo / Fachada (0,73 m - 2 bandejas)</option>
            <option value="1.4">Ancho doble (1,40 m - 4 bandejas)</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700" for="largo-vano">Largo de vano</label>
          <select id="largo-vano" v-model="longitudVano" :class="campo">
            <option value="">Automático (IA)</option>
            <option value="2.07">2,07 m</option>
            <option value="2.57">2,57 m</option>
            <option value="3.07">3,07 m</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="largoM">Largo total medido (m)</label>
            <input id="largoM" v-model="largoM" type="number" min="0" step="any" inputmode="decimal" placeholder="Ej. 12,5" :class="campo">
            <p v-if="errores.largoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.largoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700" for="altoM">Alto total medido (m)</label>
            <input id="altoM" v-model="altoM" type="number" min="0" step="any" inputmode="decimal" placeholder="Ej. 8" :class="campo">
            <p v-if="errores.altoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.altoM }}
            </p>
          </div>
        </div>
        <label class="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-slate-700" for="referencia-visual">
          <input id="referencia-visual" v-model="referenciaVisual" type="checkbox" class="mt-0.5 h-4 w-4 accent-blue-600">
          <span>
            <span class="font-semibold text-slate-800">Incluye referencia visual conocida en la foto</span>
            <span class="mt-0.5 block text-xs leading-5 text-slate-500">Tarjeta de andamio, cartel A4 o flexómetro abierto a 2,00 m en el primer cuerpo.</span>
          </span>
        </label>
        <div class="grid grid-cols-2 gap-3">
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
              {{ etiquetasModelo[opcion] }}
            </option>
          </select>
        </div>
      </div>
    </details>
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
