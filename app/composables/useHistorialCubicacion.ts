import type { Cubicacion } from '#shared/types/cubicacion'

export const CLAVE_HISTORIAL = 'cubicador-andamios:historial-v4'

const IDS_DEMO = new Set(['ejemplo-caldera', 'ejemplo-evaporadores'])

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
    let lista: Cubicacion[] = []
    if (guardado !== null) {
      try {
        const parsed = JSON.parse(guardado) as unknown
        lista = Array.isArray(parsed) ? parsed as Cubicacion[] : []
      }
      catch {
        lista = []
      }
    }
    const reales = lista.filter(item => !IDS_DEMO.has(item.id))
    if (reales.length !== lista.length) persistir(reales)
    else entradas.value = reales
    if (activaId.value && !reales.some(item => item.id === activaId.value)) activaId.value = null
    listo.value = true
  }

  function cerrar() {
    activaId.value = null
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

  function eliminar(id: string) {
    persistir(entradas.value.filter(item => item.id !== id))
    if (activaId.value === id) activaId.value = null
  }

  function vaciarDispositivo() {
    persistir([])
    activaId.value = null
  }

  const activa = computed(() => entradas.value.find(item => item.id === activaId.value) ?? null)

  return { entradas, activaId, activa, listo, cargar, seleccionar, anteponer, actualizar, eliminar, vaciarDispositivo, cerrar }
}
