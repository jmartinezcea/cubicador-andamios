import type { Cubicacion } from '#shared/types/cubicacion'
import { ejemplosCubicacion } from '../data/ejemplosCubicacion'

export const CLAVE_HISTORIAL = 'cubicador-andamios:historial-v4'

export function useHistorialCubicacion() {
  const entradas = useState<Cubicacion[]>('historial-cubicacion', () => [])
  const activaId = useState<string | null>('historial-activa', () => null)
  const listo = useState('historial-listo', () => false)

  function persistir(lista: Cubicacion[]) {
    entradas.value = lista
    if (import.meta.client) localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(lista))
  }

  function cargar() {
    if (!import.meta.client) return
    const guardado = localStorage.getItem(CLAVE_HISTORIAL)
    if (guardado === null) {
      persistir(ejemplosCubicacion())
    }
    else {
      try {
        const parsed = JSON.parse(guardado) as unknown
        entradas.value = Array.isArray(parsed) ? parsed as Cubicacion[] : []
      }
      catch {
        entradas.value = []
      }
    }
    if (!activaId.value || !entradas.value.some(item => item.id === activaId.value)) {
      activaId.value = entradas.value[0]?.id ?? null
    }
    listo.value = true
  }

  function seleccionar(id: string) {
    if (entradas.value.some(item => item.id === id)) activaId.value = id
  }

  function anteponer(cubicacion: Cubicacion) {
    persistir([cubicacion, ...entradas.value.filter(item => item.id !== cubicacion.id)])
    activaId.value = cubicacion.id
  }

  function actualizar(cubicacion: Cubicacion) {
    persistir(entradas.value.map(item => item.id === cubicacion.id ? cubicacion : item))
  }

  const activa = computed(() => entradas.value.find(item => item.id === activaId.value) ?? null)

  return { entradas, activaId, activa, listo, cargar, seleccionar, anteponer, actualizar }
}
