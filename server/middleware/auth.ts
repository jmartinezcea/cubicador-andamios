import { NOMBRE_COOKIE_SESION, tokenSesionValido } from '../utils/sesionAcceso'

export default defineEventHandler((event) => {
  const ruta = getRequestURL(event).pathname
  if (ruta !== '/api/cubicar') return
  if (tokenSesionValido(getCookie(event, NOMBRE_COOKIE_SESION))) return
  throw createError({
    statusCode: 401,
    statusMessage: 'Acceso restringido.',
    data: { error: 'Acceso restringido.' },
  })
})
