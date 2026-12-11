import type { Cubicacion } from '#shared/types/cubicacion'

export const CLAVE_HISTORIAL = 'cubicador-andamios:historial-v4'
export const AVISO_HISTORIAL_LLENO = 'El historial de este dispositivo está lleno. Borra inspecciones antiguas para seguir guardando.'

const IDS_DEMO = new Set(['ejemplo-caldera', 'ejemplo-evaporadores'])
const TOPE_MINIATURA = 25 * 1024
const ANCHO_MINIATURA = 240

export function useHistorialCubicacion() {
  const entradas = useState<Cubicacion[]>('historial-cubicacion', () => [])
  const activaId = useState<string | null>('historial-activa', () => null)
  const listo = useState('historial-listo', () => false)
  const avisoCapacidad = useState('historial-aviso', () => '')
  const fotoCompleta = useState<{ id: string, dataUrl: string } | null>('historial-foto', () => null)

  function escribir(lista: Cubicacion[]) {
    if (!import.meta.client) return
    try {
      localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(lista))
      avisoCapacidad.value = ''
    }
    catch {
      avisoCapacidad.value = AVISO_HISTORIAL_LLENO
    }
  }

  async function persistir(lista: Cubicacion[]) {
    const liviana = await Promise.all(lista.map(aligerar))
    entradas.value = liviana
    escribir(liviana)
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
    const hayPesadas = reales.some(item => (item.imagenPrincipal?.length ?? 0) > TOPE_MINIATURA)
    if (hayPesadas || reales.length !== lista.length) {
      const sinPeso = reales.map(item => ({
        ...item,
        imagenPrincipal: item.imagenPrincipal && item.imagenPrincipal.length <= TOPE_MINIATURA ? item.imagenPrincipal : null,
      }))
      entradas.value = sinPeso
      escribir(sinPeso)
      if (hayPesadas) void recuperarMiniaturas(reales)
    }
    else {
      entradas.value = reales
    }
    if (activaId.value && !entradas.value.some(item => item.id === activaId.value)) activaId.value = null
    listo.value = true
  }

  async function recuperarMiniaturas(reales: Cubicacion[]) {
    const liviana = await Promise.all(reales.map(aligerar))
    entradas.value = liviana
    escribir(liviana)
  }

  function cerrar() {
    activaId.value = null
  }

  function olvidarFotos() {
    fotoCompleta.value = null
  }

  function seleccionar(id: string) {
    if (fotoCompleta.value?.id !== id) fotoCompleta.value = null
    if (entradas.value.some(item => item.id === id)) activaId.value = id
  }

  async function anteponer(cubicacion: Cubicacion) {
    fotoCompleta.value = cubicacion.imagenPrincipal
      ? { id: cubicacion.id, dataUrl: cubicacion.imagenPrincipal }
      : null
    await persistir([cubicacion, ...entradas.value.filter(item => item.id !== cubicacion.id)])
    activaId.value = cubicacion.id
  }

  function actualizar(cubicacion: Cubicacion) {
    const previa = entradas.value.find(item => item.id === cubicacion.id)
    const imagenPrincipal = (cubicacion.imagenPrincipal?.length ?? 0) > TOPE_MINIATURA
      ? (previa?.imagenPrincipal ?? null)
      : cubicacion.imagenPrincipal
    const lista = entradas.value.map(item => item.id === cubicacion.id ? { ...cubicacion, imagenPrincipal } : item)
    entradas.value = lista
    escribir(lista)
  }

  function eliminar(id: string) {
    if (fotoCompleta.value?.id === id) fotoCompleta.value = null
    const lista = entradas.value.filter(item => item.id !== id)
    entradas.value = lista
    escribir(lista)
    if (activaId.value === id) activaId.value = null
  }

  function vaciarDispositivo() {
    fotoCompleta.value = null
    entradas.value = []
    escribir([])
    activaId.value = null
  }

  const activa = computed(() => entradas.value.find(item => item.id === activaId.value) ?? null)

  return {
    entradas,
    activaId,
    activa,
    listo,
    avisoCapacidad,
    fotoCompleta,
    cargar,
    seleccionar,
    anteponer,
    actualizar,
    eliminar,
    vaciarDispositivo,
    olvidarFotos,
    cerrar,
  }
}

async function aligerar(item: Cubicacion): Promise<Cubicacion> {
  return { ...item, imagenPrincipal: await miniaturizar(item.imagenPrincipal) }
}

function miniaturizar(dataUrl: string | null): Promise<string | null> {
  if (!dataUrl || !import.meta.client) return Promise.resolve(null)
  if (dataUrl.length <= TOPE_MINIATURA) return Promise.resolve(dataUrl)
  return new Promise((resolve) => {
    const imagen = new Image()
    imagen.onload = () => {
      const origenAncho = imagen.naturalWidth || ANCHO_MINIATURA
      const origenAlto = imagen.naturalHeight || ANCHO_MINIATURA
      const ancho = Math.min(ANCHO_MINIATURA, origenAncho)
      const alto = Math.max(1, Math.round(origenAlto * (ancho / origenAncho)))
      const canvas = document.createElement('canvas')
      canvas.width = ancho
      canvas.height = alto
      const contexto = canvas.getContext('2d')
      if (!contexto) {
        resolve(null)
        return
      }
      contexto.drawImage(imagen, 0, 0, ancho, alto)
      let calidad = 0.7
      let url = canvas.toDataURL('image/jpeg', calidad)
      while (url.length > TOPE_MINIATURA && calidad > 0.35) {
        calidad = Math.round((calidad - 0.1) * 10) / 10
        url = canvas.toDataURL('image/jpeg', calidad)
      }
      resolve(url.length <= TOPE_MINIATURA ? url : null)
    }
    imagen.onerror = () => resolve(null)
    imagen.src = dataUrl
  })
}
