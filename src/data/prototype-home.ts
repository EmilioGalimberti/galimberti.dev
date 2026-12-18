import type { PrototypeHomeContent } from '../lib/prototype-content'

/**
 * Fixtures editoriales de prototipo para la home y las tres bandas del árbol (F010).
 *
 * Única fuente editable para reemplazar los textos de demostración sin tocar
 * componentes visuales (`F015`, `F017`, `F018`, `F021`).
 *
 * Regla de `docs/decisions/D013-demo-content.md`:
 * - Cada bloque declara `isPlaceholder: true` y su `placeholderNote`.
 * - No incluye clientes, empresas, calificaciones, métricas ni experiencia
 *   laboral ficticia presentada como biografía real.
 * - Redactado en español claro orientado a personas de RR. HH. y líderes de
 *   equipo que quieran entender el criterio y el recorrido del perfil.
 */
export const prototypeHomeContent: PrototypeHomeContent = {
  placeholderBanner: {
    label: 'Contenido de prototipo',
    message:
      'Los textos de trayectoria, proyectos y artículos en esta versión son ejemplos ficticios para mostrar la estructura del sitio. No representan biografía confirmada ni trabajos reales.',
    isPlaceholder: true,
    placeholderNote:
      'Aviso visible de prototipo; debe retirarse cuando el sitio publique únicamente contenido confirmado por Emilio.',
  },
  bands: [
    {
      section: 'raiz',
      label: 'Raíces',
      headline: 'Hábitos, curiosidad y forma de trabajar desde el inicio',
      summary:
        'Ejemplos ficticios de cómo se presentan los intereses iniciales, los valores de estudio y la forma de colaborar antes de entrar a la carrera.',
      isPlaceholder: true,
      placeholderNote:
        'Resumen de demostración para la banda de raíces del árbol; reemplazar por la síntesis real de Emilio.',
    },
    {
      section: 'tronco',
      label: 'Tronco',
      headline: 'Formación universitaria, criterio técnico y aprendizaje sostenido',
      summary:
        'Ejemplos de prototipo sobre cómo agrupar aprendizajes clave de Ingeniería en Sistemas sin listar materias sueltas ni asumir cursos no confirmados.',
      isPlaceholder: true,
      placeholderNote:
        'Resumen de demostración para la banda del tronco; reemplazar por aprendizajes y materias confirmadas.',
    },
    {
      section: 'fruto',
      label: 'Frutos',
      headline: 'Proyectos de muestra explicados desde el problema hasta el resultado',
      summary:
        'Casos de estudio ficticios pensados para que RR. HH. pueda leer qué problema se resolvió, qué decisiones se tomaron y qué se aprendió, sin jerga innecesaria.',
      isPlaceholder: true,
      placeholderNote:
        'Resumen de demostración para la banda de frutos; reemplazar por proyectos personales o freelance autorizados.',
    },
  ],
  sections: [
    {
      id: 'trayectoria',
      eyebrow: 'Trayectoria · Prototipo',
      title: 'Un recorrido leído como árbol, de la base a los proyectos',
      summary:
        'Esta sección de muestra introduce el árbol navegable para que quien evalúa el perfil pueda elegir rápidamente entre origen, formación y proyectos.',
      paragraphs: [
        'En lugar de una lista extensa de tecnologías sueltas, el prototipo organiza la historia en tres niveles: raíces para la base personal, tronco para la formación en sistemas y frutos para las aplicaciones construidas.',
        'Cada nodo ofrece un resumen breve al pasar el cursor o navegar con teclado y abre un artículo pensado para leerse en pocos minutos, con contexto claro y sin asumir conocimientos profundos de programación.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Introducción de muestra para la sección Trayectoria (F021); reemplazar con texto definitivo aprobado por Emilio.',
    },
    {
      id: 'proyectos',
      eyebrow: 'Proyectos · Prototipo',
      title: 'Casos de estudio redactados para personas de RR. HH. y equipos',
      summary:
        'Presentación de ejemplo que acompaña a los frutos del árbol, destacando decisiones concretas, trade-offs y claridad de entregas en proyectos ficticios.',
      paragraphs: [
        'Cada proyecto de demostración explica qué necesidad existía, qué parte se priorizó primero y cómo se simplificó el alcance para entregar algo usable y fácil de mantener.',
        'Ninguno de estos casos representa clientes ni métricas reales: sirven únicamente para validar el tono, la longitud de lectura y el paso desde la home hacia cada artículo.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Introducción de muestra para la sección Proyectos (F021); reemplazar por proyectos reales autorizados.',
    },
    {
      id: 'sobre-mi',
      eyebrow: 'Sobre mí · Prototipo',
      title: 'Estudiante de Ingeniería en Sistemas con foco en claridad y oficio',
      summary:
        'Texto de prototipo que ilustra cómo combinar una presentación cercana, expectativas de crecimiento y hábitos concretos de trabajo sin exagerar experiencia.',
      paragraphs: [
        'Este bloque de demostración muestra el tono previsto para la biografía: directo, honesto respecto a la etapa universitaria y enfocado en cómo Emilio aborda problemas nuevos, pide feedback y documenta lo que construye.',
        'Antes de la publicación definitiva, estos párrafos serán reemplazados por la historia personal, los intereses actuales y el tipo de equipo u oportunidad que Emilio decida compartir.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Biografía de muestra para la sección Sobre mí (F021); no representa historia personal confirmada más allá del nombre y la carrera.',
    },
    {
      id: 'contacto',
      eyebrow: 'Contacto · Prototipo',
      title: 'Canales directos para conversar sobre oportunidades y proyectos',
      summary:
        'Invitación de muestra para cerrar el recorrido y derivar únicamente a los enlaces confirmados en la configuración de contacto del sitio.',
      paragraphs: [
        'El prototipo evita formularios intermedios y concentra el contacto en los enlaces reales disponibles en el pie de página, de modo que una persona de selección pueda ir directo al perfil, repositorio o currículum sin fricción.',
      ],
      isPlaceholder: true,
      placeholderNote:
        'Copy de cierre de muestra para la sección Contacto (F021); ajustar con el mensaje final que elija Emilio.',
    },
  ],
}
