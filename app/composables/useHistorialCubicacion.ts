import { TIPOS_PIEZA, type Cubicacion } from '#shared/types/cubicacion'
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
    const vigentes = new Set<string>(TIPOS_PIEZA)
    const ejemplos = new Map(ejemplosCubicacion().map(ejemplo => [ejemplo.id, ejemplo]))
    const actualizadas = entradas.value.map((item) => {
      const obsoleto = item.despiece.some(linea => !vigentes.has(linea.tipo))
      return obsoleto ? ejemplos.get(item.id) ?? item : item
    })
    if (actualizadas.some((item, indice) => item !== entradas.value[indice])) persistir(actualizadas)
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

  function idsEjemplo() {
    return new Set(ejemplosCubicacion().map(ejemplo => ejemplo.id))
  }

  function eliminar(id: string) {
    const protegidos = idsEjemplo()
    if (protegidos.has(id)) return
    persistir(entradas.value.filter(item => item.id !== id))
    if (activaId.value === id) activaId.value = null
  }

  function vaciarDispositivo() {
    const ejemplos = ejemplosCubicacion()
    const protegidos = new Set(ejemplos.map(ejemplo => ejemplo.id))
    const conservados = entradas.value.filter(item => protegidos.has(item.id))
    const presentes = new Set(conservados.map(item => item.id))
    persistir([...conservados, ...ejemplos.filter(ejemplo => !presentes.has(ejemplo.id))])
    if (activaId.value && !protegidos.has(activaId.value)) activaId.value = null
  }

  const activa = computed(() => entradas.value.find(item => item.id === activaId.value) ?? null)

  return { entradas, activaId, activa, listo, cargar, seleccionar, anteponer, actualizar, eliminar, vaciarDispositivo, cerrar }
}
