import type { ImagenSolicitud } from '#shared/types/cubicacion'

export const LADO_MAXIMO_IMAGEN = 1400
export const CALIDAD_JPEG = 0.85

export async function comprimirImagen(
  archivo: File,
  ladoMaximo = LADO_MAXIMO_IMAGEN,
  calidad = CALIDAD_JPEG,
): Promise<ImagenSolicitud> {
  const bitmap = await createImageBitmap(archivo)
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height))
  const ancho = Math.max(1, Math.round(bitmap.width * escala))
  const alto = Math.max(1, Math.round(bitmap.height * escala))
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const contexto = canvas.getContext('2d')
  if (!contexto) {
    bitmap.close()
    throw new Error('No se pudo preparar la imagen.')
  }
  contexto.drawImage(bitmap, 0, 0, ancho, alto)
  bitmap.close()
  const dataUrl = canvas.toDataURL('image/jpeg', calidad)
  return { mimeType: 'image/jpeg', dataUrl }
}
