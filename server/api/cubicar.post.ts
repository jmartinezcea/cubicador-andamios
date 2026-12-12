import OpenAI, { APIConnectionError, APIConnectionTimeoutError } from 'openai'
import { MAX_BASE64_IMAGEN, MAX_CUERPO_BYTES, MAX_IMAGENES, MODELO_POR_DEFECTO, MODELOS } from '#shared/types/cubicacion'
import { generarDespieceDeterminista } from '#shared/utils/despieceDeterminista'
import { pesoTotalKg } from '#shared/utils/metricasCubicacion'
import { cubicacionConConteo } from '#shared/utils/recalcularCubicacion'
import { normalizarRespuestaModelo, validarSolicitud } from '#shared/utils/validarCubicacion'
import { PROMPT_CUBICACION, textoSolicitud } from '../utils/promptCubicacion'

export default defineEventHandler(async (event) => {
  const largo = Number(getRequestHeader(event, 'content-length') || 0)
  if (largo > MAX_CUERPO_BYTES) {
    return errorJson(event, 413, 'La solicitud supera 50 MB.')
  }

  let cuerpo: Record<string, unknown>
  try {
    const leido = await readBody(event)
    if (!leido || typeof leido !== 'object' || Array.isArray(leido)) {
      return errorJson(event, 400, 'La solicitud no es válida.')
    }
    cuerpo = { ...(leido as Record<string, unknown>) }
  }
  catch {
    return errorJson(event, 400, 'La solicitud no es válida.')
  }

  if (JSON.stringify(cuerpo).length > MAX_CUERPO_BYTES) {
    return errorJson(event, 413, 'La solicitud supera 50 MB.')
  }

  const errorImagenes = validarImagenesEntrada(cuerpo.imagenes ?? cuerpo.images)
  if (errorImagenes) return errorJson(event, 400, errorImagenes)

  if (typeof cuerpo.modelo !== 'string' || !cuerpo.modelo.trim()) {
    cuerpo.modelo = process.env.OPENROUTER_MODEL?.trim() || MODELO_POR_DEFECTO
  }

  const solicitud = validarSolicitud(cuerpo)
  if (!solicitud.ok) return errorJson(event, 400, solicitud.error)

  const clave = process.env.OPENROUTER_API_KEY
  if (!clave) return errorJson(event, 502, 'Falta la credencial del proveedor de cálculo.')

  if (!(MODELOS as readonly string[]).includes(solicitud.valor.modelo)) {
    return errorJson(event, 400, 'El modelo no está en la lista permitida.')
  }

  try {
    const cliente = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: clave,
      timeout: 42000,
      maxRetries: 0,
      defaultHeaders: {
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Cubicador Andamios',
      },
    })

    const completado = await cliente.chat.completions.create({
      model: solicitud.valor.modelo,
      temperature: 0,
      seed: 42,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: PROMPT_CUBICACION },
        {
          role: 'user',
          content: [
            { type: 'text', text: textoSolicitud(solicitud.valor) },
            ...solicitud.valor.imagenes.map(imagen => ({
              type: 'image_url' as const,
              image_url: { url: imagen.dataUrl },
            })),
          ],
        },
      ],
    })

    const texto = completado.choices[0]?.message?.content
    if (!texto) return errorJson(event, 502, 'Error de conexión con IA: la respuesta llegó vacía.')

    let crudo: unknown
    try {
      crudo = JSON.parse(texto.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
    }
    catch {
      return errorJson(event, 502, 'La salida del cálculo no es JSON utilizable.')
    }

    const cubicacion = normalizarRespuestaModelo(crudo, solicitud.valor)
    if (!cubicacion.ok) return errorJson(event, 502, cubicacion.error)
    if (!cubicacion.valor.esAndamio) {
      return {
        ...cubicacion.valor,
        despiece: [],
        pesoTotalKg: 0,
        volumenNetoM3: 0,
        superficiePlataformasM2: 0,
        imagenPrincipal: solicitud.valor.imagenes[0]?.dataUrl ?? null,
      }
    }
    const calibrada = cubicacionConConteo(cubicacion.valor, cubicacion.valor.conteo)
    const despiece = generarDespieceDeterminista(calibrada.conteo)
    return {
      ...calibrada,
      despiece,
      pesoTotalKg: pesoTotalKg(despiece),
      imagenPrincipal: solicitud.valor.imagenes[0]?.dataUrl ?? null,
    }
  }
  catch (error) {
    if (error instanceof APIConnectionTimeoutError || error instanceof APIConnectionError) {
      return errorJson(event, 504, 'La conexión tardó demasiado o se interrumpió la señal. Revisa tu red e intenta nuevamente.')
    }
    const motivo = mensajeProveedor(error, clave)
    console.error('Fallo de cubicación', motivo)
    return errorJson(event, 502, motivo)
  }
})

const PREFIJO_IMAGEN = /^data:image\/(?:jpeg|jpg|png|webp|heic);base64,/i

function validarImagenesEntrada(imagenes: unknown): string | null {
  if (!Array.isArray(imagenes) || imagenes.length < 1 || imagenes.length > MAX_IMAGENES) {
    return 'Debes enviar entre 1 y 4 imágenes.'
  }
  for (const imagen of imagenes) {
    const dataUrl = typeof imagen === 'string'
      ? imagen.trim()
      : imagen && typeof imagen === 'object' && typeof (imagen as { dataUrl?: unknown }).dataUrl === 'string'
        ? (imagen as { dataUrl: string }).dataUrl.trim()
        : ''
    if (!PREFIJO_IMAGEN.test(dataUrl)) {
      return 'Cada imagen debe ser un data URL JPEG, JPG, PNG o WebP en base64.'
    }
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
    if (base64.length > MAX_BASE64_IMAGEN) {
      return 'Imagen demasiado pesada. Cada foto debe pesar como máximo 12 MB.'
    }
  }
  return null
}

function mensajeProveedor(error: unknown, clave: string): string {
  const bruto = error instanceof Error ? error.message : ''
  const texto = bruto.replaceAll(clave, '').replace(/sk-or-[a-z0-9_-]+/gi, '').trim()
  if (!texto || /api[_ ]?key/i.test(bruto)) return 'Error de conexión con IA.'
  return `Error de conexión con IA: ${texto}`.slice(0, 280)
}

function errorJson(event: Parameters<typeof setResponseStatus>[0], status: number, message: string) {
  setResponseStatus(event, status, message)
  return { message, error: message }
}
