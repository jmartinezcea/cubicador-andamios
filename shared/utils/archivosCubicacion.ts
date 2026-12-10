import { MAX_IMAGEN_BYTES, MAX_IMAGENES, type MimeImagen } from '../types/cubicacion.ts'

export function motivoRechazoArchivo(
  archivo: { type: string, size: number },
  yaAceptadas: number,
): string | null {
  if (!mimeDeArchivo(archivo.type)) return 'El archivo no es JPEG, PNG ni WebP.'
  if (archivo.size > MAX_IMAGEN_BYTES) return 'La imagen supera 8 MB.'
  if (yaAceptadas >= MAX_IMAGENES) return 'Solo se admiten 4 imágenes.'
  return null
}

export function mimeDeArchivo(type: string): MimeImagen | null {
  if (type === 'image/jpeg' || type === 'image/jpg') return 'image/jpeg'
  if (type === 'image/png') return 'image/png'
  if (type === 'image/webp') return 'image/webp'
  return null
}
