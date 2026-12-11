import { claveAcceso, clavesCoinciden, crearTokenSesion, NOMBRE_COOKIE_SESION, opcionesCookie } from '../../utils/sesionAcceso'

export default defineEventHandler(async (event) => {
  const esperada = claveAcceso()
  if (!esperada) {
    setResponseStatus(event, 503, 'El acceso no está configurado.')
    return { error: 'El acceso no está configurado.' }
  }

  let clave = ''
  try {
    const cuerpo = await readBody(event)
    if (cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) && typeof (cuerpo as { clave?: unknown }).clave === 'string') {
      clave = (cuerpo as { clave: string }).clave
    }
  }
  catch {
    clave = ''
  }

  if (!clave || !clavesCoinciden(clave, esperada)) {
    setResponseStatus(event, 401)
    return { error: 'La clave no es válida.' }
  }

  const seguro = getRequestURL(event).protocol === 'https:'
  setCookie(event, NOMBRE_COOKIE_SESION, crearTokenSesion(), opcionesCookie(seguro))
  return { ok: true }
})
