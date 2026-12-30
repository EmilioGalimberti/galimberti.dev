import type { PrototypeHomeContent } from '../lib/prototype-content'

/**
 * Contenido editorial de la home y las tres bandas del árbol (F010, F021, D024).
 *
 * Única fuente editable para ajustar textos de la home sin tocar componentes
 * visuales.
 *
 * Regla de `docs/decisions/D024-final-portfolio-no-prototype-ui.md`:
 * - Todos los textos visibles están redactados directamente para el portafolio
 *   final de Emilio, con lenguaje claro para RR. HH. y equipos, sin avisos ni
 *   menciones a «prototipo», «MVP», «muestra» o «ejemplo ficticio».
 * - Los campos `isPlaceholder` y `placeholderNote` permanecen exclusivamente
 *   como metadatos internos de auditoría y nunca se muestran en la interfaz.
 * - No incluye clientes, empresas, calificaciones, métricas ni experiencia
 *   laboral no confirmada.
 */
export const prototypeHomeContent: PrototypeHomeContent = {
  placeholderBanner: {
    label: 'Seguimiento editorial interno',
    message:
      'Metadato interno de auditoría; por decisión D024 la interfaz visible no muestra carteles de prototipo.',
    isPlaceholder: true,
    placeholderNote:
      'Metadato interno conservado para el esquema de validación; nunca se renderiza en la UI (D024).',
  },
  bands: [
    {
      section: 'raiz',
      label: 'Raíces',
      headline: 'Hábitos, curiosidad y forma de trabajar desde el inicio',
      summary:
        'Los intereses iniciales, valores de estudio y hábitos de colaboración que forman la base de mi recorrido.',
      isPlaceholder: true,
      placeholderNote:
        'Texto editorial editable para la banda de raíces del árbol; actualizable por Emilio cuando sume su versión final.',
    },
    {
      section: 'tronco',
      label: 'Tronco',
      headline: 'Formación universitaria, criterio técnico y aprendizaje sostenido',
      summary:
        'Los aprendizajes centrales de Ingeniería en Sistemas: fundamentos, modelado, arquitectura web y criterio de calidad.',
      isPlaceholder: true,
      placeholderNote:
        'Texto editorial editable para la banda del tronco; actualizable por Emilio con sus hitos académicos.',
    },
    {
      section: 'fruto',
      label: 'Frutos',
      headline: 'Proyectos explicados desde el problema hasta el resultado',
      summary:
        'Casos de estudio pensados para mostrar con claridad qué problema se resolvió, qué decisiones se tomaron y qué se aprendió.',
      isPlaceholder: true,
      placeholderNote:
        'Texto editorial editable para la banda de frutos; actualizable por Emilio al sumar sus proyectos definitivos.',
    },
  ],
  sections: [
    {
      id: 'trayectoria',
      eyebrow: 'Trayectoria',
      title: 'Un recorrido leído como árbol, de la base a los proyectos',
      summary:
        'El árbol organiza mi perfil en tres niveles para que puedas explorar rápidamente mi base personal, mi formación en sistemas y los proyectos desarrollados.',
      paragraphs: [
        'En lugar de una lista aislada de tecnologías, el recorrido conecta de dónde vengo con lo que estoy construyendo: raíces para los hábitos y valores, tronco para la formación universitaria y frutos para las aplicaciones realizadas.',
        'Cada nodo muestra un resumen breve al pasar el cursor o navegar con teclado y abre un artículo pensado para leerse en pocos minutos, con contexto claro y sin asumir conocimientos técnicos profundos.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Copy editable de la sección Trayectoria (F021); actualizable libremente por Emilio desde este archivo.',
    },
    {
      id: 'proyectos',
      eyebrow: 'Proyectos',
      title: 'Casos de estudio explicados con claridad para RR. HH. y equipos',
      summary:
        'Acceso directo a los proyectos que coronan el árbol, poniendo el foco en el problema que resuelven, las decisiones tomadas y el criterio aplicado.',
      paragraphs: [
        'Cada caso explica qué necesidad se buscaba cubrir, qué se priorizó primero y cómo se mantuvo el alcance simple, usable y fácil de mantener.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Copy editable de la sección Proyectos (F021); actualizable al incorporar los casos reales de Emilio.',
    },
    {
      id: 'sobre-mi',
      eyebrow: 'Sobre mí',
      title: 'Estudiante de Ingeniería en Sistemas con foco en claridad y oficio',
      summary:
        'Construyo software poniendo atención en el orden, la legibilidad y en que quien usa o evalúa el trabajo pueda entenderlo sin fricción.',
      paragraphs: [
        'Combino la formación en Ingeniería en Sistemas con la práctica constante en desarrollo web: pensar bien el problema antes de programar, cuidar el detalle en la interfaz y documentar las decisiones importantes.',
        'Este portafolio reúne esa forma de trabajar en un formato directo para personas de RR. HH. y equipos técnicos que quieran conocer mi perfil, mi criterio y cómo abordo cada proyecto.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Copy editable de la sección Sobre mí (F021); actualizable con la biografía personal que elija Emilio.',
    },
    {
      id: 'contacto',
      eyebrow: 'Contacto',
      title: 'Canales directos para conversar sobre oportunidades y proyectos',
      summary:
        'Si querés conversar sobre oportunidades laborales, proyectos o conocer más sobre mi recorrido, podés escribirme o revisar mis perfiles directamente.',
      paragraphs: [
        'Sin formularios intermedios: elegí el canal que te resulte más cómodo para ver código publicado, revisar mi perfil profesional o acceder al currículum.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Copy editable de la sección Contacto (F021); actualizable con el mensaje final que elija Emilio.',
    },
  ],
}
