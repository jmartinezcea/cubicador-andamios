import OpenAI from 'openai'
import { MAX_CUERPO_BYTES, MODELO_POR_DEFECTO, MODELOS } from '#shared/types/cubicacion'
import { generarDespieceDeterminista } from '#shared/utils/despieceDeterminista'
import { pesoTotalKg } from '#shared/utils/metricasCubicacion'
import { normalizarRespuestaModelo, validarSolicitud } from '#shared/utils/validarCubicacion'
import { PROMPT_CUBICACION, textoSolicitud } from '../utils/promptCubicacion'

const MENSAJE_PROVEEDOR = 'No se pudo completar el cálculo.'

export default defineEventHandler(async (event) => {
  const largo = Number(getRequestHeader(event, 'content-length') || 0)
  if (largo > MAX_CUERPO_BYTES) {
    return errorJson(event, 413, 'La solicitud supera 6 MB.')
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
    return errorJson(event, 413, 'La solicitud supera 6 MB.')
  }

  if (typeof cuerpo.modelo !== 'string' || !cuerpo.modelo.trim()) {
    cuerpo.modelo = process.env.OPENROUTER_MODEL || MODELO_POR_DEFECTO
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
    if (!texto) return errorJson(event, 502, MENSAJE_PROVEEDOR)

    let crudo: unknown
    try {
      crudo = JSON.parse(texto.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
    }
    catch {
      return errorJson(event, 502, 'La salida del cálculo no es JSON utilizable.')
    }

    const cubicacion = normalizarRespuestaModelo(crudo, solicitud.valor)
    if (!cubicacion.ok) return errorJson(event, 502, cubicacion.error)
    const despiece = generarDespieceDeterminista(cubicacion.valor.conteo)
    return {
      ...cubicacion.valor,
      despiece,
      pesoTotalKg: pesoTotalKg(despiece),
      imagenPrincipal: solicitud.valor.imagenes[0]?.dataUrl ?? null,
    }
  }
  catch (error) {
    console.error('Fallo de cubicación', error instanceof Error ? error.name : 'Error')
    return errorJson(event, 502, mensajeSinClave(error, clave))
  }
})

function mensajeSinClave(error: unknown, clave: string): string {
  const texto = error instanceof Error ? error.message : ''
  if (texto.includes(clave) || /api[_ ]?key/i.test(texto)) return MENSAJE_PROVEEDOR
  return MENSAJE_PROVEEDOR
}

function errorJson(event: Parameters<typeof setResponseStatus>[0], status: number, error: string) {
  setResponseStatus(event, status)
  return { error }
}
