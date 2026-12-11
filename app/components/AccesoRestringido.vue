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
  <div class="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
    <form class="w-full max-w-md" @submit.prevent="enviar">
      <div class="mb-8 flex items-center gap-3">
        <div class="grid h-12 w-12 place-items-center rounded-xl bg-amber-500 text-slate-950" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-7 w-7" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" d="M5 21V4M10 21V4M15 21V4M19 21V4M5 8h14M5 13h14M5 18h14" />
          </svg>
        </div>
        <div>
          <p class="text-lg font-bold tracking-tight">
            Cubicador Pro
          </p>
          <p class="text-xs text-slate-400">
            Inspección Estructural · Chile
          </p>
        </div>
      </div>
      <div class="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl shadow-black/40">
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
          Acceso restringido
        </p>
        <h1 class="mt-2 text-2xl font-extrabold tracking-tight">
          Clave de inspección
        </h1>
        <p class="mt-2 text-sm leading-6 text-slate-400">
          Esta herramienta es de uso interno. Ingresa la clave compartida del equipo.
        </p>
        <label class="mt-6 block text-sm font-semibold text-slate-200" for="clave-acceso">Clave</label>
        <div class="mt-2 flex gap-2">
          <input
            id="clave-acceso"
            v-model="clave"
            :type="visible ? 'text' : 'password'"
            autocomplete="current-password"
            class="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-base text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500"
          >
          <button
            type="button"
            class="shrink-0 rounded-xl border border-slate-700 px-3 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            :aria-pressed="visible"
            @click="visible = !visible"
          >
            {{ visible ? 'Ocultar' : 'Mostrar' }}
          </button>
        </div>
        <p v-if="error" role="alert" class="mt-3 text-sm text-red-300">
          {{ error }}
        </p>
        <button
          type="submit"
          class="mt-5 min-h-12 w-full rounded-xl bg-amber-500 text-base font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 disabled:opacity-70"
          :disabled="enviando"
        >
          {{ enviando ? 'Verificando...' : 'Ingresar a Inspección' }}
        </button>
      </div>
    </form>
  </div>
</template>
