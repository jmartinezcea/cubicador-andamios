<script setup lang="ts">
const { ingresar } = useAcceso()
const clave = ref('')
const visible = ref(false)
const enviando = ref(false)
const error = ref('')

async function enviar() {
  error.value = ''
  if (!clave.value.trim()) {
    error.value = 'Ingresa la clave de acceso.'
    return
  }
  enviando.value = true
  try {
    await ingresar(clave.value)
  }
  catch {
    error.value = 'La clave no es válida.'
  }
  finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 py-10 text-slate-900">
    <div class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.12),transparent_68%)]" aria-hidden="true" />
    <form class="relative w-full max-w-md" @submit.prevent="enviar">
      <div class="mb-8 flex items-center gap-3">
        <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" d="M5 21V4M10 21V4M15 21V4M19 21V4M5 8h14M5 13h14M5 18h14" />
          </svg>
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-lg font-extrabold tracking-tight text-slate-900">
              Cubicador Online
            </p>
            <span class="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              En línea
            </span>
          </div>
          <p class="text-xs text-slate-500">
            Inspección y cubicación · Chile
          </p>
        </div>
      </div>
      <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/40">
        <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Acceso restringido
        </p>
        <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
          Clave de inspección
        </h1>
        <p class="mt-2 text-sm leading-6 text-slate-500">
          Esta herramienta es de uso interno. Ingresa la clave compartida del equipo.
        </p>
        <label class="mt-6 block text-sm font-semibold text-slate-900" for="clave-acceso">Clave</label>
        <div class="mt-2 flex gap-2">
          <input
            id="clave-acceso"
            v-model="clave"
            :type="visible ? 'text' : 'password'"
            autocomplete="current-password"
            class="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-base text-slate-900 outline-none transition focus:bg-white focus:ring-2 focus:ring-blue-600"
          >
          <button
            type="button"
            class="shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            :aria-pressed="visible"
            @click="visible = !visible"
          >
            {{ visible ? 'Ocultar' : 'Mostrar' }}
          </button>
        </div>
        <p v-if="error" role="alert" class="mt-3 text-sm text-red-600">
          {{ error }}
        </p>
        <button
          type="submit"
          class="mt-5 min-h-12 w-full rounded-xl bg-blue-600 text-base font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-70"
          :disabled="enviando"
        >
          {{ enviando ? 'Verificando...' : 'Ingresar →' }}
        </button>
      </div>
    </form>
  </div>
</template>
