# Design

## Context

El repositorio es el starter de Nuxt 4 (`app/app.vue` muestra `NuxtWelcome`). `package.json` ya declara `nuxt` ^4.7, `vue` 3, `openai` y `@nuxtjs/tailwindcss` ^6.14 (Tailwind 3). `nuxt.config.ts` no registra el módulo de Tailwind. No hay `server/`, ni componentes, ni specs previas. En Nuxt 4 el `srcDir` es `app/`: los componentes se autoimportan desde `app/components`, mientras `server/` sigue en la raíz. `.env` está ignorado y `.env.example` no.

Ver `proposal.md` para el motivo. El comportamiento está en las specs `solicitud-cubicacion`, `calculo-cubicacion` y `revision-cubicacion`.

## Goals / Non-Goals

**Goals:**

- Una sola pantalla que cumpla las tres specs, con el cálculo derivado (pesos y costo) hecho en código y no confiado al modelo.
- La credencial de OpenRouter solo en el servidor, con modelos restringidos a la lista de la spec.
- Dos casos de ejemplo utilizables sin red ni clave.

**Non-Goals:**

- Certificar pesos de catálogo Layher/Peri. Los pesos unitarios son supuestos de la estimación.
- Reintentos automáticos al modelo, cuentas, base de datos, PDF generado en servidor y librerías de hojas de cálculo.

## Decisions

### 1. Componentes en `app/components`, API en `server/api`

Los archivos pedidos quedan así, que es lo que Nuxt 4 realmente carga:

- `app/components/CubicarForm.vue`
- `app/components/ResultadoCubicacion.vue`
- `server/api/cubicar.post.ts`
- `app/app.vue` arma el dashboard y deja de montar `NuxtWelcome`

No se crea `components/` en la raíz: con `srcDir: app` esa carpeta no entra al autoimport. No se agregan páginas ni `NuxtPage`; la impresión usa la misma vista.

Alternativa descartada: forzar un directorio `components/` en la raíz con `dir`. Duplica la convención de Nuxt 4 sin cambiar lo que ve el usuario.

### 2. Tailwind por el módulo ya instalado

`nuxt.config.ts` registra `modules: ['@nuxtjs/tailwindcss']`. El módulo 6.14 declara compatibilidad con Nuxt >= 3 y arrastra Tailwind 3. La UI es un dashboard claro, en español, con grilla de dos columnas en escritorio (formulario y resultado) y una sola columna en móvil. Los indicadores van en cuatro tarjetas.

Alternativa descartada: migrar a Tailwind 4 con `@tailwindcss/vite`. Cambia el stack que ya está declarado y no aporta al flujo.

### 3. Contrato compartido y métricas calculadas en código

Tipos y funciones puras viven en `shared/`, importadas a propósito por cliente y servidor:

- `shared/types/cubicacion.ts`: solicitud, cubicación, línea de despiece, enums de sistema, tipo de pieza, confianza y modo de tarifa.
- `shared/utils/metricasCubicacion.ts`: peso de línea = cantidad × peso unitario; peso total = suma de líneas; costo según la spec (entero CLP, o `null` si faltan días o tarifa). Rechaza cantidad negativa o no entera.

El modelo propone geometría, análisis, interferencias, supuestos, confianza, cantidades y pesos unitarios. El servidor reescribe peso de línea, peso total y costo con esas funciones, y rechaza la salida si el volumen neto supera al bruto, si un tipo de pieza no está en el catálogo o si la confianza no es `Alto` | `Medio` | `Bajo`.

El cliente, al editar una cantidad, usa la misma función y no vuelve a llamar al modelo. Volumen, superficie y costo no se tocan.

Alternativa descartada: confiar en los totales que devuelva el modelo. No garantiza la fórmula de la spec.

### 4. OpenRouter con el SDK `openai` y JSON obligatorio

`server/api/cubicar.post.ts` crea el cliente con `baseURL: 'https://openrouter.ai/api/v1'` y `apiKey: process.env.OPENROUTER_API_KEY`. El modelo de la petición tiene que ser uno de los tres identificadores de la spec. Si el cuerpo no trae modelo, se usa `process.env.OPENROUTER_MODEL` y, si tampoco existe, `deepseek/deepseek-v4.1-flash`. Cualquier otro identificador responde 400.

La llamada usa `response_format: { type: 'json_object' }`. El mensaje de sistema es el prompt de ingeniería (en `server/utils/promptCubicacion.ts`). El mensaje de usuario lleva el texto de la solicitud y cada imagen como `image_url` con data URL. Cabeceras `HTTP-Referer` y `X-Title: Cubicador Andamios` identifican la app ante OpenRouter.

El prompt obliga a: leer la geometría; estimar dimensiones faltantes o validar las ingresadas; listar interferencias o declarar que no hay; modular (en multidireccional, vanos de 2,57 m o 3,07 m por 2,0 m de alto; en los otros sistemas, el módulo habitual de ese sistema, declarado en supuestos); devolver solo los siete tipos de pieza; fijar confianza `Bajo` si la geometría no se lee y `Alto` solo si imágenes y datos alcanzan para modular sin correcciones relevantes; tratar los pesos unitarios como referencia de estimación, no como catálogo certificado.

No hay segundo intento. Salida ilegible, clave ausente o rechazo del proveedor → error JSON `{ error: string }` y status 4xx/502, sin cubicación parcial y sin eco de la clave.

Alternativa descartada: agregar Zod. El contrato es cerrado y un guard manual basta.

### 5. Imágenes comprimidas en el cliente, tope en el servidor

El formulario acepta JPEG, PNG y WebP, como máximo 4, y rechaza en el acto un archivo que no sea de esos tipos o que supere 8 MB. Antes de enviar, un canvas reduce el lado mayor a 1600 px y codifica JPEG (~0,7). El servidor solo acepta data URLs `image/jpeg`, `image/png` o `image/webp`, rechaza URLs remotas y responde 413 si el cuerpo supera 6 MB.

Alternativa descartada: subir los originales. Cuatro fotos de 8 MB no caben en una petición multimodal razonable.

### 6. Historial, ejemplos, CSV e impresión en el cliente

`app/composables/useHistorialCubicacion.ts` usa la clave `cubicador-andamios:historial`. Si la clave no existe, escribe dos cubicaciones completas definidas en `app/data/ejemplosCubicacion.ts`:

- `Caldera Recuperadora - Nivel 3`, sistema multidireccional, confianza `Medio`, con interferencia de cañerías y costo informado.
- `Evaporadores - Frente norte`, sistema fachada, confianza `Alto`, con costo informado.

Cada ejemplo trae una línea por cada tipo del catálogo. Borrar entradas deja la clave presente: no se reponen solas. Borrar los datos del sitio (clave ausente) vuelve a sembrar los dos casos. Un cálculo exitoso se antepone al historial y guarda después las cantidades editadas de esa entrada.

El CSV se arma en el cliente (`app/utils/exportarCsv.ts`): UTF-8 con BOM, separador `;`, coma decimal, cantidades vigentes. La vista imprimible es la misma pantalla con `@media print` (oculta formulario, historial y acciones) disparada por `window.print()`.

Alternativa descartada: SheetJS o un PDF en el servidor. El CSV con `;` abre en Excel chileno y el navegador ya guarda la vista como PDF.

### 7. Validación de la solicitud antes de llamar al modelo

El servidor repite las reglas de la spec: identificador recortado de 1 a 120 caracteres, sistema del enum, 1 a 4 imágenes, notas de hasta 2000 caracteres, números opcionales estrictamente positivos, modo de tarifa `por m³/día` o `por día`. Lo que falle responde 400 con un mensaje en español y no llama a OpenRouter.

## Risks / Trade-offs

- [El modelo inventa geometría o pesos] → Confianza y supuestos son visibles; los pesos se etiquetan como estimación no certificada; el usuario corrige cantidades. Volumen, superficie y pesos unitarios siguen saliendo del modelo.
- [OpenRouter rechaza `json_object` o un modelo de la lista] → Error visible, la cubicación en pantalla se conserva, los ejemplos permiten demo igual.
- [Fotos comprimidas pierden cota fina de un plano] → 1600 px alcanza para una estimación; el límite de 8 MB y el rechazo de HEIC quedan dichos en el formulario.
- [El historial cabe en `localStorage` (~5 MB) si se guardaran las fotos] → El historial guarda la cubicación, no las imágenes.
- [`@nuxtjs/tailwindcss` 6 fue pensado junto a Nuxt 3] → Ya está en el árbol y declara `nuxt >= 3`. Si el módulo no arranca en Nuxt 4.7, el arreglo es de configuración del módulo, no un cambio de spec.

## Migration Plan

1. Agregar `.env.example` con `OPENROUTER_API_KEY=` y `OPENROUTER_MODEL=deepseek/deepseek-v4.1-flash`. No commitear `.env`.
2. Registrar Tailwind y reemplazar la bienvenida por el dashboard.
3. Si el módulo de Tailwind no carga, revertir `nuxt.config.ts` y los componentes nuevos; no hay datos de servidor que migrar.
4. El historial de quien ya hubiera usado otro origen de `localStorage` no existe: la primera visita solo siembra los dos ejemplos.

## Open Questions

Ninguna. Las decisiones de arriba cierran fórmula de costo, exportación, ruta de componentes y política de reintento sin cambiar las specs.
