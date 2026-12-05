import {
  TechArgument,
  DecisionRow,
  ClientArchetype,
  Pillar,
  VerticalSolution,
  ConsultingLine,
  DeliverableItem,
  FaqItem,
  TrainingTopicCategory,
} from './types';

export const DESKTOP_ARGUMENTS: TechArgument[] = [
  {
    title: 'Rendimiento Excepcional y Eficiencia Directa',
    badge: 'Directo al Metal',
    pitch:
      'A diferencia de las aplicaciones híbridas pesadas (como Electron) que ejecutan un navegador completo en segundo plano consumiendo gigabytes de memoria RAM, el software de escritorio nativo interactúa directamente con el sistema operativo. Garantiza respuesta inmediata en cálculos intensivos, facturación continua o flujos de caja de alta exigencia.',
    diff: 'Cero retraso de renderizado, tiempos de arranque mínimos y aprovechamiento óptimo de hardware existente.',
  },
  {
    title: 'Acceso Total al Hardware y Periféricos',
    badge: 'Integración Física',
    pitch:
      'Las aplicaciones web operan aisladas dentro de un navegador por seguridad, limitando su control físico. Una aplicación nativa dialoga directamente con lectores de códigos de barras, terminales de pago, impresoras térmicas, básculas industriales, cámaras o controladores serie/USB sin puentes frágiles.',
    diff: 'Comunicación directa por puertos USB/serie, GPU y sistema de archivos local sin intermediarios propensos a fallos.',
  },
  {
    title: 'Autonomía Total (Operación Offline Garantizada)',
    badge: 'Continuidad Operativa',
    pitch:
      'Una caída de conectividad no puede detener la operación en planta, mostrador o almacén. Al alojar la lógica y base de datos local en el equipo o red interna, el sistema opera de manera autónoma y sincroniza cambios automáticamente en cuanto detecta enlace.',
    diff: 'Resiliencia operativa sin dependencia de ancho de banda ni latencia externa para tareas críticas.',
  },
  {
    title: 'Experiencia de Usuario Orgánica (UX Nativa)',
    badge: 'Fluidez Operativa',
    pitch:
      'Adopta atajos de teclado reales, ventanas múltiples y convenciones propias de Windows, macOS o Linux. Al integrarse con la forma en que el personal ya trabaja todos los días, la curva de capacitación cae y la velocidad de captura aumenta.',
    diff: 'Productividad inmediata gracias a atajos nativos, navegación por teclado y respuesta instantánea.',
  },
  {
    title: 'Seguridad y Soberanía Local de los Datos',
    badge: 'Control Interno',
    pitch:
      'En sectores médicos, legales, financieros o de inventario sensible, mantener la lógica y los datos dentro de la red corporativa reduce drásticamente la superficie de exposición en internet y simplifica el cumplimiento normativo interno.',
    diff: 'Menor exposición a ataques web y control completo sobre dónde residen y se respaldan los registros.',
  },
];

export const MOBILE_DECISION_TABLE: DecisionRow[] = [
  {
    goal: 'Validar un producto digital (MVP) con presupuesto contenido y salida rápida a tiendas.',
    tech: 'Híbrida / Multiplataforma',
    badge: 'Híbrida',
    pitch:
      'Publicamos en iOS y Android desde una base de código unificada, acortando tiempos de salida y reduciendo el costo de evolución temprana.',
  },
  {
    goal: 'Experiencia móvil exigente, multimedia, sensores avanzados o máxima fluidez gráfica.',
    tech: 'Nativa de Alto Rendimiento',
    badge: 'Nativa',
    pitch:
      'Aprovechamos el 100% de las capacidades de iOS y Android para interacciones complejas, biometría avanzada y rendimiento sostenido en cualquier gama.',
  },
  {
    goal: 'Herramientas internas para repartidores, técnicos de campo, auditores o fuerza comercial.',
    tech: 'Móvil Offline-First Sincronizada',
    badge: 'Nativa',
    pitch:
      'Su equipo captura formularios, fotografías y firmas en zonas sin cobertura y la aplicación sincroniza todo de forma segura al recuperar señal.',
  },
];

export const WEB_VALUE_TABLE = [
  {
    attribute: 'Time-to-Market Acelerado',
    meaning:
      'Construimos y desplegamos plataformas web iterativas para que su empresa o emprendimiento comience a validar y facturar sin esperas de aprobación en tiendas.',
  },
  {
    attribute: 'Arquitectura Ligera para el Usuario',
    meaning:
      'La lógica crítica y el procesamiento ocurren en servidores controlados; el usuario solo necesita un navegador actualizado desde cualquier equipo.',
  },
  {
    attribute: 'Actualizaciones Centralizadas e Invisibles',
    meaning:
      'Cada mejora o corrección llega al instante a toda su organización o base de clientes sin instalaciones manuales ni fricción operativa.',
  },
  {
    attribute: 'Acceso Inmediato y Visibilidad Orgánica',
    meaning:
      'Un enlace basta para operar o atender clientes, con soporte nativo para indexación SEO, pasarelas de pago y canales de mensajería.',
  },
];

export const DEVELOPMENT_CLIENT_ARCHETYPES: ClientArchetype[] = [
  {
    id: 'founder-mvp',
    profile: 'Emprendedores y Fundadores',
    stage: 'Proyecto desde cero (Idea a Producto)',
    situation:
      'Llegan con una tesis de negocio clara (app móvil, plataforma SaaS o marketplace) y necesitan convertirla en un producto funcional para captar primeros clientes o inversionistas.',
    riskToAvoid:
      'Gastar meses y presupuesto en funcionalidades accesorias o quedar atrapado en prototipos no-code que colapsan al primer crecimiento real.',
    howWeHelp:
      'Definimos el alcance mínimo viable con rigor técnico, entregamos código limpio con propiedad intelectual 100% suya y arquitectura lista para iterar con métricas reales.',
    recommendedPath: 'Sistemas Web o Móvil Multiplataforma por hitos quincenales',
  },
  {
    id: 'rescue-project',
    profile: 'Empresas con Proyecto Iniciado',
    stage: 'Rescate, Auditoría y Continuidad',
    situation:
      'Ya invirtieron en un desarrollo previo que quedó inconcluso, presenta fallos frecuentes, carece de documentación o el proveedor original ya no puede continuarlo.',
    riskToAvoid:
      'Descartar toda la inversión sin diagnóstico o seguir parchando sobre una base rota que multiplica los errores en producción.',
    howWeHelp:
      'Auditamos el código existente en días, aislamos qué sirve y qué debe reescribirse, estabilizamos los módulos críticos y retomamos el roadmap de entregas.',
    recommendedPath: 'Evaluación técnica de repositorio + Plan de estabilización y cierre',
  },
  {
    id: 'smb-operations',
    profile: 'Negocios en Crecimiento y PyMEs',
    stage: 'Digitalización o Hardware Especializado',
    situation:
      'Operan con hojas de cálculo desbordadas, software genérico rígido o necesitan una herramienta de escritorio conectada a básculas, lectores, impresoras o trabajo sin red.',
    riskToAvoid:
      'Adaptar el negocio a un software enlatado que no respeta sus reglas comerciales o depender de herramientas web en sitios sin internet estable.',
    howWeHelp:
      'Construimos sistemas de información hechos a la medida de su flujo real, ya sea un portal administrativo web, app de campo o software de escritorio nativo.',
    recommendedPath: 'Mapeo operativo + Desarrollo a la medida Web o Escritorio Nativo',
  },
];

export const DEVELOPMENT_DELIVERABLES: DeliverableItem[] = [
  {
    phase: '01. Definición',
    title: 'Alcance Funcional y Arquitectura Base',
    description:
      'Antes de escribir código aterrizamos flujos de usuario, reglas de negocio, modelo de datos y plataforma óptima según presupuesto y entorno.',
    artifact: 'Documento de alcance, modelo de datos y mapa de pantallas',
  },
  {
    phase: '02. Construcción',
    title: 'Entregas Iterativas Verificables',
    description:
      'Avanzamos en ciclos cortos con demos reales sobre entorno de pruebas para validar cada módulo operativo antes de avanzar al siguiente.',
    artifact: 'Repositorio privado, entorno de staging y avances semanales',
  },
  {
    phase: '03. Calidad',
    title: 'Pruebas Funcionales, Seguridad y Desempeño',
    description:
      'Validamos flujos críticos, manejo de errores, permisos de usuario y comportamiento bajo carga o desconexión antes de salir a producción.',
    artifact: 'Checklist de QA, pruebas de regresión y validación de seguridad',
  },
  {
    phase: '04. Despliegue',
    title: 'Puesta en Producción y Transferencia',
    description:
      'Publicamos en sus servidores, nube o tiendas de aplicaciones, capacitamos a los administradores y entregamos documentación técnica completa.',
    artifact: 'Código fuente completo, manual operativo y soporte post-lanzamiento',
  },
];

export const DEVELOPMENT_FAQS: FaqItem[] = [
  {
    question: '¿El código fuente y la propiedad intelectual quedan a mi nombre?',
    answer:
      'Sí. Desde el inicio el código se aloja bajo control claro y al concluir el proyecto se entrega la propiedad intelectual íntegra, sin licencias ocultas ni dependencia obligatoria con Pixaco.',
  },
  {
    question: 'Ya empecé mi app o sistema con otro equipo y quedó a medias, ¿pueden tomarlo?',
    answer:
      'Sí. Realizamos una revisión técnica inicial del repositorio, base de datos e infraestructura actual para decirle con honestidad si conviene rescatar y completar esa base o reconstruir módulos puntuales.',
  },
  {
    question: 'Soy emprendedor y aún no tengo especificaciones técnicas cerradas, ¿cómo empezamos?',
    answer:
      'No necesita llegar con diagramas técnicos. En la sesión inicial traducimos su idea de negocio en un plan claro de producto viable (MVP), priorizando qué construir primero para validar con usuarios reales sin gastar de más.',
  },
  {
    question: '¿Cómo sé si mi proyecto requiere app móvil nativa, híbrida, web o escritorio?',
    answer:
      'Depende de tres variables concretas: necesidad de acceso a hardware o modo sin internet, frecuencia de uso y presupuesto disponible. En la llamada exploratoria evaluamos su caso y recomendamos la opción más rentable a mediano plazo.',
  },
];

export const PILLARS: Pillar[] = [
  {
    id: 'pillar-1',
    title: 'Acompañamiento Estratégico y Co-creación',
    description:
      'No empezamos escribiendo código; empezamos entendiendo la economía y las restricciones reales de su operación. Nos integramos con sus líderes técnicos y operativos para mitigar riesgos antes de construir.',
    icon: 'Compass',
    benefits: [
      'Levantamiento profundo de procesos',
      'Mitigación temprana de riesgos',
      'Roadmap técnico por fases de valor',
      'Alineación con KPIs operativos',
    ],
  },
  {
    id: 'pillar-2',
    title: 'Arquitectura Estructural y Alta Disponibilidad',
    description:
      'Evaluamos carga concurrente, integraciones críticas y tolerancia a fallos para elegir el diseño adecuado (monolito modular, arquitectura orientada a eventos o microservicios) sin complejidad innecesaria.',
    icon: 'Layers',
    benefits: [
      'Tolerancia a fallos y recuperación',
      'Contratos de API bien versionados',
      'Observabilidad y trazabilidad real',
      'Mantenibilidad a largo plazo',
    ],
  },
  {
    id: 'pillar-3',
    title: 'Traducción Fiel de Reglas de Negocio',
    description:
      'Sus ventajas competitivas viven en reglas fiscales, tarifarias, logísticas o de aprobación propias. Las abstraemos en motores lógicos auditables que eliminan captura repetitiva y error humano.',
    icon: 'CodeXml',
    benefits: [
      'Modelado exacto de flujos internos',
      'Validaciones automáticas de negocio',
      'Auditoría completa por transacción',
      'Reducción drástica de reprocesos',
    ],
  },
  {
    id: 'pillar-4',
    title: 'Stack Maduro y Seguridad de Grado Enterprise',
    description:
      'Seleccionamos tecnologías consolidadas con soporte a largo plazo, control de acceso basado en roles, cifrado en tránsito y reposo, y prácticas estrictas de resguardo de datos sensibles.',
    icon: 'ShieldAlert',
    benefits: [
      'Control granular de permisos (RBAC)',
      'Cifrado TLS y protección de secretos',
      'Respaldo automatizado verificable',
      'Protección de inversión tecnológica',
    ],
  },
  {
    id: 'pillar-5',
    title: 'Despliegue Flexible: On-Premise, Cloud o Híbrido',
    description:
      'Materializamos su ecosistema donde su normativa o infraestructura lo exija: servidores propios On-Premise para máximo aislamiento, nube pública elástica o esquemas híbridos sincronizados.',
    icon: 'Cpu',
    benefits: [
      'On-Premise o Nube AWS/GCP/Azure',
      'Sincronización segura entre sedes',
      'Estrategia omnicanal unificada',
      'Independencia de proveedor',
    ],
  },
];

export const VERTICAL_SOLUTIONS: VerticalSolution[] = [
  {
    category: 'Gestión y Finanzas',
    title: 'Control Administrativo Integrado',
    description:
      'Módulos interconectados para automatización contable, tesorería y gestión de capital humano bajo reglas locales.',
    features: [
      'Contabilidad automatizada con reglas fiscales',
      'Control de cuentas, conciliaciones y flujo',
      'Nómina digital y dispersión controlada',
      'Gestión integral de personal y expedientes',
    ],
  },
  {
    category: 'Operaciones y Suministro',
    title: 'Logística y Abastecimiento de Precisión',
    description:
      'Trazabilidad punta a punta sobre compras, almacenes, lotes y cumplimiento de proveedores.',
    features: [
      'Gestión y evaluación de proveedores',
      'Trazabilidad de materiales y series',
      'Seguimiento de órdenes y entregas en tiempo real',
    ],
  },
  {
    category: 'Productividad en Campo',
    title: 'Fuerza de Trabajo en Movimiento',
    description:
      'Herramientas móviles offline-first para cuadrillas, inspectores, técnicos y vendedores en ruta.',
    features: [
      'Levantamiento de órdenes sin conexión',
      'Optimización de despachos e itinerarios',
      'Evidencia fotográfica, firma y georreferencia',
    ],
  },
  {
    category: 'Procesos y Telemetría',
    title: 'Supervisión Industrial y Comercial',
    description:
      'Integración con sensores, básculas, PLCs y dispositivos de planta para monitoreo operativo continuo.',
    features: [
      'Lectura y telemetría de dispositivos físicos',
      'Alertamiento temprano ante desviaciones',
      'Tableros centralizados de planta y sucursales',
    ],
  },
  {
    category: 'Seguridad y Operación Crítica',
    title: 'Control de Acceso y Resguardo',
    description:
      'Sistemas de alta confiabilidad orientados a proteger instalaciones, activos críticos y bitácoras sensibles.',
    features: [
      'Control de acceso y asistencia biométrica',
      'Bitácoras inmutables de incidentes y rondines',
      'Integración con cámaras y monitoreo perimetral',
    ],
  },
];

export const ENGINEERING_DELIVERABLES: DeliverableItem[] = [
  {
    phase: '01. Arquitectura',
    title: 'Diseño de Sistemas y Topología (C4)',
    description:
      'Documentamos contextos, contenedores, flujos de datos, puntos de falla y estrategia de despliegue antes de comprometer desarrollo.',
    artifact: 'Diagramas de arquitectura C4, ADR y topología de red',
  },
  {
    phase: '02. Integración',
    title: 'Contratos de APIs y Conectores Enterprise',
    description:
      'Aseguramos comunicación ordenada entre ERP, CRM, hardware industrial y nuevos módulos mediante especificaciones formales.',
    artifact: 'Especificaciones OpenAPI, webhooks seguros y colas de mensajería',
  },
  {
    phase: '03. Resiliencia',
    title: 'Pruebas de Carga, Seguridad y Recuperación',
    description:
      'Sometemos los servicios a pruebas de concurrencia, revisión de vulnerabilidades y simulacros de respaldo y restauración.',
    artifact: 'Reporte de estrés, política de backups y plan de continuidad',
  },
  {
    phase: '04. Operación',
    title: 'Infraestructura como Código y Observabilidad',
    description:
      'Entregamos entornos reproducibles con métricas, logs centralizados y alertas accionables para su equipo de sistemas.',
    artifact: 'Scripts IaC/Docker, pipelines CI/CD y tableros de monitoreo',
  },
];

export const ENGINEERING_FAQS: FaqItem[] = [
  {
    question: '¿Pueden integrar un nuevo sistema con nuestro ERP o base de datos actual sin detener la operación?',
    answer:
      'Sí. Diseñamos capas de integración y sincronización controlada (APIs puente, colas transaccionales o replicación) para convivir con su núcleo actual sin interrupciones ni pérdida de consistencia.',
  },
  {
    question: '¿Trabajan con infraestructura On-Premise por políticas internas de seguridad?',
    answer:
      'Sí. Diseñamos arquitecturas que corren íntegramente en sus servidores físicos o nube privada virtual, manteniendo llaves, bases de datos y tráfico dentro de su perímetro corporativo.',
  },
  {
    question: '¿Cómo garantizan que el sistema no dependa de una sola persona si crece el equipo interno?',
    answer:
      'Aplicamos arquitectura modular limpia, pruebas automatizadas, pipelines reproducibles y documentación viva (ADRs y OpenAPI) para que su propio departamento de TI pueda operar y escalar el sistema.',
  },
];

export const CONSULTING_LINES: ConsultingLine[] = [
  {
    id: 'line-1',
    title: 'Auditoría de Arquitectura e Ingeniería de Soluciones',
    challenge:
      'El sistema actual creció sin gobierno técnico: cada cambio rompe módulos vecinos, nadie conoce el impacto real y escalar se volvió costoso.',
    solution:
      'Auditamos topología, acoplamientos y riesgos operativos para entregar una arquitectura objetivo modular y un plan ejecutable de transición por fases.',
    scope: [
      'Diagnóstico de cuellos de botella',
      'Evaluación de seguridad y permisos',
      'Diseño de arquitectura objetivo',
      'Hoja de ruta de transición sin paros',
    ],
  },
  {
    id: 'line-2',
    title: 'Modernización de Infraestructura y Estrategia Cloud',
    challenge:
      'Costos de nube descontrolados, despliegues manuales propensos a error o incertidumbre entre operar On-Premise, nube pública o esquema híbrido.',
    solution:
      'Diseñamos la estrategia de infraestructura alineada al volumen real del negocio, automatizando despliegues, respaldos y recuperación ante desastres.',
    scope: [
      'Evaluación On-Premise vs Cloud/Híbrido',
      'Optimización de costos de cómputo y BD',
      'Automatización CI/CD e Infraestructura',
      'Plan de recuperación ante desastres (DRP)',
    ],
  },
  {
    id: 'line-3',
    title: 'Optimización, Depuración y Refactorización de Código',
    challenge:
      'Aplicaciones lentas en horas pico, fugas de memoria, bloqueos de base de datos y deuda técnica acumulada que frena nuevas entregas.',
    solution:
      'Ejecutamos perfilado técnico profundo sobre consultas SQL, ciclos críticos y consumo de recursos, entregando correcciones priorizadas por impacto.',
    scope: [
      'Perfilado de memoria y CPU',
      'Optimización de consultas e índices SQL',
      'Refactorización de módulos críticos',
      'Benchmarking bajo carga real',
    ],
  },
  {
    id: 'line-4',
    title: 'Mitigación y Migración de Sistemas Legacy',
    challenge:
      'El núcleo operativo corre sobre tecnología obsoleta que nadie se atreve a tocar, pero impide integrar canales web, móviles o analítica moderna.',
    solution:
      'Aplicamos estrategias graduales de encapsulamiento vía APIs y patrón Strangler Fig para modernizar capacidades sin apagar el negocio ni perder datos.',
    scope: [
      'Mapeo de dependencias heredadas',
      'Encapsulamiento con APIs modernas',
      'Migración gradual (Strangler Fig)',
      'Validación e integridad de datos históricos',
    ],
  },
  {
    id: 'line-5',
    title: 'Integración Segura de Inteligencia Artificial',
    challenge:
      'Presión directiva por adoptar IA sin claridad sobre retorno real, privacidad de datos corporativos ni gobernanza para el equipo técnico.',
    solution:
      'Evaluamos casos de uso con impacto medible (automatización documental, búsqueda interna, soporte operativo) y guiamos la adopción segura en ingeniería.',
    scope: [
      'Casos de uso con ROI verificable',
      'Privacidad y resguardo de datos propios',
      'Flujos de procesamiento documental',
      'Gobernanza de IA para equipos de TI',
    ],
  },
];

export const CONSULTING_DELIVERABLES: DeliverableItem[] = [
  {
    phase: '01. Inmersión',
    title: 'Entrevistas Técnicas y Lectura de Entorno',
    description:
      'Revisamos repositorios, logs de incidentes, métricas de base de datos y dolores operativos junto a sus responsables internos.',
    artifact: 'Mapa de hallazgos críticos y matriz de riesgos',
  },
  {
    phase: '02. Diagnóstico',
    title: 'Informe Ejecutivo y Dictamen Técnico',
    description:
      'Traducimos los hallazgos profundos en impacto económico, vulnerabilidades prioritarias y opciones técnicas comparadas.',
    artifact: 'Dictamen de arquitectura y comparativa de escenarios',
  },
  {
    phase: '03. Hoja de Ruta',
    title: 'Plan de Acción Priorizado por Impacto',
    description:
      'Definimos acciones inmediatas de estabilización (quick wins) y proyectos estructurales a mediano plazo con criterios claros de éxito.',
    artifact: 'Roadmap técnico escalonado y criterios de ejecución',
  },
];

export const CONSULTING_FAQS: FaqItem[] = [
  {
    question: '¿La consultoría nos obliga a contratar el desarrollo posterior con Pixaco?',
    answer:
      'No. Los entregables de auditoría y arquitectura están diseñados para que pueda ejecutarlos su propio equipo interno, un tercero o nosotros si decide delegar la implementación.',
  },
  {
    question: '¿Por qué no ofrecen un diagnóstico automático instantáneo con precio cerrado?',
    answer:
      'Cada sistema empresarial tiene restricciones únicas de legado, regulación y operación. Un formulario genérico solo produciría cifras irreales; por eso recopilamos un brief técnico serio y lo revisamos directamente con un ingeniero.',
  },
  {
    question: '¿Pueden firmar acuerdos de confidencialidad (NDA) antes de revisar nuestro código o servidores?',
    answer:
      'Sí. Todas nuestras sesiones de evaluación técnica y auditorías parten bajo acuerdo formal de confidencialidad y acceso controlado.',
  },
];

export const TRAINING_TOPICS: TrainingTopicCategory[] = [
  {
    category: 'Desarrollo',
    description:
      'Construcción de software mantenible, patrones de arquitectura y decisiones tecnológicas pragmáticas.',
    audience: 'Desarrolladores Mid/Senior y Líderes Técnicos',
    topics: [
      'Clean Architecture aplicada a proyectos reales',
      'React & TypeScript avanzado para aplicaciones complejas',
      'Criterios técnicos: Nativo vs Multiplataforma vs Web',
      'APIs robustas y manejo de errores con Node.js',
    ],
  },
  {
    category: 'Calidad',
    description:
      'Estrategias prácticas para reducir regresiones en producción y elevar la confiabilidad del código.',
    audience: 'Equipos de Desarrollo y QA Engineering',
    topics: [
      'Pruebas unitarias y de integración con foco en negocio',
      'Automatización End-to-End (E2E) en flujos críticos',
      'Code reviews efectivos y detección de deuda técnica',
      'Perfilado de memoria, latencia y cuello de botella',
    ],
  },
  {
    category: 'Integración y Despliegue',
    description:
      'Automatización del ciclo de entrega para pasar de despliegues manuales riesgosos a releases controlados.',
    audience: 'Equipos de Ingeniería, DevOps y Release Managers',
    topics: [
      'Diseño de pipelines CI/CD reproducibles',
      'Flujos de automatización con GitHub Actions',
      'Despliegues con cero tiempo de inactividad',
      'Estrategias de rollback seguro y feature flags',
    ],
  },
  {
    category: 'Infraestructura',
    description:
      'Diseño, contenedorización y observabilidad de sistemas preparados para crecer sin caos operativo.',
    audience: 'SysAdmins, DevOps y Arquitectos de Plataforma',
    topics: [
      'Contenedores en producción (Docker & Orquestación)',
      'Arquitecturas híbridas On-Premise y Cloud',
      'Estrategias ordenadas de migración a la nube',
      'Observabilidad: logs, métricas y alertas accionables',
    ],
  },
  {
    category: 'Almacenamiento de Datos',
    description:
      'Modelado relacional sólido, desempeño de consultas, integridad y continuidad ante fallos.',
    audience: 'Backend Engineers, DBAs y Líderes de Datos',
    topics: [
      'Modelado e indexación avanzada en PostgreSQL / SQL Server',
      'Diagnóstico y optimización de consultas lentas',
      'Patrones de sincronización Offline-First',
      'Estrategias de respaldo, réplica y recuperación',
    ],
  },
];

export const TRAINING_DELIVERY_FORMATS = [
  {
    title: 'Workshops Prácticos In-Company',
    duration: '8 a 24 horas',
    description:
      'Sesiones intensivas orientadas a resolver problemas reales sobre repositorios y arquitectura similares a los de su empresa.',
  },
  {
    title: 'Mentoría Técnica de Acompañamiento',
    duration: 'Ciclos mensuales',
    description:
      'Acompañamiento semanal con arquitectos activos de Pixaco revisando decisiones de diseño, código y entregas de su equipo.',
  },
  {
    title: 'Charlas y Sesiones Ejecutivas',
    duration: '90 a 120 minutos',
    description:
      'Sesiones enfocadas en criterios de inversión, adopción segura de IA, modernización legacy y gestión de riesgo tecnológico.',
  },
];

export const TRAINING_FAQS: FaqItem[] = [
  {
    question: '¿El temario se adapta a nuestro stack actual?',
    answer:
      'Sí. Los módulos mostrados sirven como base, pero en la sesión previa ajustamos ejemplos, ejercicios y profundidad al stack y nivel real de sus ingenieros.',
  },
  {
    question: '¿Podemos trabajar los ejercicios directamente sobre un proyecto interno nuestro?',
    answer:
      'Sí, en la modalidad Workshop In-Company o Mentoría podemos trabajar bajo NDA sobre casos reales de su código para generar impacto inmediato en su operación.',
  },
];

export const DISCOVERY_STARTING_POINTS = [
  {
    id: 'legacy-block',
    title: 'Sistema legacy rígido o crítico',
    detail: 'Operación dependiente de software antiguo con alto costo de mantenimiento o riesgo de falla.',
  },
  {
    id: 'scaling-bottleneck',
    title: 'Plataforma existente con cuellos de botella',
    detail: 'El negocio crece, pero el sistema actual se vuelve lento, inestable o difícil de extender.',
  },
  {
    id: 'new-complex-system',
    title: 'Proyecto nuevo desde cero con complejidad operativa',
    detail: 'Construcción de un sistema administrativo, producto digital o ecosistema conectado a hardware.',
  },
  {
    id: 'rescue-incomplete',
    title: 'Proyecto iniciado que requiere rescate o continuidad',
    detail: 'Desarrollo inconcluso o heredado de otro proveedor que necesita auditoría y cierre.',
  },
];

export const DISCOVERY_CONSTRAINTS = [
  { id: 'offline', label: 'Debe operar sin internet (Offline-First)' },
  { id: 'hardware', label: 'Integración física con hardware o periféricos' },
  { id: 'onpremise', label: 'Datos On-Premise / Normativa estricta' },
  { id: 'erp', label: 'Integración con ERP, contabilidad o APIs existentes' },
  { id: 'concurrency', label: 'Alta concurrencia o operación multi-sucursal' },
  { id: 'mobile-field', label: 'Personal operativo en calle o ruta' },
];

export const DISCOVERY_URGENCIES = [
  {
    id: 'immediate',
    label: 'Crítica / Inmediata',
    description: 'Existe un bloqueo operativo activo o fecha límite comercial cercana.',
  },
  {
    id: 'short-term',
    label: 'Corto plazo (1 a 3 meses)',
    description: 'Buscamos iniciar análisis y ejecución ordenada este trimestre.',
  },
  {
    id: 'roadmap',
    label: 'Planificación estratégica',
    description: 'Evaluando arquitectura, inversión y viabilidad técnica para próximos proyectos.',
  },
];
