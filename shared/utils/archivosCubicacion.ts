import { MAX_IMAGEN_BYTES, MAX_IMAGENES, type MimeImagen } from '../types/cubicacion.ts'

export const MENSAJE_FORMATO_IMAGEN = 'Formato no permitido. Sube solo imágenes JPG, PNG o WebP de hasta 15 MB.'

export function motivoRechazoArchivo(
  archivo: { type: string, size: number },
  yaAceptadas: number,
): string | null {
  const tipo = archivo.type.toLowerCase()
  if (!mimeDeArchivo(tipo) && tipo !== 'image/heic') return MENSAJE_FORMATO_IMAGEN
  if (archivo.size > MAX_IMAGEN_BYTES) return MENSAJE_FORMATO_IMAGEN
  if (yaAceptadas >= MAX_IMAGENES) return 'Solo se admiten 4 imágenes.'
  return null
}

export function mimeDeArchivo(type: string): MimeImagen | null {
  if (type === 'image/jpeg' || type === 'image/jpg') return 'image/jpeg'
  if (type === 'image/png') return 'image/png'
  if (type === 'image/webp') return 'image/webp'
  return null
}
