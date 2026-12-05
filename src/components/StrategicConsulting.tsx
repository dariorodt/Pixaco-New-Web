import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  Check,
  ArrowLeft,
  Calendar,
  PhoneCall,
  ChevronDown,
  ClipboardList,
} from 'lucide-react';
import {
  CONSULTING_LINES,
  CONSULTING_DELIVERABLES,
  CONSULTING_FAQS,
  DISCOVERY_STARTING_POINTS,
  DISCOVERY_CONSTRAINTS,
  DISCOVERY_URGENCIES,
} from '../data';
import { useNavigation } from '../context/NavigationContext';
import { DiscoveryBrief } from '../types';
import CtaBanner from './CtaBanner';

export default function StrategicConsulting() {
  const { navigate, updateLeadContext, goToConversion } = useNavigation();

  const [activeLine, setActiveLine] = useState<string>('line-1');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Interactive Technical Discovery Brief state
  const [step, setStep] = useState<number>(0); // 0: intro, 1: starting point, 2: constraints, 3: urgency+notes, 4: brief summary
  const [selectedStartId, setSelectedStartId] = useState<string>('');
  const [selectedConstraints, setSelectedConstraints] = useState<string[]>([]);
  const [selectedUrgencyId, setSelectedUrgencyId] = useState<string>('short-term');
  const [briefNotes, setBriefNotes] = useState<string>('');
  const [generatedBrief, setGeneratedBrief] = useState<DiscoveryBrief | null>(null);

  const currentLineData = CONSULTING_LINES.find((line) => line.id === activeLine);

  const toggleConstraint = (label: string) => {
    setSelectedConstraints((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label]
    );
  };

  const buildBrief = () => {
    const startObj =
      DISCOVERY_STARTING_POINTS.find((s) => s.id === selectedStartId) ||
      DISCOVERY_STARTING_POINTS[0];
    const urgencyObj =
      DISCOVERY_URGENCIES.find((u) => u.id === selectedUrgencyId) ||
      DISCOVERY_URGENCIES[1];

    const specialists = new Set<string>(['Arquitecto de Soluciones Senior']);
    const agenda = new Set<string>([
      `Revisión del estado actual: ${startObj.title}`,
      'Identificación de riesgos técnicos críticos y dependencias',
    ]);

    if (selectedStartId === 'legacy-block' || selectedConstraints.some((c) => c.includes('ERP'))) {
      specialists.add('Especialista en Modernización Legacy e Integraciones');
      agenda.add('Evaluación de estrategia Strangler Fig o encapsulamiento por APIs');
    }
    if (selectedConstraints.some((c) => c.includes('hardware') || c.includes('Offline'))) {
      specialists.add('Ingeniero de Sistemas Nativos y Sincronización Offline');
      agenda.add('Validación de protocolos físicos (USB/Serie) y resiliencia sin red');
    }
    if (selectedConstraints.some((c) => c.includes('On-Premise'))) {
      specialists.add('Arquitecto de Infraestructura Segura y Seguridad');
      agenda.add('Definición de topología On-Premise / Híbrida y control de acceso');
    }
    if (selectedStartId === 'new-complex-system' || selectedStartId === 'rescue-incomplete') {
      specialists.add('Líder Técnico de Producto y Rescate de Código');
      agenda.add('Criterios de alcance viable, auditoría de base existente y roadmap por hitos');
    }

    const brief: DiscoveryBrief = {
      startingPoint: startObj.title,
      constraints: selectedConstraints,
      urgency: urgencyObj.label,
      notes: briefNotes.trim(),
      recommendedSpecialists: Array.from(specialists),
      sessionAgenda: Array.from(agenda),
    };

    setGeneratedBrief(brief);
    updateLeadContext({
      brief,
      serviceFocus: 'Consultoría Tecnológica',
      contextSummary: `Brief Técnico completado (${startObj.title} · Urgencia: ${urgencyObj.label}).`,
    });
    setStep(4);
  };

  const resetBrief = () => {
    setStep(1);
    setSelectedStartId('');
    setSelectedConstraints([]);
    setSelectedUrgencyId('short-term');
    setBriefNotes('');
    setGeneratedBrief(null);
  };

  return (
    <div className="pt-28 pb-24 bg-[#090d16]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Page Header */}
        <div className="space-y-6">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-brand-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Inicio / Consultoría Tecnológica</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-4">
              <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
                AUDITORÍA, MODERNIZACIÓN Y ESTRATEGIA TI
              </span>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight leading-tight text-balance">
                Consultoría Tecnológica para Decisiones de Alto Impacto
              </h1>
              <p className="font-sans text-base sm:text-lg text-gray-300 leading-relaxed max-w-3xl">
                No todo problema se resuelve escribiendo más código. Diagnosticamos cuellos de botella en sistemas legacy, costos de infraestructura, rendimiento degradado y estrategia de IA con rigor de ingeniería.
              </p>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                onClick={() =>
                  goToConversion({
                    serviceFocus: 'Consultoría Tecnológica',
                    preferredMode: 'schedule',
                    contextSummary: `Consulta desde Consultoría (${currentLineData?.title || 'Auditoría General'}).`,
                  })
                }
                className="w-full sm:w-auto px-6 py-4 rounded-xl font-display text-sm font-bold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-xl shadow-brand-primary/20 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>Agendar Sesión de Auditoría</span>
              </button>
            </div>
          </div>
        </div>

        {/* Common Critical Hurdles */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-brand-card border border-brand-border flex gap-4 items-start">
            <div className="p-3 bg-red-500/10 text-red-400 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-lg text-white">
                «El núcleo legacy frena cada iniciativa nueva»
              </h2>
              <p className="font-sans text-sm text-gray-300 leading-relaxed">
                Sus canales externos evolucionan, pero el sistema central es rígido, costoso de mantener y cualquier cambio amenaza la operación diaria.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-brand-card border border-brand-border flex gap-4 items-start">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-lg text-white">
                «El negocio crece, pero la plataforma se degrada»
              </h2>
              <p className="font-sans text-sm text-gray-300 leading-relaxed">
                Aumentan las ventas o sucursales, pero el sistema responde lento, consume infraestructura excesiva o sufre caídas en momentos críticos.
              </p>
            </div>
          </div>
        </section>

        {/* Consulting Lines Explorer */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-secondary tracking-wider font-semibold block">
              01. LÍNEAS DE INTERVENCIÓN ESPECIALIZADA
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Áreas de Auditoría y Acompañamiento Técnico
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              {CONSULTING_LINES.map((line) => (
                <button
                  key={line.id}
                  onClick={() => setActiveLine(line.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    activeLine === line.id
                      ? 'bg-brand-card border-brand-secondary text-white'
                      : 'bg-brand-card/40 border-brand-border/60 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <span className="font-display font-semibold text-sm leading-snug">
                    {line.title}
                  </span>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      activeLine === line.id
                        ? 'rotate-90 text-brand-secondary'
                        : 'text-gray-500'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 bg-brand-card rounded-2xl border border-brand-border p-6 sm:p-8 min-h-[340px] flex flex-col justify-between gap-6">
              <AnimatePresence mode="wait">
                {currentLineData && (
                  <motion.div
                    key={currentLineData.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div>
                      <span className="font-mono text-xs text-brand-secondary block mb-1">
                        Alcance de Consultoría
                      </span>
                      <h3 className="font-display font-bold text-xl text-white">
                        {currentLineData.title}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-brand-border/60">
                      <div className="space-y-1.5">
                        <span className="font-mono text-xs text-red-400 font-semibold block">
                          Síntoma habitual
                        </span>
                        <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                          {currentLineData.challenge}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <span className="font-mono text-xs text-emerald-400 font-semibold block">
                          Intervención Pixaco
                        </span>
                        <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                          {currentLineData.solution}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <span className="font-mono text-xs text-gray-400 block">
                        Puntos cubiertos en la revisión
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-sans text-gray-200">
                        {currentLineData.scope.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 bg-brand-dark/70 p-3 rounded-xl border border-brand-border/70"
                          >
                            <Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="pt-4 border-t border-brand-border/60 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs text-gray-400">
                  Dictamen ejecutable por su equipo o con Pixaco
                </span>
                <button
                  onClick={() =>
                    goToConversion({
                      serviceFocus: 'Consultoría Tecnológica',
                      preferredMode: 'schedule',
                      contextSummary: `Línea seleccionada: ${currentLineData?.title}.`,
                    })
                  }
                  className="font-display text-xs font-semibold text-brand-secondary hover:text-white transition-colors cursor-pointer"
                >
                  Solicitar evaluación de esta línea →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Technical Discovery Brief Assistant */}
        <section className="bg-brand-card border border-brand-border rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-border/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-primary/15 flex items-center justify-center text-brand-primary shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-xl text-white">
                  Brief de Descubrimiento Técnico
                </h2>
                <p className="font-sans text-xs sm:text-sm text-gray-400">
                  Estructure el contexto de su reto complejo antes de conversar con nuestros arquitectos.
                </p>
              </div>
            </div>

            {step >= 1 && step <= 3 && (
              <span className="font-mono text-xs text-brand-primary font-semibold tabular-nums">
                Paso {step} de 3
              </span>
            )}
          </div>

          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="brief-intro"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="max-w-2xl mx-auto text-center py-6 space-y-5"
              >
                <h3 className="font-display font-bold text-2xl text-white text-balance">
                  Sin cotizaciones genéricas ni recetas de catálogo
                </h3>
                <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed">
                  Un problema real de ingeniería involucra restricciones de negocio, legado, hardware y normativa. Este asistente recopila sus variables clave en 3 pasos para asignar a los especialistas indicados y aprovechar al máximo la primera sesión.
                </p>
                <button
                  onClick={() => setStep(1)}
                  className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary font-display text-sm font-bold text-white shadow-lg shadow-brand-primary/20 hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Preparar Brief Técnico</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="brief-step-1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-6"
              >
                <h3 className="font-display font-bold text-lg text-white">
                  1. ¿Cuál describe mejor el punto de partida actual?
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DISCOVERY_STARTING_POINTS.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedStartId(item.id);
                        setStep(2);
                      }}
                      className={`p-5 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                        selectedStartId === item.id
                          ? 'bg-brand-dark border-brand-primary text-white'
                          : 'bg-brand-dark/50 border-brand-border hover:border-brand-primary/60 text-gray-200'
                      }`}
                    >
                      <span className="font-display font-bold text-sm block text-white">
                        {item.title}
                      </span>
                      <p className="font-sans text-xs text-gray-400 leading-relaxed">
                        {item.detail}
                      </p>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="brief-step-2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="font-display font-bold text-lg text-white">
                    2. ¿Qué restricciones técnicas condicionan la solución?
                  </h3>
                  <p className="font-sans text-xs text-gray-400 mt-1">
                    Seleccione todas las que apliquen a su operación (opcional).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {DISCOVERY_CONSTRAINTS.map((c) => {
                    const active = selectedConstraints.includes(c.label);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleConstraint(c.label)}
                        className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand-primary/15 border-brand-primary text-white'
                            : 'bg-brand-dark/50 border-brand-border text-gray-300 hover:border-brand-border/90'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-brand-primary border-brand-primary text-white'
                              : 'border-gray-500'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </div>
                        <span className="font-sans text-xs sm:text-sm">{c.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setStep(1)}
                    className="text-xs font-mono text-gray-400 hover:text-white cursor-pointer"
                  >
                    ← Volver
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary font-display text-sm font-semibold text-white cursor-pointer inline-flex items-center gap-2"
                  >
                    <span>Continuar</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="brief-step-3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-6"
              >
                <h3 className="font-display font-bold text-lg text-white">
                  3. Horizonte temporal y contexto adicional
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {DISCOVERY_URGENCIES.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedUrgencyId(u.id)}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                        selectedUrgencyId === u.id
                          ? 'bg-brand-secondary/15 border-brand-secondary text-white'
                          : 'bg-brand-dark/50 border-brand-border text-gray-300'
                      }`}
                    >
                      <span className="font-display font-bold text-sm block">{u.label}</span>
                      <p className="font-sans text-xs text-gray-400 leading-relaxed">
                        {u.description}
                      </p>
                    </button>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="briefNotes"
                    className="block font-mono text-xs text-gray-400 mb-2"
                  >
                    Notas adicionales sobre su tecnología actual o dolor principal (opcional)
                  </label>
                  <textarea
                    id="briefNotes"
                    rows={3}
                    value={briefNotes}
                    onChange={(e) => setBriefNotes(e.target.value)}
                    placeholder="Ej. Tenemos base SQL Server heredada de 2016 y necesitamos exponer pedidos hacia una app móvil de ruta..."
                    className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setStep(2)}
                    className="text-xs font-mono text-gray-400 hover:text-white cursor-pointer"
                  >
                    ← Volver
                  </button>
                  <button
                    onClick={buildBrief}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary font-display text-sm font-bold text-white cursor-pointer inline-flex items-center gap-2"
                  >
                    <span>Generar Brief de Sesión</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && generatedBrief && (
              <motion.div
                key="brief-result"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="p-6 rounded-2xl bg-brand-dark border border-brand-border space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-brand-border/60">
                    <span className="font-mono text-xs text-brand-primary font-semibold">
                      BRIEF TÉCNICO LISTO PARA SESIÓN EXPLORATORIA
                    </span>
                    <span className="font-mono text-xs text-gray-400">
                      Urgencia: {generatedBrief.urgency}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <span className="font-mono text-xs text-gray-400 block mb-1">
                          Punto de partida
                        </span>
                        <p className="font-display font-bold text-base text-white">
                          {generatedBrief.startingPoint}
                        </p>
                      </div>

                      <div>
                        <span className="font-mono text-xs text-gray-400 block mb-1">
                          Restricciones declaradas
                        </span>
                        <p className="font-sans text-xs sm:text-sm text-gray-300">
                          {generatedBrief.constraints.length > 0
                            ? generatedBrief.constraints.join(' · ')
                            : 'Por levantar durante la sesión técnica.'}
                        </p>
                      </div>

                      {generatedBrief.notes && (
                        <div>
                          <span className="font-mono text-xs text-gray-400 block mb-1">
                            Contexto adicional
                          </span>
                          <p className="font-sans text-xs sm:text-sm text-gray-300">
                            {generatedBrief.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div>
                        <span className="font-mono text-xs text-brand-secondary block mb-1.5">
                          Especialistas sugeridos en la llamada
                        </span>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-gray-200">
                          {generatedBrief.recommendedSpecialists.map((sp, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                              <span>{sp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <span className="font-mono text-xs text-brand-primary block mb-1.5">
                          Agenda sugerida (30–45 min)
                        </span>
                        <ul className="space-y-1.5 text-xs text-gray-300">
                          {generatedBrief.sessionAgenda.map((ag, i) => (
                            <li key={i}>
                              <span className="font-mono text-gray-500 mr-1.5">0{i + 1}.</span>
                              {ag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    onClick={resetBrief}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-border text-xs font-mono text-gray-300 hover:text-white cursor-pointer w-fit"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Modificar Brief</span>
                  </button>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() =>
                        goToConversion({
                          serviceFocus: 'Consultoría Tecnológica',
                          preferredMode: 'contact',
                          contextSummary: `Brief técnico adjunto (${generatedBrief.startingPoint}).`,
                        })
                      }
                      className="px-5 py-3 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary font-display text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PhoneCall className="w-4 h-4 text-brand-primary" />
                      <span>Autorizar contacto con este Brief</span>
                    </button>

                    <button
                      onClick={() =>
                        goToConversion({
                          serviceFocus: 'Consultoría Tecnológica',
                          preferredMode: 'schedule',
                          contextSummary: `Brief técnico adjunto (${generatedBrief.startingPoint}).`,
                        })
                      }
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary font-display text-xs sm:text-sm font-bold text-white shadow-lg shadow-brand-primary/20 hover:brightness-110 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Agendar sesión con este Brief</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Section 3: Deliverables */}
        <section className="space-y-8 pt-8 border-t border-brand-border/50">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
              02. ENTREGABLES DE CONSULTORÍA
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Qué Recibe al Concluir un Diagnóstico o Auditoría
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CONSULTING_DELIVERABLES.map((item, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-brand-card border border-brand-border flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <span className="font-mono text-xs text-brand-secondary font-semibold block">
                    {item.phase}
                  </span>
                  <h3 className="font-display font-bold text-lg text-white">{item.title}</h3>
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
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            Preguntas Frecuentes sobre Auditorías y NDA
          </h2>

          <div className="space-y-3">
            {CONSULTING_FAQS.map((faq, idx) => {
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
                      className={`w-4 h-4 text-brand-secondary shrink-0 transition-transform ${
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
          eyebrow="DIAGNÓSTICO PROFESIONAL"
          title="Agende una revisión directa con nuestro equipo de arquitectura"
          description="Evaluamos su sistema legacy, costos de nube o deuda técnica bajo acuerdo de confidencialidad y sin compromisos de desarrollo posterior."
          primaryLabel="Agendar sesión exploratoria"
          secondaryLabel="Autorizar contacto"
          serviceFocus="Consultoría Tecnológica"
        />
      </div>
    </div>
  );
}
