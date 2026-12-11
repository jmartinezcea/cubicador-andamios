import { NOMBRE_COOKIE_SESION, tokenSesionValido } from '../../utils/sesionAcceso'

export default defineEventHandler((event) => {
  if (!tokenSesionValido(getCookie(event, NOMBRE_COOKIE_SESION))) {
    setResponseStatus(event, 401)
    return { error: 'Acceso restringido.' }
  }
  return { ok: true }
})
