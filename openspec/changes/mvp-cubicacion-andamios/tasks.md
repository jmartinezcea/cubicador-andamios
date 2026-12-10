# Tasks

## 1. Base del proyecto

- [x] 1.1 Registrar `modules: ['@nuxtjs/tailwindcss']` en `nuxt.config.ts` y reemplazar `NuxtWelcome` en `app/app.vue` por un dashboard en español con título, zona de formulario y zona de resultado, en dos columnas desde el ancho de escritorio y una columna en móvil. Verificar que `npx nuxt prepare` termina en 0 y que `npm run dev` muestra ese shell sin la bienvenida de Nuxt.
- [x] 1.2 Crear `.env.example` y una sección del `README` con `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` (valor por defecto `deepseek/deepseek-v4.1-flash`). Verificar que ambos archivos nombran esas variables y que `git check-ignore -q .env` confirma que `.env` sigue ignorado.

## 2. Dominio compartido

- [x] 2.1 Crear `shared/types/cubicacion.ts` y `shared/utils/metricasCubicacion.ts` (peso de línea, peso total, costo entero en CLP o `null`, rechazo de cantidad negativa o no entera) y `scripts/verificar-cubicacion.ts` con los casos 12,5 m³ × 10 días × 800 = 100000, 15 días × 45000 = 675000, costo nulo si faltan días o tarifa, y 12 × 4,5 kg = 54 kg. Verificar que `node --experimental-strip-types scripts/verificar-cubicacion.ts` termina en 0.
- [x] 2.2 Crear `shared/utils/validarCubicacion.ts` con las guardas de solicitud y de respuesta, y ampliar el script: identificador vacío, quinta imagen, modelo fuera de la lista, medida no positiva, notas de más de 2000 caracteres, volumen neto mayor que el bruto, tipo de pieza fuera de catálogo, confianza inválida, y un objeto válido cuyos pesos de línea y peso total quedan reescritos por las funciones de métricas. Verificar que el mismo script termina en 0.

## 3. Cálculo

- [x] 3.1 Escribir `server/utils/promptCubicacion.ts` para estimar o validar dimensiones, listar interferencias o declarar que no hay, modular (multidireccional en vanos de 2,57 m o 3,07 m por 2,0 m), usar solo los siete tipos de pieza, aplicar las reglas de confianza y tratar los pesos unitarios como supuesto de estimación. Verificar que el archivo contiene `2.57`, `3.07`, `2.0`, los siete tipos y los niveles `Alto`, `Medio` y `Bajo`.
- [x] 3.2 Implementar `server/api/cubicar.post.ts` con la lista cerrada de modelos, `process.env.OPENROUTER_API_KEY`, respaldo `process.env.OPENROUTER_MODEL`, `baseURL` `https://openrouter.ai/api/v1`, `response_format: { type: "json_object" }`, solo data URLs de imagen, tope de 6 MB, guardas compartidas, métricas reescritas y error JSON sin cubicación parcial ni la clave. Verificar con el servidor en marcha que `POST /api/cubicar` con `{}` responde 400 con `error` y sin `volumenNetoM3`, y que el archivo de la ruta contiene `https://openrouter.ai/api/v1` y `json_object`.

## 4. Solicitud

- [x] 4.1 Montar `app/components/CubicarForm.vue` en el shell con identificador (hasta 120 caracteres), sistema obligatorio, dimensiones y arriendo opcionales, modo de tarifa `por m³/día` o `por día`, notas hasta 2000 caracteres y selector de modelo preseleccionado en `deepseek/deepseek-v4.1-flash` con `qwen/qwen4-35b-a3b` y `minimax/minimax-m3.1-flash`. Verificar en el navegador que un envío vacío no llama a `/api/cubicar` y señala identificador, sistema e imagen, y que un largo en cero se rechaza.
- [x] 4.2 Agregar la validación de archivo (JPEG, PNG o WebP, máximo 8 MB y 4 adjuntos) cubierta por el script, la compresión en canvas (lado mayor 1600 px, JPEG) y la carga por arrastre o selector con miniaturas quitables. Verificar que el script termina en 0 y, en el navegador, que una quinta imagen se rechaza conservando las cuatro anteriores y que un archivo que no es imagen se rechaza con el motivo.

## 5. Revisión

- [x] 5.1 Crear `app/data/ejemplosCubicacion.ts` con `Caldera Recuperadora - Nivel 3` (multidireccional, confianza `Medio`, interferencia de cañerías y costo) y `Evaporadores - Frente norte` (fachada, confianza `Alto` y costo), cada uno con una línea por tipo del catálogo, y comprobarlos en el script con la guarda de respuesta. Verificar que el script termina en 0.
- [x] 5.2 Crear `app/components/ResultadoCubicacion.vue` y mostrarlo con esos ejemplos más una copia de costo nulo: cuatro indicadores, análisis, interferencias, supuestos y confianza. Verificar en el navegador que el costo informado muestra pesos chilenos y que el costo nulo explica que falta tarifa o plazo.
- [x] 5.3 Hacer editable solo la cantidad entera, recalculando con `metricasCubicacion` y dejando igual volumen, superficie y costo. Verificar en el navegador que pasar una línea de 10 a 12 unidades de 4,5 kg muestra 54 kg en la línea y suma 9 kg al peso total sin cambiar los otros tres indicadores, y que una cantidad negativa conserva la anterior.
- [x] 5.4 Implementar `app/utils/exportarCsv.ts` (UTF-8 con BOM, separador `;`, coma decimal, cantidades vigentes) y la vista de impresión que oculta formulario, historial y acciones. Verificar que el CSV descargado tras la corrección del 5.3 contiene esa cantidad y `;`, y que con el medio de impresión activo el formulario queda oculto y siguen visibles indicadores y despiece.

## 6. Historial e integración

- [x] 6.1 Crear `app/composables/useHistorialCubicacion.ts` con la clave `cubicador-andamios:historial`, sembrar los dos ejemplos solo si la clave no existe, anteponer cada cálculo exitoso y guardar las cantidades corregidas. Verificar en el navegador que la primera visita lista ambos identificadores, que abrir `Evaporadores - Frente norte` no hace `POST /api/cubicar`, que al recargar se conserva una cantidad editada, y que una clave ya presente con arreglo vacío no se vuelve a sembrar.
- [x] 6.2 Conectar el envío del formulario al endpoint y mostrar el error sin reemplazar la cubicación abierta. Verificar en el navegador que una respuesta de error deja visible el caso abierto. Si `OPENROUTER_API_KEY` está definida, verificar además que un cálculo válido agrega una entrada al historial; si no lo está, dejar constancia de que el camino con modelo no se ejecutó.
- [x] 6.3 Recorrer el flujo en anchos de móvil y de escritorio. Verificar en el navegador que en móvil el formulario queda sobre el resultado y en escritorio permanecen en dos columnas, y que el caso de ejemplo, la edición del despiece y la exportación siguen funcionando en ambos.
