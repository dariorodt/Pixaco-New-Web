import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Laptop,
  Smartphone,
  Globe,
  CheckCircle2,
  Zap,
  Layers,
  ChevronDown,
  Calendar,
  ArrowLeft,
  Compass,
} from 'lucide-react';
import {
  DESKTOP_ARGUMENTS,
  MOBILE_DECISION_TABLE,
  WEB_VALUE_TABLE,
  DEVELOPMENT_CLIENT_ARCHETYPES,
  DEVELOPMENT_DELIVERABLES,
  DEVELOPMENT_FAQS,
} from '../data';
import { useNavigation } from '../context/NavigationContext';
import CtaBanner from './CtaBanner';

export default function SoftwareDevelopment() {
  const { navigate, goToConversion } = useNavigation();
  const [activeTab, setActiveTab] = useState<'desktop' | 'mobile' | 'web'>('web');
  const [selectedMobileGoal, setSelectedMobileGoal] = useState<number>(0);
  const [selectedArchetype, setSelectedArchetype] = useState<string>(
    DEVELOPMENT_CLIENT_ARCHETYPES[0].id
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const currentArchetype =
    DEVELOPMENT_CLIENT_ARCHETYPES.find((a) => a.id === selectedArchetype) ||
    DEVELOPMENT_CLIENT_ARCHETYPES[0];

  return (
    <div className="pt-28 pb-24 bg-brand-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Page Header */}
        <div className="space-y-6">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-brand-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Inicio / Desarrollo de Software</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-4">
              <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
                DESARROLLO DE PRODUCTOS Y SISTEMAS A LA MEDIDA
              </span>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight leading-tight text-balance">
                Construcción Desde Cero o Rescate de Proyectos en Marcha
              </h1>
              <p className="font-sans text-base sm:text-lg text-gray-300 leading-relaxed max-w-3xl">
                Acompañamos tanto a emprendedores que necesitan transformar una idea en su primer producto real como a negocios que ya iniciaron un sistema y requieren criterio técnico para completarlo, estabilizarlo o conectarlo con hardware operativo.
              </p>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                onClick={() =>
                  goToConversion({
                    serviceFocus: 'Desarrollo de Software',
                    preferredMode: 'schedule',
                    contextSummary: `Consulta de Desarrollo (${currentArchetype.profile}).`,
                  })
                }
                className="w-full sm:w-auto px-6 py-4 rounded-xl font-display text-sm font-bold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-xl shadow-brand-primary/20 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>Agendar Evaluación de Proyecto</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 1: Client Archetypes & Starting Points */}
        <section className="space-y-8">
          <div className="max-w-3xl space-y-2">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
              01. PUNTOS DE PARTIDA REALES
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              ¿En qué punto se encuentra su proyecto hoy?
            </h2>
            <p className="font-sans text-sm sm:text-base text-gray-400 leading-relaxed">
              No todos llegan con especificaciones cerradas. Seleccione el escenario que mejor describe su situación actual para revisar cómo abordamos el proyecto.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 flex flex-col gap-3">
              {DEVELOPMENT_CLIENT_ARCHETYPES.map((item) => {
                const active = item.id === selectedArchetype;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedArchetype(item.id)}
                    className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                      active
                        ? 'bg-brand-card border-brand-primary text-white'
                        : 'bg-brand-card/40 border-brand-border text-gray-300 hover:bg-brand-card/70'
                    }`}
                  >
                    <span className="font-mono text-[11px] text-brand-primary block">
                      {item.stage}
                    </span>
                    <span className="font-display font-bold text-base block">
                      {item.profile}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-brand-card border border-brand-border p-6 sm:p-8 flex flex-col justify-between gap-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentArchetype.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-brand-border/60">
                    <div>
                      <span className="font-mono text-xs text-brand-secondary block mb-1">
                        {currentArchetype.stage}
                      </span>
                      <h3 className="font-display font-bold text-xl text-white">
                        {currentArchetype.profile}
                      </h3>
                    </div>
                    <Compass className="w-5 h-5 text-brand-primary shrink-0" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <span className="font-mono text-xs text-gray-400 block">
                        Situación habitual
                      </span>
                      <p className="font-sans text-sm text-gray-300 leading-relaxed">
                        {currentArchetype.situation}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <span className="font-mono text-xs text-red-400 block">
                        Riesgo a evitar
                      </span>
                      <p className="font-sans text-sm text-gray-300 leading-relaxed">
                        {currentArchetype.riskToAvoid}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-brand-dark/80 border border-brand-border space-y-2">
                    <span className="font-mono text-xs text-brand-primary font-semibold block">
                      Cómo lo ejecutamos en Pixaco
                    </span>
                    <p className="font-sans text-sm text-gray-200 leading-relaxed">
                      {currentArchetype.howWeHelp}
                    </p>
                    <p className="font-mono text-xs text-brand-secondary pt-1">
                      Ruta sugerida: {currentArchetype.recommendedPath}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="pt-4 border-t border-brand-border/60 flex flex-wrap items-center justify-between gap-3">
                <span className="font-sans text-xs text-gray-400">
                  Evaluamos viabilidad, alcance realista y plataforma ideal en una primera llamada.
                </span>
                <button
                  onClick={() =>
                    goToConversion({
                      serviceFocus: 'Desarrollo de Software',
                      preferredMode: 'schedule',
                      contextSummary: `Perfil: ${currentArchetype.profile} (${currentArchetype.stage}).`,
                    })
                  }
                  className="px-4 py-2.5 rounded-xl bg-brand-primary/15 border border-brand-primary/40 hover:bg-brand-primary/25 text-xs font-display font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Revisar mi caso en sesión →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Platform Explorer (Web, Mobile, Desktop) */}
        <section className="space-y-10 pt-8 border-t border-brand-border/50">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
                02. ELECCIÓN DE PLATAFORMA
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
                Web, Móvil o Escritorio Nativo según el Entorno Real
              </h2>
            </div>

            <div className="flex p-1 bg-brand-card rounded-xl border border-brand-border w-fit">
              <button
                onClick={() => setActiveTab('web')}
                className={`flex items-center gap-2 py-2.5 px-4 rounded-lg font-display text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'web'
                    ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Globe className="w-4 h-4" />
                <span>Sistemas Web</span>
              </button>

              <button
                onClick={() => setActiveTab('mobile')}
                className={`flex items-center gap-2 py-2.5 px-4 rounded-lg font-display text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'mobile'
                    ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Móvil</span>
              </button>

              <button
                onClick={() => setActiveTab('desktop')}
                className={`flex items-center gap-2 py-2.5 px-4 rounded-lg font-display text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'desktop'
                    ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Laptop className="w-4 h-4" />
                <span>Escritorio Nativo</span>
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'desktop' && (
              <motion.div
                key="desktop-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
              >
                <div className="lg:col-span-5 space-y-6">
                  <span className="font-mono text-xs text-brand-primary font-semibold block">
                    RENDIMIENTO Y CONTROL FÍSICO
                  </span>
                  <h3 className="font-display font-bold text-2xl text-white">
                    ¿Cuándo conviene una App de Escritorio Nativa?
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed">
                    Cuando el software es la herramienta de trabajo principal en mostrador, planta, clínica o almacén, y debe responder al instante con o sin conexión y hablar directamente con periféricos.
                  </p>

                  <div className="bg-brand-card rounded-2xl p-6 border border-brand-border space-y-4">
                    <span className="font-display font-bold text-sm text-white block">
                      Comparativa de consumo en operación diaria
                    </span>
                    <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                      <div className="p-3.5 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="text-gray-400 block mb-1">Nativo Pixaco</span>
                        <span className="text-emerald-400 font-mono font-bold text-sm tabular-nums">
                          ~25 MB RAM
                        </span>
                        <span className="text-gray-500 block text-[11px] mt-1">
                          Arranque y captura instantánea
                        </span>
                      </div>
                      <div className="p-3.5 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="text-gray-400 block mb-1">Electron / Navegador</span>
                        <span className="text-red-400 font-mono font-bold text-sm tabular-nums">
                          ~800 MB RAM
                        </span>
                        <span className="text-gray-500 block text-[11px] mt-1">
                          Sobrecarga de motor web
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  {DESKTOP_ARGUMENTS.map((arg, idx) => (
                    <div
                      key={idx}
                      className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-3"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-brand-primary">
                        <span>{arg.badge}</span>
                      </div>
                      <h4 className="font-display font-bold text-lg text-white">
                        {arg.title}
                      </h4>
                      <p className="font-sans text-sm text-gray-300 leading-relaxed">
                        {arg.pitch}
                      </p>
                      <div className="pt-3 border-t border-brand-border/60 text-xs font-sans text-gray-400">
                        <span className="font-mono text-brand-secondary font-semibold mr-2">
                          Impacto directo:
                        </span>
                        {arg.diff}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'mobile' && (
              <motion.div
                key="mobile-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
              >
                <div className="lg:col-span-5 space-y-6">
                  <span className="font-mono text-xs text-brand-secondary font-semibold block">
                    PRODUCTOS MÓVILES Y OPERACIÓN EN RUTA
                  </span>
                  <h3 className="font-display font-bold text-2xl text-white">
                    Nativa vs. Multiplataforma según su etapa
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed">
                    Para fundadores que validan producto, una base multiplataforma reduce tiempo y presupuesto inicial a la mitad. Para hardware específico o trabajo offline complejo, el enfoque nativo evita cuellos de botella.
                  </p>

                  <div className="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-4">
                    <span className="font-display font-bold text-sm text-white block">
                      Seleccione su escenario móvil
                    </span>
                    <div className="space-y-2">
                      {MOBILE_DECISION_TABLE.map((row, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedMobileGoal(idx)}
                          className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                            selectedMobileGoal === idx
                              ? 'bg-brand-dark border-brand-secondary text-white'
                              : 'bg-brand-dark/40 border-brand-border text-gray-400 hover:text-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-sans text-xs font-medium">{row.goal}</span>
                            <span className="font-mono text-[11px] text-brand-secondary shrink-0">
                              {row.badge}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="p-4 bg-brand-dark rounded-xl border border-brand-border text-xs font-sans text-gray-300 leading-relaxed">
                      <span className="font-mono text-brand-primary font-semibold block mb-1">
                        Criterio Pixaco · {MOBILE_DECISION_TABLE[selectedMobileGoal].tech}
                      </span>
                      {MOBILE_DECISION_TABLE[selectedMobileGoal].pitch}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                        <Zap className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-bold text-lg text-white">
                          Desarrollo Móvil Nativo (iOS y Android)
                        </h4>
                        <span className="font-mono text-xs text-brand-primary">
                          Hardware complejo · Offline-First · Máxima fluidez
                        </span>
                      </div>
                    </div>
                    <p className="font-sans text-sm text-gray-300 leading-relaxed">
                      Ideal cuando la app exige sincronización robusta sin señal, escaneo continuo, biometría avanzada, Bluetooth industrial o experiencia de marca sin concesiones.
                    </p>
                    <ul className="space-y-2 text-xs sm:text-sm text-gray-400">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-primary shrink-0" />
                        <span>Desempeño estable incluso en equipos de gama media en campo.</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-primary shrink-0" />
                        <span>Acceso directo a APIs del sistema operativo sin capas intermedias.</span>
                      </li>
                    </ul>
                  </div>

                  <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-secondary/10 flex items-center justify-center text-brand-secondary">
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-bold text-lg text-white">
                          Multiplataforma Estratégica (Base Única)
                        </h4>
                        <span className="font-mono text-xs text-brand-secondary">
                          Ideal para MVPs · Startups · Portales móviles de clientes
                        </span>
                      </div>
                    </div>
                    <p className="font-sans text-sm text-gray-300 leading-relaxed">
                      Un solo código fuente compilado para App Store y Google Play. Permite iterar funciones rápido con feedback real de usuarios manteniendo un presupuesto controlado.
                    </p>
                    <ul className="space-y-2 text-xs sm:text-sm text-gray-400">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-secondary shrink-0" />
                        <span>Lanzamiento simultáneo en ambas tiendas reduciendo costo de mantenimiento.</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-secondary shrink-0" />
                        <span>Arquitectura limpia lista para crecer cuando el producto gane tracción.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'web' && (
              <motion.div
                key="web-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
              >
                <div className="lg:col-span-5 space-y-6">
                  <span className="font-mono text-xs text-brand-primary font-semibold block">
                    ACCESO INMEDIATO Y ESCALABILIDAD
                  </span>
                  <h3 className="font-display font-bold text-2xl text-white">
                    Sistemas Web y Plataformas SaaS sin Fricción
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed">
                    La ruta más eficiente para sistemas internos de gestión, portales de clientes o plataformas digitales de negocio accesibles desde cualquier navegador.
                  </p>

                  <div className="space-y-3">
                    {WEB_VALUE_TABLE.map((val, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-brand-card rounded-xl border border-brand-border"
                      >
                        <span className="font-display font-bold text-sm text-white block mb-1">
                          {val.attribute}
                        </span>
                        <p className="font-sans text-xs text-gray-400 leading-relaxed">
                          {val.meaning}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4">
                    <span className="font-mono text-xs text-brand-primary block">
                      Operación Interna Centralizada
                    </span>
                    <h4 className="font-display font-bold text-xl text-white">
                      Sistemas de Información Corporativos (ERP / Backoffice)
                    </h4>
                    <p className="font-sans text-sm text-gray-300 leading-relaxed">
                      Reemplace hojas de cálculo dispersas y procesos manuales por una plataforma web centralizada con roles, bitácoras, aprobaciones e indicadores en tiempo real.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-gray-300">
                      <div className="p-3 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="font-mono text-brand-primary font-semibold block mb-1">
                          Despliegue
                        </span>
                        <span>Actualización instantánea sin instalar por equipo.</span>
                      </div>
                      <div className="p-3 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="font-mono text-brand-primary font-semibold block mb-1">
                          Gobierno
                        </span>
                        <span>Permisos por rol y trazabilidad de cada cambio.</span>
                      </div>
                      <div className="p-3 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="font-mono text-brand-primary font-semibold block mb-1">
                          Integración
                        </span>
                        <span>Facturación, bancos y reportes exportables.</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4">
                    <span className="font-mono text-xs text-brand-secondary block">
                      Productos Digitales y Portales Externos
                    </span>
                    <h4 className="font-display font-bold text-xl text-white">
                      Plataformas SaaS, Marketplaces y Portales de Cliente
                    </h4>
                    <p className="font-sans text-sm text-gray-300 leading-relaxed">
                      Diseñados para emprendedores y empresas que monetizan servicios en línea: carga rápida, SEO técnico, pagos recurrentes y flujos de alta conversión.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-gray-300">
                      <div className="p-3 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="font-mono text-brand-secondary font-semibold block mb-1">
                          Visibilidad
                        </span>
                        <span>Arquitectura indexable para captar tráfico orgánico.</span>
                      </div>
                      <div className="p-3 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="font-mono text-brand-secondary font-semibold block mb-1">
                          Cobranza
                        </span>
                        <span>Pasarelas de pago, suscripciones y notificaciones.</span>
                      </div>
                      <div className="p-3 bg-brand-dark rounded-xl border border-brand-border">
                        <span className="font-mono text-brand-secondary font-semibold block mb-1">
                          Escalabilidad
                        </span>
                        <span>Base modular lista para crecer con nuevos módulos.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Semantic AEO Comparison Matrix */}
          <div className="rounded-2xl bg-brand-card border border-brand-border overflow-hidden">
            <div className="px-6 py-4 border-b border-brand-border/80">
              <h3 className="font-display font-bold text-lg text-white">
                Matriz Comparativa de Plataformas por Escenario Operativo
              </h3>
              <p className="font-sans text-xs text-gray-400 mt-1">
                Criterios objetivos utilizados por Pixaco para recomendar Web, Móvil o Escritorio Nativo.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <caption className="sr-only">
                  Comparativa entre Sistemas Web, Aplicaciones Móviles y Escritorio Nativo
                </caption>
                <thead>
                  <tr className="border-b border-brand-border/80 bg-brand-dark/60 font-mono text-[11px] text-gray-300">
                    <th scope="col" className="py-3.5 px-5 font-semibold">Plataforma</th>
                    <th scope="col" className="py-3.5 px-5 font-semibold">Escenario ideal</th>
                    <th scope="col" className="py-3.5 px-5 font-semibold">Operación sin red</th>
                    <th scope="col" className="py-3.5 px-5 font-semibold">Acceso a hardware</th>
                    <th scope="col" className="py-3.5 px-5 font-semibold">Velocidad de salida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/50 font-sans text-gray-300">
                  <tr>
                    <th scope="row" className="py-4 px-5 font-display font-bold text-white">
                      Sistemas Web / SaaS
                    </th>
                    <td className="py-4 px-5">Portales, SaaS y gestión interna multi-sede</td>
                    <td className="py-4 px-5">Limitada (caché básico)</td>
                    <td className="py-4 px-5">Restringido al navegador</td>
                    <td className="py-4 px-5 text-brand-primary font-medium">Muy alta (sin tiendas)</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-4 px-5 font-display font-bold text-white">
                      Móvil Multiplataforma
                    </th>
                    <td className="py-4 px-5">MVPs y apps de clientes en iOS y Android</td>
                    <td className="py-4 px-5">Moderada (almacenamiento local)</td>
                    <td className="py-4 px-5">Cámara, GPS, push, biometría</td>
                    <td className="py-4 px-5 text-brand-secondary font-medium">Alta (código único)</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-4 px-5 font-display font-bold text-white">
                      Móvil Nativo
                    </th>
                    <td className="py-4 px-5">Fuerza en ruta, multimedia y sensores críticos</td>
                    <td className="py-4 px-5">Completa (Offline-First)</td>
                    <td className="py-4 px-5">Acceso total nativo y Bluetooth</td>
                    <td className="py-4 px-5">Media (2 bases de código)</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-4 px-5 font-display font-bold text-white">
                      Escritorio Nativo
                    </th>
                    <td className="py-4 px-5">POS, planta, clínicas y cálculo intensivo</td>
                    <td className="py-4 px-5 text-brand-primary font-medium">100% Autónoma</td>
                    <td className="py-4 px-5 text-brand-primary font-medium">USB, serie, básculas, térmicas</td>
                    <td className="py-4 px-5">Media (instalador ligero)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 3: Deliverables by Phase */}
        <section className="space-y-8 pt-8 border-t border-brand-border/50">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
              03. CÓMO TRABAJAMOS Y QUÉ RECIBE
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              Fases de Ejecución y Entregables Verificables
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {DEVELOPMENT_DELIVERABLES.map((item, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-brand-card border border-brand-border flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <span className="font-mono text-xs text-brand-primary font-semibold block">
                    {item.phase}
                  </span>
                  <h3 className="font-display font-bold text-lg text-white">
                    {item.title}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="pt-3 border-t border-brand-border/60">
                  <span className="font-mono text-[11px] text-gray-400 block">
                    Entregable: <span className="text-gray-200">{item.artifact}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Decision FAQs */}
        <section className="space-y-8 pt-8 border-t border-brand-border/50">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
              04. PREGUNTAS CLAVE ANTES DE CONTRATAR
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              Dudas Frecuentes sobre Proyectos Desde Cero o Rescate
            </h2>
          </div>

          <div className="space-y-3 max-w-4xl">
            {DEVELOPMENT_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-brand-card border border-brand-border overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-brand-dark/30 transition-colors"
                  >
                    <span className="font-display font-semibold text-sm sm:text-base text-white">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-brand-primary shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-sm font-sans text-gray-300 leading-relaxed border-t border-brand-border/50">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Contextual CTA */}
        <CtaBanner
          eyebrow="SIGUIENTE PASO"
          title="Conversemos sobre su idea, sistema o proyecto en curso"
          description="Revisamos su punto de partida en una llamada técnica de 30 minutos para definir si conviene iniciar un MVP acotado, rescatar el código actual o diseñar un sistema a la medida."
          primaryLabel="Agendar llamada técnica"
          secondaryLabel="Autorizar contacto"
          serviceFocus="Desarrollo de Software"
          contextSummary={`Solicitud desde página Desarrollo (${currentArchetype.profile} · Plataforma vista: ${activeTab}).`}
        />
      </div>
    </div>
  );
}
