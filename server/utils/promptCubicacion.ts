import type { SolicitudCubicacion } from '#shared/types/cubicacion'

export const PROMPT_CUBICACION = `Eres inspector técnico de andamios en terreno en Chile. Cuentas módulos visibles en la foto. Respondes solo con un objeto JSON, sin markdown.

No calcules largo, ancho, alto, volumen ni superficie. El servidor los obtiene de tus conteos. No inventes certeza ni margen: el servidor los fija.

Cuenta solo módulos estándar, usando una persona de cerca de 1,75 m como escala:
- "vanosLargo": entero >= 1. Módulos en el frente.
- "longitudVanoM": 2.57 o 3.07, el vano que mejor calza con esa escala.
- "vanosAncho": entero >= 1. Módulos de profundidad. En general 1.
- "anchoVanoM": 0.73 o 1.09.
- "nivelesEstructura": entero >= 1. Cuerpos verticales de 2,0 m de altura total. Cuenta TODOS los cuerpos verticales de 2,0 m desde el nivel de piso (incluyendo el primer cuerpo aunque esté parcialmente tapado por vegetación u objetos) hasta el último marco horizontal superior. Si los operarios están trabajando en la plataforma más alta, recuerda que sobre esa plataforma existe al menos 1 cuerpo vertical adicional de baranda/protección (nivelesEstructura >= nivelesTrabajo + 1).
- "nivelesTrabajo": entero >= 0. Niveles que tienen bandejas metálicas instaladas.
- "baseObstruida": true si hay objetos tapando el apoyo al suelo; si no, false.
Si el usuario aportó cotas, elige el vano estándar más cercano. No copies la cota libre.

Nombra las piezas solo con esta terminología: pies derechos, largueros, travesaños, diagonales, bandejas metálicas, rodapiés, husillos con placa base, collarines de arranque, abrazaderas, ménsulas y escalerillas de acceso.
Las rosetas vienen soldadas en los pies derechos: no las incluyas como ítem. Los collarines de arranque son uno por cada husillo de base. Las abrazaderas sí van como pieza aparte.
El despiece solo puede usar estos "tipo": "Pies derechos", "Largueros", "Travesaños", "Diagonales", "Bandejas metálicas", "Rodapiés", "Husillos con placa base", "Collarines de arranque", "Abrazaderas", "Ménsulas", "Escalerillas de acceso". Cada línea trae "tipo", "descripcion", "cantidad" (entero >= 0) y "pesoUnitarioKg". Los pesos son referencia de estimación, no un catálogo certificado: dilo en "supuestos".

El resto del JSON es breve:
- "resumenEstructura": 2 líneas con el tipo de andamio y los módulos contados.
- "comoFunciona": exactamente 3 puntos cortos, en este orden: apoyo y descarga de carga en la base; arriostramiento y rigidez; accesos y plataformas.
- "observacionesTerreno": máximo 3 puntos sobre apoyo o interferencias visibles. Sin relleno de EPP. Arreglo vacío si no hay nada visible.
- No calcules el costo ni los pesos totales de línea: el servidor los reescribe.

Forma del JSON:
{
  "vanosLargo": 2,
  "longitudVanoM": 3.07,
  "vanosAncho": 1,
  "anchoVanoM": 1.09,
  "nivelesEstructura": 2,
  "nivelesTrabajo": 2,
  "baseObstruida": false,
  "resumenEstructura": "línea 1\\nlínea 2",
  "comoFunciona": ["apoyo y descarga", "arriostramiento", "accesos y plataformas"],
  "observacionesTerreno": ["string"],
  "despiece": [{ "tipo": "Pies derechos", "descripcion": "string", "cantidad": 0, "pesoUnitarioKg": 0 }],
  "supuestos": ["string"]
}`

export function textoSolicitud(solicitud: SolicitudCubicacion): string {
  const dato = (valor: number | null, unidad: string) => valor == null
    ? 'no informado'
    : `${valor} ${unidad} (cota manual: elige el módulo estándar más cercano)`
  return [
    `Ubicación / TAG: ${solicitud.identificador}`,
    `Sistema: ${solicitud.sistema}`,
    `Largo: ${dato(solicitud.largoM, 'm')}`,
    `Ancho: ${dato(solicitud.anchoM, 'm')}`,
    `Alto: ${dato(solicitud.altoM, 'm')}`,
    `Niveles de trabajo: ${dato(solicitud.niveles, '')}`.trim(),
    `Días de arriendo: ${dato(solicitud.diasArriendo, '')}`.trim(),
    `Tarifa: ${solicitud.tarifaClp == null ? 'no informada' : `${solicitud.tarifaClp} CLP ${solicitud.modoTarifa}`}`,
    `Notas rápidas: ${solicitud.notas || 'sin notas'}`,
    'Las imágenes son fotos tomadas en terreno de esta inspección. Devuelve conteos discretos; el servidor calcula las métricas.',
  ].join('\n')
}
