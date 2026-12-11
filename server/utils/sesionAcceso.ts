import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const NOMBRE_COOKIE_SESION = 'cubicador_session'
export const DURACION_SESION_SEG = 60 * 60 * 24 * 7

export const CLAVE_ACCESO_POR_DEFECTO = 'MISTRAL'

export function claveAcceso(): string {
  return process.env.APP_ACCESS_CODE?.trim() || CLAVE_ACCESO_POR_DEFECTO
}

export function clavesCoinciden(ingresada: string, esperada: string): boolean {
  const normalizar = (valor: string) => valor.trim().toUpperCase()
  const a = createHash('sha256').update(normalizar(ingresada)).digest()
  const b = createHash('sha256').update(normalizar(esperada)).digest()
  return timingSafeEqual(a, b)
}

function firmar(payload: string): string {
  const clave = claveAcceso()
  if (!clave) return ''
  return createHmac('sha256', clave).update(payload).digest('base64url')
}

export function crearTokenSesion(): string {
  const exp = Date.now() + DURACION_SESION_SEG * 1000
  const payload = Buffer.from(JSON.stringify({ exp }), 'utf8').toString('base64url')
  return `${payload}.${firmar(payload)}`
}

export function tokenSesionValido(token: string | undefined): boolean {
  if (!token || !claveAcceso()) return false
  const punto = token.lastIndexOf('.')
  if (punto <= 0) return false
  const payload = token.slice(0, punto)
  const firma = token.slice(punto + 1)
  const esperada = firmar(payload)
  const a = Buffer.from(firma)
  const b = Buffer.from(esperada)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  try {
    const datos = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: unknown }
    return typeof datos.exp === 'number' && datos.exp > Date.now()
  }
  catch {
    return false
  }
}

export function opcionesCookie(seguro: boolean) {
  return {
    httpOnly: true as const,
    secure: seguro,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: DURACION_SESION_SEG,
  }
}
