import type { ConteoVisual, Cubicacion } from '../types/cubicacion.ts'
import { generarDespieceDeterminista, horasHombreReferenciales } from './despieceDeterminista.ts'
import { costoArriendoClp, metricasDesdeConteo, pesoTotalKg } from './metricasCubicacion.ts'

export function cubicacionConConteo(actual: Cubicacion, conteo: ConteoVisual): Cubicacion {
  const metricas = metricasDesdeConteo(conteo)
  const despiece = generarDespieceDeterminista(conteo)
  const horas = horasHombreReferenciales(metricas.volumenNetoM3, conteo.nivelesEstructura)
  return {
    ...actual,
    conteo,
    dimensionesEstimadas: {
      largoM: metricas.largoM,
      anchoM: metricas.anchoM,
      altoM: metricas.altoM,
      niveles: conteo.nivelesEstructura,
      cuerposFrente: conteo.vanosLargo,
    },
    volumenNetoM3: metricas.volumenNetoM3,
    superficiePlataformasM2: metricas.superficiePlataformasM2,
    hhArmado: horas.armado,
    hhDesarme: horas.desarme,
    despiece,
    pesoTotalKg: pesoTotalKg(despiece),
    costoClp: costoArriendoClp({
      modoTarifa: actual.modoTarifa,
      volumenNetoM3: metricas.volumenNetoM3,
      dias: actual.diasArriendo,
      tarifaClp: actual.tarifaClp,
    }),
  }
}
