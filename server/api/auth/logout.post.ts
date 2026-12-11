import { NOMBRE_COOKIE_SESION, opcionesCookie } from '../../utils/sesionAcceso'

export default defineEventHandler((event) => {
  const seguro = getRequestURL(event).protocol === 'https:'
  deleteCookie(event, NOMBRE_COOKIE_SESION, opcionesCookie(seguro))
  return { ok: true }
})
