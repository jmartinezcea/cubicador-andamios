<script setup lang="ts">
defineProps<{ abierta: boolean }>()
const emit = defineEmits<{ cerrar: [] }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="abierta" class="no-imprimir fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-6 print:hidden" @click.self="emit('cerrar')">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-guia"
        class="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:rounded-2xl"
      >
        <header class="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Cubicador Online</p>
            <h2 id="titulo-guia" class="mt-1 text-lg font-extrabold tracking-tight text-slate-900">Guía de auditoría</h2>
          </div>
          <button type="button" class="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" @click="emit('cerrar')">
            Cerrar
          </button>
        </header>
        <div class="space-y-6 overflow-y-auto px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <section>
            <h3 class="text-sm font-bold text-slate-900">1. Cómo fotografiar para máxima precisión</h3>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              <li>Encuadra el andamio completo, desde la base hasta la coronación.</li>
              <li>Usa un ángulo ligeramente diagonal, de tres cuartos, para que se vean el largo y la profundidad.</li>
              <li>Prefiere luz pareja. Evita el contraluz fuerte y los recortes que dejan fuera la base o el último nivel.</li>
              <li>Puedes subir de 1 a 4 fotos. La primera es la que queda en la ficha.</li>
            </ul>
          </section>
          <section>
            <h3 class="text-sm font-bold text-slate-900">2. Cómo calibrar en terreno</h3>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              <li>Si la foto trae una referencia conocida, marca «Incluye referencia visual conocida»: tarjeta de andamio, cartel A4 o flexómetro abierto a 2,00 m en el primer cuerpo.</li>
              <li>Elige <span class="font-semibold">0,73 m</span> cuando el cuerpo es un pasillo o fachada de 2 bandejas.</li>
              <li>Elige <span class="font-semibold">1,09 m</span> para el cuerpo estándar de 3 bandejas, y <span class="font-semibold">1,40 m</span> cuando lleva 4 bandejas.</li>
              <li>Si mides con huincha o láser, ingresa el largo total y el alto total. Esas cotas reemplazan el volumen estimado y suben la certeza a 92 % o más.</li>
              <li>Si dejas los selectores en Automático, la foto define el módulo y el flujo sigue siendo subir y analizar.</li>
            </ul>
          </section>
          <section>
            <h3 class="text-sm font-bold text-slate-900">3. Diferencia entre m³ armados y m³ de fierro</h3>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              <li><span class="font-semibold">Volumen armado</span> es la envolvente: largo × ancho × alto. Sirve para arriendo y estado de pago.</li>
              <li><span class="font-semibold">Volumen de fierro estibado</span> es el espacio que ocupan las piezas apiladas. Sirve para camiones y bodega.</li>
              <li><span class="font-semibold">Acero macizo</span> es el peso total dividido por 7.850 kg/m³. Es el volumen del acero, no el bulto de carga.</li>
              <li>Los tres se recalculan si corriges vanos, niveles o la modulación.</li>
            </ul>
          </section>
          <section>
            <h3 class="text-sm font-bold text-slate-900">4. Checklist normativo NCh 2501 / NCh 998</h3>
            <p class="mt-2 text-sm leading-6 text-slate-700">
              Cuando la foto es un andamio, la auditoría visual revisa estos puntos y dice si se ven, no se ven o no se distinguen:
            </p>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              <li>Rodapiés perimetrales y doble baranda en los niveles de trabajo.</li>
              <li>Escalerilla de acceso integrada o segura.</li>
              <li>Apoyo en husillos con placa base o tablones de reparto.</li>
              <li>Tarjeta de autorización de uso, verde o roja, en el acceso.</li>
            </ul>
            <p class="mt-2 text-xs leading-5 text-slate-500">
              Es un apoyo visual de terreno. No reemplaza la inspección firmada ni un catálogo certificado de pesos.
            </p>
          </section>
        </div>
      </div>
    </div>
  </Teleport>
</template>
