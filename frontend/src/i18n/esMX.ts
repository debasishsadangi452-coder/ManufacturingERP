import type { LandingContent } from './types';

/**
 * Mexican Spanish landing copy.
 *
 * Derived from the European Spanish file, then adjusted for the vocabulary
 * that genuinely differs in this domain:
 *
 *   coste -> costo            albarán -> nota de remisión
 *   escandallo -> lista de materiales   expedición -> embarque
 *   previsión -> pronóstico    tesorería -> flujo de efectivo
 *   informe -> reporte        presupuesto (venta) -> cotización
 *
 * Like es.ts, this should be reviewed by a native speaker of Mexican Spanish
 * before launch — substitutions catch vocabulary, not register or idiom.
 *
 * NOTE: `id` and `sectionId` values stay identical across every locale. They
 * are DOM anchors and React keys, not copy.
 */

export const esMX: LandingContent = {
  meta: {
    localeName: 'Español (México)',
    switchTo: 'View in English',
  },

  nav: {
    links: [
      { label: 'Inicio', sectionId: 'home' },
      { label: 'Módulos', sectionId: 'modules' },
      { label: 'Equipo IA', sectionId: 'ai-team' },
      { label: 'Sectores', sectionId: 'industries' },
      { label: 'Preguntas', sectionId: 'faq' },
    ],
    partnership: 'Alianza con Microsoft',
    contactSales: 'Hablar con ventas',
  },

  hero: {
    headlinePrefix: 'ERP autónomo con IA para',
    rotatingWords: [
      'manufactura industrial',
      'distribución e inventario',
      'planificación de producción',
      'cadena de suministro',
      'finanzas en tiempo real',
    ],
    subhead:
      'Gestiona fabricación, distribución, inventario, compras y planificación de producción en un único ERP con IA. Pensado para equipos que trabajan con hojas de cálculo, QuickBooks o sin ERP — y para quienes sustituyen un sistema heredado.',
    cta: 'Hablar con ventas',
    dashboardAlt:
      'Panel de VGT ERP AI con inventario, compras y planificación de producción para fabricación',
  },

  industryStrip: {
    eyebrow: 'Diseñado para sectores intensivos en operaciones',
    industries: [
      'Fabricación y robótica',
      'Alimentos y bebidas',
      'Textil y confección',
      'Química y procesos',
      'Electrónica',
      'Transporte y logística',
      'Distribución y almacenamiento',
      'Retail y comercio',
      'Salud y farmacia',
      'Energía y servicios públicos',
    ],
  },

  startingPoints: {
    headline: 'Estés donde estés hoy,',
    headlineAccent: 'el salto es el mismo',
    subhead:
      'VGT ERP AI está hecho para empresas sin ningún ERP — y para las que arrastran un ERP que solo almacena datos.',
    playVideo: 'Reproducir video',
    pauseVideo: 'Pausar video',
    muteVideo: 'Silenciar video',
    unmuteVideo: 'Activar sonido',
  },

  problem: {
    headline: 'Si así funciona tu empresa hoy,',
    headlineAccent: 'para ti lo construimos',
    subhead:
      'La mayoría de fabricantes y distribuidores no pierden dinero por un gran fallo. Lo pierden en hojas de cálculo, QuickBooks, programas desconectados, procesos en papel, pedidos por WhatsApp, pedidos perdidos, errores de inventario y entrada manual de datos — cada día, en silencio.',
    pains: [
      {
        id: 'spreadsheets',
        title: 'Hojas de cálculo como sistema de registro',
        description:
          'El stock, los pedidos y los costos viven en libros que solo una persona entiende del todo, y cada versión es algo distinta.',
      },
      {
        id: 'quickbooks',
        title: 'QuickBooks y programas desconectados',
        description:
          'Contabilidad maneja una cifra, la planta otra, y nadie puede cuadrarlas sin un día de trabajo manual.',
      },
      {
        id: 'paper',
        title: 'Procesos de planta en papel',
        description:
          'Órdenes de trabajo, hojas de inspección y notas de remisión en papel hacen que el dato llegue tarde, incompleto o no llegue.',
      },
      {
        id: 'whatsapp',
        title: 'Pedidos coordinados por WhatsApp',
        description:
          'Pedidos de clientes y seguimiento a proveedores repartidos en chats, sin rastro documental cuando algo se discute.',
      },
      {
        id: 'missed-orders',
        title: 'Pedidos perdidos y datos capturados a mano',
        description:
          'El mismo pedido se captura tres veces — cotización, embarque, factura — y una de las tres acaba mal.',
      },
      {
        id: 'inventory-errors',
        title: 'Errores de inventario que nadie detecta',
        description:
          'El stock de la pantalla y el de la estantería se separan hasta que una rotura para la línea o el stock muerto inmoviliza caja.',
      },
    ],
  },

  whoItsFor: {
    eyebrow: 'PARA QUIÉN ES',
    headline: 'Creado para operaciones exigentes en',
    headlineAccent: 'fabricación y distribución',
    subhead:
      'Empresas de fabricación y distribución pequeñas y medianas — tanto si este es tu primer ERP como si sustituyes uno que nunca cumplió. Pensado para el director financiero, el director de operaciones, el jefe de planta y el responsable de cadena de suministro, que necesitan respuestas distintas del mismo sistema.',
    businesses: [
      {
        id: 'smb-manufacturing',
        title: 'Fabricantes pequeños y medianos',
        description:
          'Plantas únicas o talleres a medida que han superado las hojas de cálculo pero no pueden asumir una implantación de dos años.',
      },
      {
        id: 'multi-plant',
        title: 'Grupos con varias plantas o sedes',
        description:
          'Varias unidades, almacenes o sociedades que necesitan una visión consolidada de stock, costo y margen.',
      },
      {
        id: 'distribution',
        title: 'Distribuidores y operadores logísticos',
        description:
          'Inventario multi-almacén, compras y embarque donde la exactitud del stock y los plazos deciden el margen.',
      },
    ],
  },

  whyVgt: {
    headline: 'Seis razones por las que los equipos eligen',
    headlineAccent: 'VGT ERP AI',
    reasons: [
      {
        id: 'native-ai',
        title: 'IA nativa, no añadida después',
        description:
          'La predicción y la recomendación viven dentro de cada módulo, no en un complemento de analítica que nunca abrirás.',
      },
      {
        id: 'ask-anything',
        title: 'Pregúntale lo que sea a tu empresa',
        description:
          'El asistente interno responde al instante sobre stock, margen, pedidos y máquinas en lenguaje natural.',
      },
      {
        id: 'migrate-fresh',
        title: 'Migra o empieza de cero',
        description:
          'Importa maestros e histórico de tu ERP actual, o empieza limpio si nunca has usado uno. Ambos caminos arrancan rápido.',
      },
      {
        id: 'weeks-to-value',
        title: 'Semanas para dar valor, no años',
        description:
          'La implantación modular hace que el primer módulo dé resultados mientras el resto se sigue configurando.',
      },
      {
        id: 'cost-visible',
        title: 'Costos que puedes ver',
        description:
          'Desviaciones de precio de compra, capacidad ociosa, horas extra y stock muerto expuestos como oportunidades en dinero, no como tablas.',
      },
      {
        id: 'anomaly-watch',
        title: 'Vigilancia de anomalías y fraude',
        description:
          'La monitorización continua detecta apuntes inusuales, facturación duplicada y picos de consumo antes de que sean pérdidas.',
      },
    ],
  },

  erpComparison: {
    headline: 'Un ERP básico recuerda.',
    headlineAccent: 'ERP AI decide.',
    subhead: 'La misma columna vertebral operativa. Un retorno completamente distinto.',
    traditionalLabel: 'ERP tradicional',
    aiLabel: 'VGT ERP AI',
    traditionalFeatures: [
      'Almacena y organiza los datos del negocio',
      'Estandariza procesos',
      'Genera reportes operativos',
      'Exige que el usuario interprete los datos',
      'Reacciona a los hechos ya ocurridos',
      'Depende mucho del análisis manual',
      'Personalizaciones lentas y rígidas',
      'Visibilidad operativa en silos',
    ],
    aiFeatures: [
      'Aprende de forma continua de tus datos',
      'Predice la demanda y las tendencias del negocio',
      'Recomienda la decisión óptima',
      'Automatiza los procesos repetitivos',
      'Detecta anomalías y fraude',
      'Encuentra oportunidades de ahorro',
      'Optimiza producción e inventario',
      'Apoya a dirección con recomendaciones de IA',
    ],
    matrixHeaders: { area: 'Área del negocio', traditional: 'ERP tradicional', vgt: 'VGT ERP AI' },
    matrix: [
      { area: 'Productividad', traditional: 'Media', vgt: 'Muy alta' },
      { area: 'Automatización', traditional: 'Moderada', vgt: 'Amplia' },
      { area: 'Velocidad de decisión', traditional: 'Horas o días', vgt: 'Minutos o segundos' },
      { area: 'Precisión de pronóstico', traditional: 'Moderada', vgt: 'Alta' },
      { area: 'Reducción de costos', traditional: 'Limitada', vgt: 'Significativa' },
      { area: 'Experiencia de cliente', traditional: 'Estándar', vgt: 'Personalizada y proactiva' },
      { area: 'Apoyo a dirección', traditional: 'Reportes', vgt: 'Recomendaciones de IA' },
      { area: 'Retorno', traditional: '2–4 años', vgt: '12–24 meses' },
    ],
  },

  oneScreen: {
    headline: 'Toda tu operación,',
    headlineAccent: 'en una sola pantalla inteligente',
    subhead:
      'Sin buscar por menús ni esperar a un reporte. El centro de mando muestra qué está pasando ahora y qué te sugiere hacer la IA a continuación.',
    imageAlt:
      'Panel de personal de VGT ERP AI con planificación de turnos, analítica de productividad y asignación por competencias',
    features: [
      {
        id: 'ai-first',
        title: 'Navegación pensada para la IA',
        description:
          'Cada módulo — producción, inventario, compras, calidad y demanda — impulsado por inteligencia nativa.',
      },
      {
        id: 'live-picture',
        title: 'Imagen operativa en vivo',
        description:
          'OEE, entregas a tiempo, tasa de calidad y uso de planta actualizados segundo a segundo.',
      },
      {
        id: 'act-now',
        title: 'Actúa desde el panel',
        description:
          'Lanza una orden de trabajo, ejecuta una pronóstico de demanda o aprueba una compra desde la misma pantalla.',
      },
    ],
  },

  rollout: {
    eyebrow: 'CÓMO ES LA IMPLANTACIÓN',
    headline: 'En marcha en semanas,',
    headlineAccent: 'no en años',
    subhead:
      'Una implantación por fases diseñada para que tu equipo no deje de trabajar mientras la plataforma entra.',
    steps: [
      {
        step: 'PASO 1',
        title: 'Diagnóstico en 30 minutos',
        description:
          'Mapeamos tu flujo actual — hojas de cálculo, ERP heredado o papel — y marcamos dónde se escapan hoy tiempo, stock y margen.',
      },
      {
        step: 'PASO 2',
        title: 'Datos y maestros listos',
        description:
          'Artículos, listas de materiales, proveedores, clientes y saldos iniciales importados y validados. Sin recapturar años de histórico.',
      },
      {
        step: 'PASO 3',
        title: 'Arranque módulo a módulo',
        description:
          'El módulo más urgente entra primero y empieza a dar valor mientras el resto se sigue configurando.',
      },
      {
        step: 'PASO 4',
        title: 'La IA empieza a componer',
        description:
          'Las pronósticos se afinan, las anomalías se detectan y el copiloto responde a tu equipo antes de que abran un reporte.',
      },
    ],
  },

  coreModules: {
    headline: 'Cada área clave, con',
    headlineAccent: 'inteligencia incorporada',
    subhead:
      'No son diez herramientas unidas con cinta — es un solo modelo de datos, un solo cerebro de IA y un solo acceso para toda la operación.',
    modules: [
      { id: 'production', title: 'Producción', description: 'Programación optimizada con IA, OEE en vivo y predicción de cuellos de botella antes de que pare la línea.' },
      { id: 'inventory', title: 'Inventario', description: 'Niveles de stock guiados por demanda, puntos de pedido automáticos y cero stock muerto.' },
      { id: 'purchase', title: 'Compras', description: 'Valoración de proveedores, alertas de tendencia de precio y cantidades sugeridas por IA.' },
      { id: 'sales-crm', title: 'Ventas y CRM', description: 'Del presupuesto a la embarque en un solo hilo, con probabilidad de cierre y avisos de recompra.' },
      { id: 'quality', title: 'Calidad', description: 'Planes de inspección, analítica de rechazos y patrones de causa raíz detectados automáticamente.' },
      { id: 'maintenance', title: 'Mantenimiento', description: 'Alertas predictivas de avería a partir de los patrones de máquina e histórico de servicio.' },
      { id: 'logistics', title: 'Embarque y logística', description: 'Planificación de carga, compromisos de entrega y visibilidad del costo de transporte por pedido.' },
      { id: 'workforce', title: 'Personal', description: 'Planificación de turnos, analítica de productividad y asignación por competencias.' },
      { id: 'finance', title: 'Finanzas', description: 'Costo en vivo, detección de fugas de margen y pronóstico de flujo de efectivo.' },
      { id: 'ai-chatbot', title: 'Asistente IA', description: 'Pregunta lo que sea sobre stock, margen, pedidos y máquinas en lenguaje natural.' },
    ],
  },

  aiTeam: {
    eyebrow: 'Plantilla autónoma',
    headline: 'Conoce a tu',
    headlineAccent: 'equipo de IA',
    subhead:
      '7 agentes copiloto especializados trabajando 24/7 en operaciones de planta, finanzas, calidad, compras, mantenimiento, producción y ventas.',
    imageAlt:
      'Agentes copiloto de VGT ERP AI trabajando en producción, inventario, compras y finanzas',
  },

  industries: {
    eyebrow: 'Adaptado a sectores complejos',
    headline: 'Creado para los sectores',
    headlineAccent: 'que realmente fabrican',
  },

  microsoft: {
    eyebrow: 'ALIANZA ESTRATÉGICA DE COVENTA CON MICROSOFT',
    marketplaceLabel: 'MARKETPLACE',
    marketplaceValue: 'Listo para coventa IP',
    headline: 'Integración profunda con Microsoft Azure y Dynamics 365.',
    body: 'Despliega VGT ERP AI de forma nativa dentro de tu suscripción de Azure. Conecta Dynamics 365 Business Central, la telemetría de Power BI y Azure OpenAI Service sin fricción de salida de datos.',
    imageAlt: 'Responsable de operaciones usando VGT ERP AI junto a Microsoft Dynamics 365 y Azure AI',
  },

  featureTabs: {
    headline: 'Creado para operaciones de alta velocidad.',
    subhead:
      'Facturación automatizada multi-submayor y gestión industrial de planta funcionando juntas sin fricción.',
    ctaPrefix: 'Hablar con ventas sobre',
    blocks: [
      {
        id: 'billing',
        moduleName: 'Facturación autónoma',
        title: 'Facturación multi-submayor sin intervención humana',
        description:
          'Automatiza la facturacion empresarial de alto volumen con cálculo de impuestos en tiempo real, cobertura de divisa y sincronización instantánea de submayores del ERP.',
        highlights: [
          'Más de 140 libros de conversión de divisa automatizados',
          'Seguimiento de cumplimiento listo para auditoría ISO y SOC2',
          'Detección y resolución de incidencias en menos de un segundo',
        ],
      },
      {
        id: 'plant',
        moduleName: 'Gestión de planta',
        title: 'Telemetría y control industrial IoT en tiempo real',
        description:
          'Conecta plantas de fábricación, robótica automatizada y líneas de montaje directamente a modelos de IA predictiva para maximizar la eficiencia global del equipo (OEE).',
        highlights: [
          'Alertas de mantenimiento predictivo con 48 horas de antelación',
          'Optimización dinámica del consumo energético',
          'Disparadores automáticos de reposición de inventario',
        ],
      },
    ],
  },

  aiAgents: [
    {
      id: 'plant_manager',
      name: 'IA Jefe de Planta',
      tagline: 'Sabe al instante qué línea de producción está perdiendo dinero',
      role: 'El agente con acceso total para dirección. Ve todos los departamentos y responde cualquier pregunta transversal.',
      prompts: ['¿Qué línea de producción esta perdiendo dinero?', 'Dame una foto completa de la fábrica'],
    },
    {
      id: 'procurement',
      name: 'IA Compras',
      tagline: 'Reduce el inventario un 30%: repone solo lo necesario y del mejor proveedor',
      role: 'Detecta stock bajo, recomienda el mejor proveedor y prepara pedidos de compra para aprobar con un clic.',
      prompts: ['Pide 5000 botellas de vidrio ámbar', '¿Qué necesitamos reponer?'],
    },
    {
      id: 'finance',
      name: 'IA Finanzas',
      tagline: 'Prevé la flujo de efectivo del mes que viene antes de que ocurra',
      role: 'Tu director financiero con IA: pronóstico de flujo de efectivo, salud del presupuesto y control de gasto bajo demanda.',
      prompts: ['¿Cómo será nuestra flujo de efectivo el mes que viene?', 'Dame un resumen financiero'],
    },
    {
      id: 'maintenance',
      name: 'IA Mantenimiento',
      tagline: 'Anticipa la avería de una máquina 12 días antes',
      role: 'Te lleva de lo prevéntivo a lo predictivo: prevé averías y programa el mantenimiento automáticamente.',
      prompts: ['¿Qué máquinas es probable que fallen pronto?', 'Muéstrame el estado de los equipos'],
    },
    {
      id: 'planner',
      name: 'IA Planificación',
      tagline: '¿Podemos terminar el pedido del cliente ABC antes del viernes? Resuelto en segundos',
      role: 'Comprueba disponibilidad de máquina, personal, materia prima y horas extra para dar veredictos de viabilidad al instante.',
      prompts: ['¿Podemos terminar 5000 unidades para el viernes?', '¿Qué se está fábricando ahora mismo?'],
    },
    {
      id: 'quality',
      name: 'IA Calidad',
      tagline: 'Encuentra tu línea con más rechazos y corta el defecto de raíz',
      role: 'Tu inspector de calidad con IA: focos de rechazo, tendencias de defectos y rendimiento por operador.',
      prompts: ['¿Qué línea tiene la mayor tasa de rechazo?', '¿Cuáles son nuestros defectos más frecuentes?'],
    },
    {
      id: 'sales',
      name: 'IA Ventas',
      tagline: 'Nunca pierdas un cliente en silencio: detecta quién dejó de comprar',
      role: 'Encuentra clientes dormidos, sigue los pedidos abiertos y registra ventas nuevas en segundos.',
      prompts: ['¿Qué clientes no compran desde hace 90 días?'],
    },
  ],

  industryGrid: {
    eyebrow: 'Sectores objetivo',
    headline: 'Adaptado a sectores complejos.',
    subhead:
      'Módulos industriales de IA preconfigurados para cumplimiento normativo estricto, volúmenes de carga extremos y migraciones desde ERP heredados.',
    items: [
      { id: 'manufacturing', name: 'Fabricación y robótica', statLabel: 'Rendimiento OEE', description: 'Telemetría de montaje autónoma, compra predictiva de repuestos y optimización de celdas robóticas.' },
      { id: 'energy', name: 'Energía y útilities', statLabel: 'Variación de carga', description: 'Sincronización de contadores inteligentes, equilibrio de carga renovable y modelado de vida útil de activos.' },
      { id: 'healthcare', name: 'Salud y farmacia', statLabel: 'Trazabilidad FDA', description: 'Telemetría de cadena de frío conforme a HIPAA, cadena de suministro de ensayos clínicos y trazabilidad registrada.' },
      { id: 'logistics', name: 'Transporte y logística portuaria', statLabel: 'Sincronía de manifiestos', description: 'Rutas de carga multimodal, despacho aduanero automatizado y seguimiento telemático de contenedores.' },
      { id: 'retail', name: 'Retail omnicanal y e-commerce', statLabel: 'Exactitud de stock', description: 'Submayores de inventario unificados, IA de precios dinámicos por margen y reposición automática de proveedores.' },
      { id: 'finance', name: 'Banca y finanzas corporativas', statLabel: 'Conciliado / dia', description: 'Libros de consolidación multi-entidad, posición de flujo de efectivo en tiempo real e reportes fiscales automatizados.' },
    ],
  },

  faq: {
    eyebrow: 'PREGUNTAS FRECUENTES',
    headline: 'Todo lo que necesitas saber sobre',
    headlineAccent: 'VGT ERP AI',
    subhead:
      'Respuestas para quienes compran su primer ERP y dejan atrás hojas de cálculo y QuickBooks, para equipos que sustituyen un sistema heredado, y para las preguntas técnicas, de cumplimiento y de despliegue que vienen después.',
    supportTitle: '¿Tienes una duda de arquitectura concreta?',
    supportBody: 'Habla directamente con nuestros arquitectos de soluciones e ingenieros de seguridad.',
    supportCta: 'Hablar con un ingeniero',
    items: [
      {
        id: 'faq-no-erp',
        question: '¿Cuál es el mejor ERP para una empresa de fabricación que aún no tiene ninguno?',
        answer:
          'Si hoy trabajas con hojas de cálculo, QuickBooks, papel o WhatsApp, el primer ERP adecuado es el que importa lo que ya tienes y arranca por fases. VGT ERP AI no necesita un ERP previo: importamos artículos, listas de materiales, proveedores, clientes y saldos iniciales, y ponemos en marcha el módulo más urgente en 2 a 4 semanas mientras se configura el resto.',
      },
      {
        id: 'faq-spreadsheets',
        question: '¿Puedo sustituir las hojas de cálculo y QuickBooks por un solo sistema?',
        answer:
          'Sí. Inventario, compras, planificación de producción, ventas, embarque y finanzas funcionan en un único sistema, así que el mismo pedido no se captura tres veces. Finanzas incluye alta y sincronización con QuickBooks, para que puedas migrar sin renunciar a tu histórico contable ni recapturar años de datos.',
      },
      {
        id: 'faq-alternative',
        question: '¿Existe una alternativa más sencilla a NetSuite, SAP Business One u Odoo?',
        answer:
          'VGT ERP AI está diseñado como una alternativa más ligera para empresas que no quieren una implantación de varios años. Los pilotos duran de 2 a 4 semanas frente a los 12 a 24 meses habituales de una suite tradicional, el retorno típico llega en 12 a 24 meses en lugar de 2 a 4 años, y la pronóstico con IA, la detección de anomalías y las recomendaciones vienen dentro de cada módulo en vez de venderse como un producto de analítica aparte.',
      },
      {
        id: 'faq-ai-native',
        question: '¿En qué se diferencia un ERP nativo de IA de un ERP tradicional con IA añadida?',
        answer:
          'Un ERP tradicional almacena datos, estandariza procesos y genera reportes, y deja que tu equipo los interprete. VGT ERP AI predice la demanda, recomienda cantidades de compra, señala anomalías y responde preguntas en lenguaje natural desde el propio módulo en el que estás trabajando, así que las decisiones tardan minutos en lugar de horas o días.',
      },
      {
        id: 'faq-1',
        question: '¿Cómo se integra VGT ERP AI con instalaciones existentes de SAP o Microsoft Dynamics?',
        answer:
          'VGT ERP AI incluye conectores bidireccionales listos para SAP S/4HANA, Microsoft Dynamics 365, Oracle NetSuite y Salesforce. Nuestro middleware sin salida de datos sincroniza submayores y telemetría mediante flujos de eventos Kafka con latencia inferior a 10 ms.',
      },
      {
        id: 'faq-2',
        question: '¿Qué estándares de seguridad, cumplimiento y cifrado se aplican?',
        answer:
          'Admitimos nodos de base de datos aislados por cliente, cifrado AES-256 en reposo con tus propias claves (BYOK), TLS 1.3 en tránsito y cumplimiento completo de ISO-27001, SOC2 Tipo II, HIPAA y RGPD.',
      },
      {
        id: 'faq-3',
        question: '¿Puede VGT ERP AI funcionar en nuestra nube privada o infraestructura híbrida?',
        answer:
          'Sí. VGT ERP AI puede desplegarse en Microsoft Azure, AWS, Google Cloud Platform o en Kubernetes híbrido on-premise (Azure Arc / Anthos), con resiliencia completa de telemetría en el borde sin conexión.',
      },
      {
        id: 'faq-4',
        question: '¿Cuál es el plazo habitual de despliegue para una empresa con varias plantas?',
        answer:
          'Gracias a los modelos de datos sectoriales preconfigurados, los pilotos estándar tardan de 2 a 4 semanas. El despliegue completo multirregión suele cerrarse en 60 a 90 días.',
      },
      {
        id: 'faq-5',
        question: '¿Qué nivel de disponibilidad y soporte garantiza VGT ERP AI?',
        answer:
          'Garantizamos un SLA del 99,999 % respaldado por equipos CSM dedicados 24/7/365, acceso directo a ingenieros por Slack o Teams y respuesta garantizada en 15 minutos para incidencias P1.',
      },
    ],
  },

  contact: {
    headline: 'Ve tus propios números funcionando con IA',
    bullets: [
      'Funciona tanto si ya tienes ERP como si no',
      'Plan de implantación y estimación de retorno tras la llamada',
    ],
    fields: {
      name: 'Nombre completo',
      namePlaceholder: 'Juan Martínez',
      company: 'Empresa',
      companyPlaceholder: 'VGT Industries',
      email: 'Email corporativo',
      emailPlaceholder: 'tu@empresa.com',
      phone: 'Teléfono',
      phonePlaceholder: '+34 600 000 000',
      situationLabel: '¿Dónde estás hoy?',
      situation: 'Situación actual',
      situationOptions: [
        'Todavía no usamos ningún ERP',
        'Usamos un ERP heredado básico',
        'Queremos dar el salto a un sistema con IA',
      ],
      message: '¿Qué te gustaría resolver primero?',
      messagePlaceholder: 'Planificación de producción, exactitud de inventario, costos...',
    },
    submit: 'Solicitar demostración',
    submitting: 'Enviando...',
    success: 'Solicitud de demostración registrada.',
  },

  footer: {
    tagline:
      'Suite ERP autónoma de nueva generación para logística predictiva, telemetría de planta, submayores multidivisa y CRM con IA.',
    columns: {
      modules: 'Módulos de la plataforma',
      verticals: 'Sectores objetivo',
      enterprise: 'Empresa',
    },
    moduleLinks: [
      'Facturación autónoma',
      'IoT de gestión de planta',
      'Logística predictiva',
      'Pronóstico CRM para dirección',
      'Seguridad multiempresa',
    ],
    verticalLinks: [
      'Fabricación y robótica',
      'Energía y servicios públicos',
      'Salud y farmacia',
      'Transporte y logística',
      'Retail omnicanal',
    ],
    enterpriseLinks: [
      'Alianza con Microsoft',
      'Seguridad y disponibilidad',
      'Reservar demostración técnica',
      'Empleo e investigación',
    ],
    rights: 'Todos los derechos reservados.',
    legal: ['Política de privacidad', 'Términos del servicio', 'Centro de confianza'],
  },

  whatsapp: {
    label: 'Escríbenos por WhatsApp',
    aria: 'Habla con VGT ERP AI por WhatsApp en el',
  },

  campaigns: {
    'first-time': {
      title: 'Tu primer ERP para fabricación y distribución | VGT ERP AI',
      description:
        'Tu primer ERP para fabricación y distribución. Sustituye hojas de cálculo, QuickBooks y papel por inventario, compras, planificación de producción y finanzas en un solo sistema.',
      eyebrow: 'Para equipos que aún no tienen ERP',
      headlineTop: 'Tu primer ERP, sin',
      headlineAccent: 'un proyecto de dos años',
      subhead:
        '¿Sigues llevando la empresa con hojas de cálculo, QuickBooks o papel? VGT ERP AI reúne fabricación, distribución, inventario, compras y planificación de producción en un único sistema con IA, y el primer módulo entra en semanas, no en años.',
      bullets: [
        'No necesitas un ERP previo',
        'Importa desde hojas de cálculo o QuickBooks',
        'Primer módulo en marcha en 2–4 semanas',
      ],
      ctaLabel: 'Reservar diagnóstico de 30 minutos',
    },
    legacy: {
      title: 'Sustituye tu ERP heredado con IA | VGT ERP AI',
      description:
        'Una alternativa más sencilla a NetSuite, SAP Business One y Odoo. Sustituye tu ERP heredado en producción, inventario, compras, cadena de suministro y finanzas, sin recapturar años de datos.',
      eyebrow: 'Para equipos que sustituyen un ERP heredado',
      headlineTop: 'Sustituye el ERP que',
      headlineAccent: 'solo almacena datos',
      subhead:
        'Un ERP heredado registra lo que ya ha pasado. VGT ERP AI predice, recomienda y actúa en planificación de producción, inventario, compras, cadena de suministro y finanzas, e importa tus maestros e histórico para que nadie reteclee años de datos.',
      bullets: [
        'Migra maestros, listas de materiales y saldos',
        'Conectores para SAP, Dynamics 365 y NetSuite',
        'Cambio módulo a módulo, sin big bang',
      ],
      ctaLabel: 'Reservar revisión de migración',
    },
  },

  home: {
    title: 'Software ERP con IA para fabricación y distribución | VGT ERP AI',
    description:
      'Sustituye hojas de cálculo, QuickBooks y papel por un ERP con IA. Inventario, compras, planificación de producción y finanzas para fabricantes y distribuidores.',
  },
};

export default esMX;
