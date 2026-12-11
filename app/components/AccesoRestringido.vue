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
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 text-slate-900">
    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.28),transparent_46%),radial-gradient(ellipse_at_bottom_right,rgba(6,182,212,0.26),transparent_42%)]" aria-hidden="true" />
    <form class="relative w-full max-w-md" @submit.prevent="enviar">
      <div class="mb-8 flex items-center gap-3">
        <div class="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/30" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-7 w-7" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" d="M5 21V4M10 21V4M15 21V4M19 21V4M5 8h14M5 13h14M5 18h14" />
          </svg>
        </div>
        <div>
          <p class="text-lg font-bold tracking-tight">
            Cubicador Pro
          </p>
          <p class="text-xs text-slate-500">
            Inspección Estructural · Chile
          </p>
        </div>
      </div>
      <div class="rounded-3xl border border-slate-200/70 bg-white/90 p-6 shadow-xl shadow-slate-200/50 backdrop-blur">
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
          Acceso restringido
        </p>
        <h1 class="mt-2 text-2xl font-extrabold tracking-tight">
          Clave de inspección
        </h1>
        <p class="mt-2 text-sm leading-6 text-slate-500">
          Esta herramienta es de uso interno. Ingresa la clave compartida del equipo.
        </p>
        <label class="mt-6 block text-sm font-semibold text-slate-700" for="clave-acceso">Clave</label>
        <div class="mt-2 flex gap-2">
          <input
            id="clave-acceso"
            v-model="clave"
            :type="visible ? 'text' : 'password'"
            autocomplete="current-password"
            class="min-h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-900 outline-none transition focus:bg-white focus:ring-2 focus:ring-emerald-400"
          >
          <button
            type="button"
            class="shrink-0 rounded-2xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:border-cyan-300 hover:text-cyan-700"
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
          class="mt-5 min-h-12 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-base font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-105 disabled:opacity-70"
          :disabled="enviando"
        >
          {{ enviando ? 'Verificando...' : 'Ingresar a Inspección' }}
        </button>
      </div>
    </form>
  </div>
</template>
