# Spec Delta

## Purpose

Convierte una solicitud de cubicación, con sus imágenes, en métricas de volumen, superficie, peso y costo, más un despiece y los supuestos que sostienen el cálculo.

## ADDED Requirements

### Requirement: Cálculo a partir de la solicitud
El sistema SHALL calcular una cubicación solo con el identificador, el sistema, las imágenes aceptadas, las dimensiones y el arriendo informados, las notas y el modelo elegido en la solicitud.

#### Scenario: Solicitud completa enviada
- **WHEN** el usuario envía una solicitud válida
- **THEN** el cálculo usa ese identificador, ese sistema, esas imágenes, esos datos opcionales, esas notas y ese modelo

### Requirement: Estimación o validación de dimensiones
Si faltan largo, ancho o alto, el sistema SHALL estimarlos desde las imágenes. Si vienen informados, el sistema SHALL contrastarlos con la geometría visible y declarar si los adopta o los corrige.

#### Scenario: Alto ausente
- **WHEN** la solicitud no trae alto y las imágenes muestran el equipo
- **THEN** la respuesta trae un alto estimado y un supuesto que lo declara

#### Scenario: Dimensión corregida
- **WHEN** una dimensión ingresada contradice la geometría visible
- **THEN** la respuesta indica el valor usado y lo incluye en los supuestos

### Requirement: Modulación en vanos
El sistema SHALL modular el andamio en vanos del sistema elegido. En `Multidireccional (Layher/Peri)` los vanos de referencia SHALL ser 2,57 m o 3,07 m de luz y 2,0 m de altura de nivel.

#### Scenario: Vano multidireccional
- **WHEN** el sistema de la solicitud es `Multidireccional (Layher/Peri)`
- **THEN** los supuestos describen la modulación en vanos de 2,57 m o 3,07 m por 2,0 m de alto

### Requirement: Interferencias detectadas
El sistema SHALL informar las interferencias visibles, incluidas cañerías, equipos y desniveles, o SHALL declarar que no detectó ninguna.

#### Scenario: Cañería visible
- **WHEN** las imágenes o las notas muestran una cañería que interfiere con el andamio
- **THEN** la respuesta la lista como interferencia

#### Scenario: Sin interferencias
- **WHEN** no hay interferencias visibles ni descritas
- **THEN** la respuesta declara que no detectó interferencias

### Requirement: Métricas de cubicación
El sistema SHALL devolver volumen bruto en m³, volumen neto en m³, superficie de plataformas en m² y peso total estimado en kg. El volumen neto SHALL ser menor o igual que el volumen bruto.

#### Scenario: Métricas numéricas
- **WHEN** el cálculo termina con éxito
- **THEN** la respuesta incluye las cuatro métricas como números mayores o iguales a cero, con el volumen neto menor o igual al bruto

### Requirement: Costo de arriendo
Si la tarifa es `por m³/día` y hay tarifa y días, el costo SHALL ser el volumen neto multiplicado por los días y por la tarifa. Si la tarifa es `por día`, el costo SHALL ser los días multiplicados por la tarifa. El costo SHALL expresarse como entero en pesos chilenos. Si faltan tarifa o días, el costo SHALL venir nulo.

#### Scenario: Tarifa por volumen
- **WHEN** el volumen neto es 12,5 m³, los días son 10 y la tarifa es 800 pesos por m³/día
- **THEN** el costo es 100000 pesos chilenos

#### Scenario: Tarifa por día
- **WHEN** los días son 15 y la tarifa es 45000 pesos por día
- **THEN** el costo es 675000 pesos chilenos

#### Scenario: Sin tarifa
- **WHEN** la solicitud no trae tarifa o no trae días
- **THEN** el costo viene nulo y los supuestos indican que no se pudo cotizar el arriendo

### Requirement: Despiece
El sistema SHALL devolver un despiece cuyas líneas usen solo estos tipos: Verticales, Horizontales, Diagonales, Plataformas metálicas, Rodapiés, Bases regulables y Rosetas/Abrazaderas. Cada línea SHALL traer cantidad, peso unitario en kg y peso total de línea en kg, igual a cantidad por peso unitario.

#### Scenario: Línea de plataformas
- **WHEN** el cálculo incluye plataformas metálicas
- **THEN** esa línea trae el tipo `Plataformas metálicas`, una cantidad entera mayor o igual a cero, un peso unitario y un peso de línea igual al producto

#### Scenario: Tipo fuera de catálogo
- **WHEN** el cálculo produciría una pieza cuyo tipo no está en el catálogo
- **THEN** el sistema no entrega esa salida como cubicación válida

### Requirement: Supuestos y confianza
El sistema SHALL incluir los supuestos técnicos aplicados y un nivel de confianza `Alto`, `Medio` o `Bajo`. La confianza SHALL ser `Bajo` cuando las imágenes no permitan leer la geometría. La confianza SHALL ser `Alto` solo cuando las imágenes y los datos permitan modular sin correcciones relevantes.

#### Scenario: Fotos claras y datos coherentes
- **WHEN** las imágenes muestran con claridad el equipo y las dimensiones informadas coinciden con lo visible
- **THEN** la confianza es `Alto` y los supuestos citan esa coincidencia

#### Scenario: Fotos insuficientes
- **WHEN** las imágenes no permiten distinguir la geometría del equipo
- **THEN** la confianza es `Bajo` y los supuestos explican esa limitación

### Requirement: Salida estricta o error
El sistema SHALL entregar la cubicación como un único objeto con métricas, análisis, interferencias, despiece, supuestos y confianza. Si no puede producirlo, SHALL devolver un error comprensible y SHALL NOT presentar datos parciales como cubicación.

#### Scenario: Cálculo exitoso
- **WHEN** el modelo devuelve un objeto que cumple el contrato
- **THEN** el sistema entrega ese objeto como resultado

#### Scenario: Salida inutilizable
- **WHEN** el modelo no devuelve un objeto que cumple el contrato
- **THEN** el sistema responde con error y no entrega una cubicación

#### Scenario: Proveedor no disponible
- **WHEN** la credencial del proveedor falta o el proveedor rechaza el cálculo
- **THEN** el sistema responde con error y no revela la credencial
