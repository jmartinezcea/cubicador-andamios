# Spec Delta

## Purpose

Permite revisar la cubicación, corregir cantidades del despiece, exportar el resumen y retomar casos guardados en el navegador, incluidos dos ejemplos de demo.

## ADDED Requirements

### Requirement: Indicadores de la cubicación
El sistema SHALL mostrar volumen neto en m³, superficie de plataformas en m², peso total en kg y costo estimado en pesos chilenos. Si el costo es nulo, SHALL mostrar que falta tarifa o plazo en lugar de un monto.

#### Scenario: Resultado con costo
- **WHEN** se muestra una cubicación con costo informado
- **THEN** los cuatro indicadores aparecen con sus unidades

#### Scenario: Resultado sin costo
- **WHEN** se muestra una cubicación con costo nulo
- **THEN** el indicador de costo explica que falta tarifa o plazo

### Requirement: Análisis técnico visible
El sistema SHALL mostrar el análisis de lo observado, las interferencias detectadas, los supuestos técnicos y el nivel de confianza.

#### Scenario: Revisión del análisis
- **WHEN** se muestra una cubicación
- **THEN** el usuario ve el análisis, las interferencias, los supuestos y la confianza `Alto`, `Medio` o `Bajo`

### Requirement: Despiece editable
El sistema SHALL mostrar el despiece en una tabla y SHALL permitir corregir la cantidad de cada línea. Al cambiar una cantidad, SHALL recalcular de inmediato el peso de esa línea y el peso total como la suma de cantidad por peso unitario. Volumen neto, superficie y costo SHALL permanecer iguales.

#### Scenario: Corrección de cantidad
- **WHEN** el usuario cambia la cantidad de una línea de 10 a 12 y el peso unitario es 4,5 kg
- **THEN** el peso de esa línea pasa a 54 kg y el peso total suma el mismo incremento, sin cambiar volumen, superficie ni costo

#### Scenario: Cantidad cero
- **WHEN** el usuario fija la cantidad de una línea en 0
- **THEN** el peso de esa línea pasa a 0 y deja de sumar al peso total

#### Scenario: Cantidad inválida
- **WHEN** el usuario ingresa una cantidad negativa o no entera
- **THEN** el sistema conserva la cantidad anterior

### Requirement: El error no borra la revisión
Si un cálculo falla, el sistema SHALL mostrar el error y SHALL conservar la cubicación que ya estaba en pantalla.

#### Scenario: Fallo con un resultado abierto
- **WHEN** hay una cubicación visible y un cálculo nuevo falla
- **THEN** el error queda visible y la cubicación anterior sigue en pantalla

### Requirement: Exportación del resumen
El sistema SHALL descargar un CSV del resumen vigente y SHALL ofrecer una vista imprimible del mismo resumen para guardarla como PDF desde el navegador. Ambos SHALL usar el identificador, el sistema, las métricas, la confianza, los supuestos y el despiece con las cantidades ya corregidas. El CSV SHALL usar codificación UTF-8 con BOM, separador `;` y coma decimal.

#### Scenario: CSV tras una corrección
- **WHEN** el usuario corrige cantidades y exporta el CSV
- **THEN** el archivo descargado trae esas cantidades y los pesos recalculados

#### Scenario: Vista imprimible
- **WHEN** el usuario abre la vista imprimible
- **THEN** ve identificador, indicadores, análisis, supuestos y despiece vigentes, listos para imprimir

### Requirement: Historial local
El sistema SHALL guardar en el navegador cada cálculo exitoso y las correcciones de cantidades de esa entrada. Reabrir una entrada SHALL restaurar sus indicadores, análisis y despiece corregido. El historial SHALL permanecer en ese navegador al recargar la página.

#### Scenario: Reapertura
- **WHEN** el usuario abre una entrada guardada después de recargar la página
- **THEN** el panel muestra esa cubicación, incluidas las cantidades corregidas

#### Scenario: Otro navegador
- **WHEN** el usuario abre la aplicación en un navegador sin ese historial
- **THEN** no aparecen las entradas guardadas en el otro navegador

### Requirement: Casos de ejemplo
En un navegador sin historial, el sistema SHALL mostrar dos casos precargados, distinguibles por los identificadores `Caldera Recuperadora - Nivel 3` y `Evaporadores - Frente norte`. Cada caso SHALL incluir sistema, métricas, análisis, interferencias, supuestos, confianza y despiece. Abrir un caso SHALL NOT solicitar un cálculo nuevo.

#### Scenario: Primera visita
- **WHEN** el usuario abre la aplicación por primera vez en ese navegador
- **THEN** el historial ofrece `Caldera Recuperadora - Nivel 3` y `Evaporadores - Frente norte`

#### Scenario: Demo sin cálculo
- **WHEN** el usuario abre `Evaporadores - Frente norte`
- **THEN** el panel muestra ese caso completo y no parte un cálculo
