<script setup lang="ts">
import { MODELOS, MODELO_POR_DEFECTO, SISTEMAS, MODOS_TARIFA, type ModoTarifa, type SistemaAndamio, type SolicitudCubicacion } from '#shared/types/cubicacion'
import { motivoRechazoArchivo } from '#shared/utils/archivosCubicacion'
import { comprimirImagen } from '../utils/prepararImagen'

const emit = defineEmits<{
  enviar: [solicitud: SolicitudCubicacion]
}>()

interface ImagenLista {
  id: string
  nombre: string
  dataUrl: string
}

const identificador = ref('')
const sistema = ref<SistemaAndamio>('Multidireccional (Layher/Peri)')
const largoM = ref('')
const anchoM = ref('')
const altoM = ref('')
const niveles = ref('')
const diasArriendo = ref('')
const tarifaClp = ref('')
const modoTarifa = ref<ModoTarifa>('por m³/día')
const notas = ref('')
const modelo = ref(MODELO_POR_DEFECTO)
const imagenes = ref<ImagenLista[]>([])
const errores = reactive<Record<string, string>>({})
const errorArchivo = ref('')
const inputCamara = ref<HTMLInputElement | null>(null)
const inputGaleria = ref<HTMLInputElement | null>(null)

function limpiarErrores() {
  for (const clave of Object.keys(errores)) delete errores[clave]
}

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
  <form class="space-y-4" @submit.prevent="enviar">
    <div
      class="rounded-xl border border-dashed border-slate-400 bg-slate-50 px-4 py-5"
      @dragover.prevent
      @drop.prevent="alSoltar"
    >
      <button
        type="button"
        class="min-h-14 w-full rounded-xl bg-sky-800 px-4 py-4 text-base font-semibold text-white"
        @click="inputCamara?.click()"
      >
        Tomar o subir foto
      </button>
      <button
        type="button"
        class="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
        @click="inputGaleria?.click()"
      >
        Elegir de la galería
      </button>
      <p class="mt-2 text-center text-xs text-slate-500">
        Hasta 4 fotos. JPEG, PNG o WebP.
      </p>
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
    <ul v-if="imagenes.length" class="grid grid-cols-2 gap-2">
      <li v-for="imagen in imagenes" :key="imagen.id" class="flex items-center gap-2 rounded-md border border-slate-200 p-2">
        <img :src="imagen.dataUrl" alt="" class="h-14 w-14 rounded object-cover">
        <span class="min-w-0 flex-1 truncate text-xs">{{ imagen.nombre }}</span>
        <button type="button" class="text-xs font-medium text-red-700" @click="quitar(imagen.id)">
          Quitar
        </button>
      </li>
    </ul>
    <p v-if="errores.imagenes" role="alert" class="text-sm text-red-700">
      {{ errores.imagenes }}
    </p>
    <p v-if="errorArchivo" role="alert" class="text-sm text-red-700">
      {{ errorArchivo }}
    </p>

    <div>
      <label class="block text-sm font-medium text-slate-700" for="identificador">Ubicación / TAG</label>
      <input
        id="identificador"
        v-model="identificador"
        maxlength="120"
        class="mt-1 w-full rounded-md border border-slate-300 px-3 py-3 text-base"
        placeholder="Caldera Recuperadora - Nivel 3"
      >
    </div>

    <div>
      <label class="block text-sm font-medium text-slate-700" for="notas">Notas rápidas</label>
      <textarea
        id="notas"
        v-model="notas"
        maxlength="2000"
        rows="2"
        class="mt-1 w-full rounded-md border border-slate-300 px-3 py-3 text-base"
        placeholder="Cañerías, desniveles, acceso"
      />
      <p v-if="errores.notas" role="alert" class="mt-1 text-sm text-red-700">
        {{ errores.notas }}
      </p>
    </div>

    <details class="rounded-lg border border-slate-200 bg-slate-50">
      <summary class="cursor-pointer px-3 py-3 text-sm font-medium text-slate-800">
        Ingresar medidas o tarifa (opcional — mejora la certeza)
      </summary>
      <div class="space-y-3 border-t border-slate-200 px-3 py-3">
        <div>
          <label class="block text-sm font-medium text-slate-700" for="sistema">Sistema de andamio</label>
          <select id="sistema" v-model="sistema" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option v-for="opcion in SISTEMAS" :key="opcion" :value="opcion">
              {{ opcion }}
            </option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-medium text-slate-700" for="largoM">Largo (m)</label>
            <input id="largoM" v-model="largoM" type="number" min="0" step="any" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <p v-if="errores.largoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.largoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700" for="anchoM">Ancho (m)</label>
            <input id="anchoM" v-model="anchoM" type="number" min="0" step="any" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <p v-if="errores.anchoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.anchoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700" for="altoM">Alto (m)</label>
            <input id="altoM" v-model="altoM" type="number" min="0" step="any" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <p v-if="errores.altoM" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.altoM }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700" for="niveles">N° niveles</label>
            <input id="niveles" v-model="niveles" type="number" min="0" step="any" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <p v-if="errores.niveles" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.niveles }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700" for="diasArriendo">Días de arriendo</label>
            <input id="diasArriendo" v-model="diasArriendo" type="number" min="0" step="any" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <p v-if="errores.diasArriendo" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.diasArriendo }}
            </p>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700" for="tarifaClp">Tarifa (CLP)</label>
            <input id="tarifaClp" v-model="tarifaClp" type="number" min="0" step="any" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <p v-if="errores.tarifaClp" role="alert" class="mt-1 text-sm text-red-700">
              {{ errores.tarifaClp }}
            </p>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700" for="modo-tarifa">Modo de tarifa</label>
          <select id="modo-tarifa" v-model="modoTarifa" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option v-for="modo in MODOS_TARIFA" :key="modo" :value="modo">
              {{ modo }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700" for="modelo">Modelo</label>
          <select id="modelo" v-model="modelo" class="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option v-for="opcion in MODELOS" :key="opcion" :value="opcion">
              {{ opcion }}
            </option>
          </select>
        </div>
      </div>
    </details>

    <button type="submit" class="min-h-14 w-full rounded-xl bg-slate-900 px-4 py-4 text-base font-semibold text-white">
      Cubicar desde la foto
    </button>
  </form>
</template>
