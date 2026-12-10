# Spec Delta

## Purpose

Permite armar una solicitud de cubicación de andamio con identificación del equipo, sistema, datos de arriendo, imágenes de terreno y el modelo que hará el cálculo.

## ADDED Requirements

### Requirement: Identificador del equipo o área
El sistema SHALL exigir un identificador no vacío, de hasta 120 caracteres, para el equipo o área a cubicar.

#### Scenario: Identificador válido
- **WHEN** el usuario escribe `Caldera Recuperadora - Nivel 3`
- **THEN** la solicitud guarda ese texto como identificador

#### Scenario: Identificador vacío
- **WHEN** el usuario intenta calcular con el identificador en blanco o solo con espacios
- **THEN** el sistema no envía la solicitud y señala el identificador como pendiente

### Requirement: Sistema de andamio
El sistema SHALL obligar a elegir un sistema entre `Multidireccional (Layher/Peri)`, `Fachada`, `Torre Móvil` y `Voladizo / Colgante`.

#### Scenario: Sistema elegido
- **WHEN** el usuario elige `Torre Móvil`
- **THEN** la solicitud queda asociada solo a ese sistema

#### Scenario: Sistema sin elegir
- **WHEN** el usuario intenta calcular sin sistema
- **THEN** el sistema no envía la solicitud y señala el sistema como pendiente

### Requirement: Dimensiones y arriendo opcionales
El sistema SHALL aceptar como opcionales el largo, el ancho y el alto en metros, el número de niveles de trabajo, los días estimados de arriendo y una tarifa referencial en pesos chilenos. La tarifa SHALL indicar si es `por m³/día` o `por día`.

#### Scenario: Solicitud solo con fotos y sistema
- **WHEN** el usuario completa identificador, sistema e imágenes y deja vacíos dimensiones, días y tarifa
- **THEN** el sistema permite enviar la solicitud

#### Scenario: Medida inválida
- **WHEN** el usuario ingresa un largo, ancho, alto, número de niveles, días o tarifa menor o igual a cero
- **THEN** el sistema no envía la solicitud y señala ese campo

### Requirement: Imágenes de terreno
El sistema SHALL aceptar de 1 a 4 imágenes JPEG, PNG o WebP por arrastre o por selector múltiple, y SHALL exigir al menos una para un cálculo nuevo.

#### Scenario: Carga múltiple
- **WHEN** el usuario selecciona o suelta entre 1 y 4 imágenes JPEG, PNG o WebP
- **THEN** el sistema las muestra como adjuntos y permite quitar cada una antes de calcular

#### Scenario: Quinta imagen
- **WHEN** el usuario intenta agregar una imagen que dejaría más de 4 adjuntos
- **THEN** el sistema rechaza ese archivo y conserva los adjuntos ya aceptados

#### Scenario: Archivo no admitido
- **WHEN** el usuario adjunta un archivo que no es JPEG, PNG ni WebP, o una imagen de más de 8 MB
- **THEN** el sistema rechaza ese archivo e indica el motivo

#### Scenario: Cálculo sin imágenes
- **WHEN** el usuario intenta calcular sin ninguna imagen aceptada
- **THEN** el sistema no envía la solicitud y pide al menos una imagen

### Requirement: Notas técnicas de terreno
El sistema SHALL aceptar un texto opcional de notas de terreno, de hasta 2000 caracteres, para interferencias, cañerías y carga requerida.

#### Scenario: Notas informadas
- **WHEN** el usuario describe cañerías y una carga requerida
- **THEN** la solicitud incluye ese texto

#### Scenario: Sin notas
- **WHEN** el usuario deja las notas vacías
- **THEN** el sistema permite enviar la solicitud

### Requirement: Selector de modelo
El sistema SHALL ofrecer `deepseek/deepseek-v4.1-flash`, `qwen/qwen4-35b-a3b` y `minimax/minimax-m3.1-flash`, y SHALL preseleccionar `deepseek/deepseek-v4.1-flash`.

#### Scenario: Modelo inicial
- **WHEN** el usuario abre el formulario por primera vez
- **THEN** el modelo seleccionado es `deepseek/deepseek-v4.1-flash`

#### Scenario: Modelo alternativo
- **WHEN** el usuario elige `minimax/minimax-m3.1-flash` y calcula
- **THEN** la solicitud de cálculo nombra ese modelo
