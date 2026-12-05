import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Layers,
  Code2,
  Shield,
  Cpu,
  Database,
  Server,
  Check,
  Network,
  Globe,
  Laptop,
  Smartphone,
  ArrowLeft,
  Calendar,
  ChevronDown,
} from 'lucide-react';
import {
  PILLARS,
  VERTICAL_SOLUTIONS,
  ENGINEERING_DELIVERABLES,
  ENGINEERING_FAQS,
} from '../data';
import { useNavigation } from '../context/NavigationContext';
import CtaBanner from './CtaBanner';

export default function EnterpriseEngineering() {
  const { navigate, goToConversion } = useNavigation();
  const [activePillar, setActivePillar] = useState<string>('pillar-1');
  const [selectedSolutionIdx, setSelectedSolutionIdx] = useState<number>(0);
  const [deployMode, setDeployMode] = useState<'cloud' | 'onpremise'>('cloud');
  const [platformTarget, setPlatformTarget] = useState<'web' | 'desktop' | 'mobile'>('web');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const getPillarIcon = (iconName: string) => {
    switch (iconName) {
      case 'Compass':
        return <Compass className="w-5 h-5" />;
      case 'Layers':
        return <Layers className="w-5 h-5" />;
      case 'CodeXml':
        return <Code2 className="w-5 h-5" />;
      case 'ShieldAlert':
        return <Shield className="w-5 h-5" />;
      default:
        return <Cpu className="w-5 h-5" />;
    }
  };

  const currentPillarData = PILLARS.find((p) => p.id === activePillar);

  return (
    <div className="pt-28 pb-24 bg-gradient-to-b from-brand-dark to-[#090d16]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Page Header */}
        <div className="space-y-6">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-brand-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Inicio / Ingeniería Empresarial</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-4">
              <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
                ARQUITECTURA Y ECOSISTEMAS DE GRADO EMPRESARIAL
              </span>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight leading-tight text-balance">
                Sistemas Críticos Diseñados para Durar y Escalar
              </h1>
              <p className="font-sans text-base sm:text-lg text-gray-300 leading-relaxed max-w-3xl">
                No programamos módulos aislados. Diseñamos arquitecturas empresariales tolerantes a fallos, integradas con sus sistemas actuales y desplegables tanto On-Premise como en Nube Híbrida.
              </p>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                onClick={() =>
                  goToConversion({
                    serviceFocus: 'Ingeniería Empresarial',
                    preferredMode: 'schedule',
                    contextSummary: `Interés en arquitectura ${deployMode.toUpperCase()} / módulo ${VERTICAL_SOLUTIONS[selectedSolutionIdx].title}.`,
                  })
                }
                className="w-full sm:w-auto px-6 py-4 rounded-xl font-display text-sm font-bold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-xl shadow-brand-primary/20 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>Agendar Revisión de Arquitectura</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 1: 5 Strategic Pillars + Ecosystem Simulator */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-mono text-xs text-brand-primary tracking-wider uppercase font-semibold block">
              01. Cinco Pilares Estructurales
            </span>
            <div className="space-y-2">
              {PILLARS.map((pillar) => (
                <button
                  key={pillar.id}
                  onClick={() => setActivePillar(pillar.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                    activePillar === pillar.id
                      ? 'bg-brand-card border-brand-primary text-white'
                      : 'bg-brand-card/40 border-brand-border/60 text-gray-400 hover:text-gray-200 hover:bg-brand-card/70'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      activePillar === pillar.id
                        ? 'bg-brand-primary/15 text-brand-primary'
                        : 'bg-brand-dark/60 text-gray-500'
                    }`}
                  >
                    {getPillarIcon(pillar.icon)}
                  </div>
                  <span className="font-display font-semibold text-sm leading-snug">
                    {pillar.title}
                  </span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {currentPillarData && (
                <motion.div
                  key={currentPillarData.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4"
                >
                  <p className="font-sans text-sm text-gray-300 leading-relaxed">
                    {currentPillarData.description}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-300 font-sans">
                    {currentPillarData.benefits.map((benefit, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 bg-brand-dark/60 p-2.5 rounded-lg border border-brand-border/60"
                      >
                        <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Block: Interactive Architectural Topology */}
          <div className="lg:col-span-7 bg-brand-card border border-brand-border rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-brand-border/60">
              <div>
                <h2 className="font-display font-bold text-lg text-white">
                  Simulador de Topología Empresarial
                </h2>
                <p className="font-sans text-xs text-gray-400">
                  Alterne entorno de despliegue y canal operativo para visualizar la arquitectura.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <div className="flex p-0.5 bg-brand-dark rounded-lg border border-brand-border">
                  <button
                    onClick={() => setDeployMode('cloud')}
                    className={`px-3 py-1.5 rounded text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      deployMode === 'cloud'
                        ? 'bg-brand-secondary text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Cloud / Híbrido
                  </button>
                  <button
                    onClick={() => setDeployMode('onpremise')}
                    className={`px-3 py-1.5 rounded text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      deployMode === 'onpremise'
                        ? 'bg-brand-primary text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    On-Premise
                  </button>
                </div>

                <div className="flex p-0.5 bg-brand-dark rounded-lg border border-brand-border">
                  {(['web', 'desktop', 'mobile'] as const).map((plat) => (
                    <button
                      key={plat}
                      onClick={() => setPlatformTarget(plat)}
                      className={`px-2.5 py-1.5 rounded text-xs font-mono uppercase transition-colors cursor-pointer ${
                        platformTarget === plat
                          ? 'bg-brand-border text-white font-semibold'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {plat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-brand-dark border border-brand-border/80 rounded-2xl p-6 space-y-6">
              {/* Layer 1: Clients */}
              <div className="text-center space-y-3">
                <span className="font-mono text-[11px] text-gray-400 block uppercase tracking-wider">
                  Capa de Operación Omnicanal
                </span>
                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={() => setPlatformTarget('web')}
                    className={`p-3.5 rounded-xl border transition-colors flex flex-col items-center gap-1.5 cursor-pointer ${
                      platformTarget === 'web'
                        ? 'bg-brand-secondary/15 border-brand-secondary text-white'
                        : 'bg-brand-card/40 border-brand-border/60 text-gray-400'
                    }`}
                  >
                    <Globe className="w-5 h-5" />
                    <span className="font-display font-bold text-xs">Web</span>
                    <span className="font-mono text-[10px] opacity-80">Navegador</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlatformTarget('desktop')}
                    className={`p-3.5 rounded-xl border transition-colors flex flex-col items-center gap-1.5 cursor-pointer ${
                      platformTarget === 'desktop'
                        ? 'bg-brand-primary/15 border-brand-primary text-white'
                        : 'bg-brand-card/40 border-brand-border/60 text-gray-400'
                    }`}
                  >
                    <Laptop className="w-5 h-5" />
                    <span className="font-display font-bold text-xs">Escritorio</span>
                    <span className="font-mono text-[10px] opacity-80">Win / Mac / Linux</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlatformTarget('mobile')}
                    className={`p-3.5 rounded-xl border transition-colors flex flex-col items-center gap-1.5 cursor-pointer ${
                      platformTarget === 'mobile'
                        ? 'bg-brand-secondary/15 border-brand-secondary text-white'
                        : 'bg-brand-card/40 border-brand-border/60 text-gray-400'
                    }`}
                  >
                    <Smartphone className="w-5 h-5" />
                    <span className="font-display font-bold text-xs">Móvil</span>
                    <span className="font-mono text-[10px] opacity-80">iOS / Android</span>
                  </button>
                </div>
              </div>

              {/* Gateway */}
              <div className="flex flex-col items-center">
                <div className="w-px h-5 bg-brand-border" />
                <div className="px-4 py-2 rounded-lg bg-brand-card border border-brand-border flex items-center gap-2 text-xs font-mono text-gray-200">
                  <Shield className="w-4 h-4 text-brand-primary shrink-0" />
                  <span>
                    {platformTarget === 'desktop'
                      ? 'Módulo de Co-procesamiento y Cola Offline'
                      : 'API Gateway · Autenticación RBAC y Cifrado TLS 1.3'}
                  </span>
                </div>
                <div className="w-px h-5 bg-brand-border" />
              </div>

              {/* Core Server */}
              <div className="text-center space-y-2">
                <span className="font-mono text-[11px] text-gray-400 block uppercase tracking-wider">
                  Capa Central de Reglas de Negocio
                </span>
                <div
                  className={`p-4 rounded-xl border max-w-md mx-auto flex items-center justify-between gap-4 ${
                    deployMode === 'cloud'
                      ? 'bg-[#13223b] border-brand-secondary text-white'
                      : 'bg-[#111e2d] border-brand-primary text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <Server
                      className={`w-5 h-5 shrink-0 ${
                        deployMode === 'cloud' ? 'text-brand-secondary' : 'text-brand-primary'
                      }`}
                    />
                    <div>
                      <span className="font-display font-bold text-xs sm:text-sm block">
                        {deployMode === 'cloud'
                          ? 'Nube Privada / Híbrida (AWS, GCP, Azure)'
                          : 'Infraestructura Local On-Premise'}
                      </span>
                      <span className="font-mono text-[11px] text-gray-300 block">
                        {deployMode === 'cloud'
                          ? 'Alta disponibilidad multi-sede y escalado automático'
                          : 'Perímetro interno cerrado y soberanía física de datos'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Data & Sync Layer */}
              <div className="pt-4 border-t border-brand-border/60 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono text-gray-300">
                <div className="flex items-center gap-2.5">
                  <Database className="w-4 h-4 text-brand-primary shrink-0" />
                  <div>
                    <span className="text-gray-400 block text-[10px]">PERSISTENCIA</span>
                    <span>PostgreSQL / SQL Server / Réplica</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Network className="w-4 h-4 text-brand-secondary shrink-0" />
                  <div>
                    <span className="text-gray-400 block text-[10px]">SINCRONIZACIÓN</span>
                    <span>
                      {platformTarget === 'desktop'
                        ? 'Autonomía Offline + Sync Incremental'
                        : 'Conectores ERP y Webhooks Seguros'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Vertical Solutions */}
        <section className="space-y-8 pt-8 border-t border-brand-border/50">
          <div className="max-w-3xl space-y-2">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
              02. DOMINIOS OPERATIVOS
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              Soluciones Verticales Integradas a sus Procesos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {VERTICAL_SOLUTIONS.map((sol, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedSolutionIdx(idx)}
                className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                  selectedSolutionIdx === idx
                    ? 'bg-brand-card border-brand-primary text-white'
                    : 'bg-brand-card/40 border-brand-border/60 text-gray-300 hover:bg-brand-card/70'
                }`}
              >
                <div className="space-y-2">
                  <span
                    className={`font-mono text-[11px] block ${
                      selectedSolutionIdx === idx ? 'text-brand-primary' : 'text-gray-400'
                    }`}
                  >
                    {sol.category}
                  </span>
                  <h3 className="font-display font-bold text-base leading-snug text-white">
                    {sol.title}
                  </h3>
                  <p className="font-sans text-xs text-gray-400 leading-relaxed">
                    {sol.description}
                  </p>
                </div>
                <span className="font-mono text-xs text-brand-secondary">
                  Ver alcance →
                </span>
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-brand-card border border-brand-border space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-border/60 pb-4 gap-2">
              <div>
                <span className="font-mono text-xs text-brand-primary block mb-1">
                  {VERTICAL_SOLUTIONS[selectedSolutionIdx].category}
                </span>
                <h3 className="font-display font-bold text-xl text-white">
                  {VERTICAL_SOLUTIONS[selectedSolutionIdx].title}
                </h3>
              </div>
              <button
                onClick={() =>
                  goToConversion({
                    serviceFocus: 'Ingeniería Empresarial',
                    preferredMode: 'schedule',
                    contextSummary: `Interés en módulo ${VERTICAL_SOLUTIONS[selectedSolutionIdx].title} (${VERTICAL_SOLUTIONS[selectedSolutionIdx].category}).`,
                  })
                }
                className="px-4 py-2 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-display font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Evaluar este módulo para mi empresa
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {VERTICAL_SOLUTIONS[selectedSolutionIdx].features.map((feature, i) => (
                <div
                  key={i}
                  className="p-4 bg-brand-dark/70 rounded-xl border border-brand-border/70 flex items-start gap-2.5"
                >
                  <Check className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                  <span className="font-sans text-xs sm:text-sm text-gray-200 leading-relaxed">
                    {feature}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Engineering Deliverables */}
        <section className="space-y-8 pt-8 border-t border-brand-border/50">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
              03. ENTREGABLES DE INGENIERÍA
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              Rigor Documental y Operativo en Cada Etapa
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {ENGINEERING_DELIVERABLES.map((item, idx) => (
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

        {/* Section 4: FAQs */}
        <section className="space-y-6 pt-8 border-t border-brand-border/50 max-w-4xl">
          <div className="space-y-2">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
              04. CRITERIOS DE INTEGRACIÓN Y SEGURIDAD
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              Preguntas Frecuentes de Ingeniería Empresarial
            </h2>
          </div>

          <div className="space-y-3">
            {ENGINEERING_FAQS.map((faq, idx) => {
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

        <CtaBanner
          eyebrow="ARQUITECTURA A LA MEDIDA"
          title="Revisemos su entorno operativo con un arquitecto de soluciones"
          description="Analizamos sus integraciones actuales, restricciones de red y objetivos de crecimiento para proponer una arquitectura sostenible."
          primaryLabel="Agendar revisión técnica"
          secondaryLabel="Autorizar contacto"
          serviceFocus="Ingeniería Empresarial"
          contextSummary={`Consulta desde Ingeniería Empresarial (Despliegue ${deployMode.toUpperCase()} · Vertical ${VERTICAL_SOLUTIONS[selectedSolutionIdx].title}).`}
        />
      </div>
    </div>
  );
}
