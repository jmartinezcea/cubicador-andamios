# Proposal

## Why

En plantas industriales el estimador cubica andamios a mano a partir de fotos de terreno, planos y croquis, y el volumen, el peso y el costo de arriendo quedan atados a la experiencia de quien mira las imágenes. Hace falta un MVP que convierta esa entrada multimodal en un despiece revisable y un estado de pago, listo para demostrar el flujo en una sola pantalla.

## What Changes

- Una interfaz única tipo dashboard industrial, en español y en pesos chilenos, que reemplaza la pantalla de bienvenida de Nuxt.
- Formulario de solicitud con TAG o área, sistema de andamio, dimensiones y plazo de arriendo opcionales, tarifa referencial, de 1 a 4 imágenes y notas de terreno.
- Selector de modelo de lenguaje con valor por defecto `deepseek/deepseek-v4.1-flash` y las alternativas `qwen/qwen4-35b-a3b` y `minimax/minimax-m3.1-flash`.
- Endpoint que analiza texto e imágenes y devuelve un JSON de cubicación validado: geometría, interferencias, métricas, despiece, supuestos y nivel de confianza.
- Panel de resultados con indicadores, análisis técnico, despiece editable en línea (el peso se recalcula al cambiar cantidades) y exportación.
- Historial local en el navegador, con dos casos de ejemplo precargados para demo sin llamar al modelo.
- Queda fuera de este cambio: cuentas de usuario, persistencia en servidor, certificación estructural, catálogo vivo de proveedores, visor 3D e integración con ERP.

## Capabilities

### New Capabilities

- `solicitud-cubicacion`: captura de la solicitud multimodal (identificación, sistema, dimensiones, tarifa, imágenes y notas) y elección del modelo.
- `calculo-cubicacion`: análisis de ingeniería sobre la solicitud y respuesta JSON estricta con métricas, despiece, supuestos y confianza.
- `revision-cubicacion`: lectura de indicadores y análisis, corrección manual del despiece, exportación del resumen y historial local con casos de ejemplo.

### Modified Capabilities

Ninguna. El inventario de specs del proyecto está vacío.

## Impact

- Código de aplicación hoy limitado al starter: `app/app.vue` muestra `NuxtWelcome` y `nuxt.config.ts` no registra Tailwind, aunque `@nuxtjs/tailwindcss`, `nuxt` 4 y `openai` ya están en `package.json`.
- Superficies nuevas: `components/CubicarForm.vue`, `components/ResultadoCubicacion.vue` y `server/api/cubicar.post.ts`, más tipos compartidos y el armado de la página.
- Runtime: `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` solo en el servidor. La clave no viaja al cliente.
- Cliente: `localStorage` para el historial. La exportación del MVP es un CSV compatible con Excel y una vista imprimible que el navegador guarda como PDF; no se agregan librerías de hojas de cálculo ni de PDF.
- El costo de arriendo se calcula con la tarifa y el plazo (por m³/día sobre el volumen neto, o por día). Corregir cantidades del despiece actualiza pesos, no el volumen, la superficie ni el costo.
