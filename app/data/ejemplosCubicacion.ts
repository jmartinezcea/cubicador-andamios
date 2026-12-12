import type { ConteoVisual, Cubicacion, LineaDespiece, TipoPieza } from '../../shared/types/cubicacion.ts'
import { horasHombreReferenciales } from '../../shared/utils/despieceDeterminista.ts'
import { evaluacionPorDefecto } from '../../shared/utils/evaluacionNormativa.ts'
import {
  certezaDeterminista,
  costoArriendoClp,
  margenDesdeCerteza,
  metricasDesdeConteo,
  motivoCertezaDeterminista,
  pesoLineaKg,
  pesoTotalKg,
} from '../../shared/utils/metricasCubicacion.ts'

function linea(tipo: TipoPieza, descripcion: string, cantidad: number, pesoUnitarioKg: number): LineaDespiece {
  return {
    id: `${tipo}-${cantidad}`,
    tipo,
    descripcion,
    cantidad,
    pesoUnitarioKg,
    pesoTotalKg: pesoLineaKg(cantidad, pesoUnitarioKg),
  }
}

function conPeso(cubicacion: Omit<Cubicacion, 'pesoTotalKg'>): Cubicacion {
  return { ...cubicacion, pesoTotalKg: pesoTotalKg(cubicacion.despiece) }
}

function cerrar(base: Omit<Cubicacion, 'esAndamio' | 'pesoTotalKg' | 'hhArmado' | 'hhDesarme' | 'dimensionesEstimadas' | 'certezaPorcentaje' | 'margenErrorPorcentaje' | 'motivoCerteza' | 'volumenNetoM3' | 'superficiePlataformasM2' | 'costoClp' | 'imagenPrincipal' | 'largoMedidoM' | 'altoMedidoM' | 'modulacionFijada' | 'referenciaVisual' | 'encuadreCortado' | 'notaEncuadre' | 'evaluacionNormativa'> & { conteo: ConteoVisual }): Cubicacion {
  const metricas = metricasDesdeConteo(base.conteo)
  const horas = horasHombreReferenciales(metricas.volumenNetoM3, base.conteo.nivelesEstructura)
  const certezaPorcentaje = certezaDeterminista(false, base.conteo.baseObstruida)
  const margenErrorPorcentaje = margenDesdeCerteza(certezaPorcentaje)
  return conPeso({
    ...base,
    dimensionesEstimadas: {
      largoM: metricas.largoM,
      anchoM: metricas.anchoM,
      altoM: metricas.altoM,
      niveles: base.conteo.nivelesEstructura,
      cuerposFrente: base.conteo.vanosLargo,
    },
    certezaPorcentaje,
    margenErrorPorcentaje,
    motivoCerteza: motivoCertezaDeterminista(certezaPorcentaje, margenErrorPorcentaje, false, base.conteo.baseObstruida),
    volumenNetoM3: metricas.volumenNetoM3,
    superficiePlataformasM2: metricas.superficiePlataformasM2,
    largoMedidoM: null,
    altoMedidoM: null,
    modulacionFijada: false,
    referenciaVisual: false,
    hhArmado: horas.armado,
    hhDesarme: horas.desarme,
    costoClp: costoArriendoClp({
      modoTarifa: base.modoTarifa,
      volumenNetoM3: metricas.volumenNetoM3,
      dias: base.diasArriendo,
      tarifaClp: base.tarifaClp,
    }),
    esAndamio: true,
    imagenPrincipal: null,
    encuadreCortado: false,
    notaEncuadre: '',
    evaluacionNormativa: evaluacionPorDefecto(),
  })
}

export function ejemplosCubicacion(): Cubicacion[] {
  return [
    cerrar({
      id: 'ejemplo-caldera',
      identificador: 'Sector norte · AND-101',
      areaSector: 'Sector norte',
      tarjetaAndamio: 'AND-101',
      contratista: 'Contratista de andamios',
      sistema: 'Multidireccional (Layher/Peri)',
      modelo: 'deepseek/deepseek-v4.1-flash',
      resumenEstructura: 'Andamio multidireccional de dos vanos frente a la caldera.\nVanos de 3,07 m, ancho de 1,09 m y dos niveles de 2,00 m.',
      comoFunciona: [
        'Los husillos con placa base descargan el peso al piso del nivel 3.',
        'Diagonales y largueros arriostran cada vano por las rosetas.',
        'Bandejas metálicas y una escalerilla dan la plataforma de trabajo.',
      ],
      conteo: {
        vanosLargo: 2,
        longitudVanoM: 3.07,
        vanosAncho: 1,
        anchoVanoM: 1.09,
        nivelesEstructura: 2,
        nivelesTrabajo: 2,
        baseObstruida: true,
      },
      observacionesTerreno: ['Una cañería tapa el apoyo de un pie derecho.'],
      diasArriendo: 10,
      tarifaClp: 800,
      modoTarifa: 'por m³/día',
      despiece: [
        linea('Pies derechos', 'Pie derecho 2,00 m', 24, 7.4),
        linea('Largueros', 'Larguero 3,07 m', 20, 3.2),
        linea('Travesaños', 'Travesaño 1,09 m', 16, 2.8),
        linea('Diagonales', 'Diagonal de vano', 18, 4.1),
        linea('Bandejas metálicas', 'Bandeja 3,07 m', 10, 4.5),
        linea('Rodapiés', 'Rodapié 3,07 m', 16, 2.3),
        linea('Husillos con placa base', 'Husillo con placa base', 8, 3.8),
        linea('Collarines de arranque', 'Collarín de arranque', 8, 0.4),
        linea('Abrazaderas', 'Abrazadera fija', 16, 1.1),
        linea('Ménsulas', 'Ménsula de 0,73 m', 0, 6.5),
        linea('Escalerillas de acceso', 'Escalerilla de un nivel', 1, 12),
      ],
      supuestos: [
        'Modulación estándar Chile: vanos de 3,07 m, 2,57 m, 2,07 m, 1,57 m o 1,09 m; anchos de 0,73 m o 1,09 m; altura entre niveles de 2,00 m.',
        'Los pesos unitarios son una referencia de estimación, no un catálogo certificado.',
      ],
      creadoEn: '2026-01-15T12:00:00.000Z',
    }),
    cerrar({
      id: 'ejemplo-evaporadores',
      identificador: 'Frente de faena · AND-202',
      areaSector: 'Frente de faena',
      tarjetaAndamio: 'AND-202',
      contratista: 'Contratista de andamios',
      sistema: 'Fachada',
      modelo: 'deepseek/deepseek-v4.1-flash',
      resumenEstructura: 'Andamio de fachada en el frente norte de los evaporadores.\nTres vanos de 2,57 m, ancho de 0,73 m y tres niveles de 2,00 m.',
      comoFunciona: [
        'Los husillos apoyan cada marco y bajan la carga al radier.',
        'Diagonales de marco mantienen el plomo del frente.',
        'Bandejas y rodapiés arman dos plataformas de trabajo.',
      ],
      conteo: {
        vanosLargo: 3,
        longitudVanoM: 2.57,
        vanosAncho: 1,
        anchoVanoM: 0.73,
        nivelesEstructura: 3,
        nivelesTrabajo: 2,
        baseObstruida: false,
      },
      observacionesTerreno: [],
      diasArriendo: 15,
      tarifaClp: 45000,
      modoTarifa: 'por día',
      despiece: [
        linea('Pies derechos', 'Marco de fachada 2,00 m', 12, 6),
        linea('Largueros', 'Larguero 1,09 m', 16, 2.5),
        linea('Travesaños', 'Travesaño de marco', 8, 2.2),
        linea('Diagonales', 'Diagonal de marco', 8, 3),
        linea('Bandejas metálicas', 'Bandeja de fachada', 8, 5),
        linea('Rodapiés', 'Rodapié de fachada', 10, 1.5),
        linea('Husillos con placa base', 'Husillo de marco', 4, 4),
        linea('Collarines de arranque', 'Collarín de arranque', 4, 0.3),
        linea('Abrazaderas', 'Abrazadera de fachada', 8, 0.8),
        linea('Ménsulas', 'Ménsula de fachada', 0, 5),
        linea('Escalerillas de acceso', 'Escalerilla de fachada', 1, 8),
      ],
      supuestos: [
        'Modulación de fachada en marcos de 1,09 m por 2,00 m de alto.',
        'Los pesos unitarios son una referencia de estimación, no un catálogo certificado.',
      ],
      creadoEn: '2026-02-02T12:00:00.000Z',
    }),
  ]
}
