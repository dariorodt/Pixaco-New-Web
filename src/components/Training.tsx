import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  BookOpen,
  Clock,
  Users,
  Check,
  ArrowLeft,
  Calendar,
  ChevronDown,
  PhoneCall,
} from 'lucide-react';
import {
  TRAINING_TOPICS,
  TRAINING_DELIVERY_FORMATS,
  TRAINING_FAQS,
} from '../data';
import { useNavigation } from '../context/NavigationContext';
import CtaBanner from './CtaBanner';

export default function Training() {
  const { navigate, goToConversion } = useNavigation();
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('Desarrollo');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const handleToggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleSelectAllCategory = (category: string) => {
    const catTopics = TRAINING_TOPICS.find((t) => t.category === category)?.topics || [];
    const allSelected = catTopics.every((t) => selectedTopics.includes(t));

    if (allSelected) {
      setSelectedTopics(selectedTopics.filter((t) => !catTopics.includes(t)));
    } else {
      const toAdd = catTopics.filter((t) => !selectedTopics.includes(t));
      setSelectedTopics([...selectedTopics, ...toAdd]);
    }
  };

  const currentCategoryData = TRAINING_TOPICS.find(
    (t) => t.category === activeCategory
  );
  const estimatedHours = selectedTopics.length * 4;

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
            <span>Inicio / Capacitación Corporativa</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-4">
              <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
                TRANSFERENCIA DE CONOCIMIENTO Y MENTORÍA TÉCNICA
              </span>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight leading-tight text-balance">
                Capacitación Práctica para Equipos de Ingeniería
              </h1>
              <p className="font-sans text-base sm:text-lg text-gray-300 leading-relaxed max-w-3xl">
                Formamos a sus desarrolladores, QA y responsables de infraestructura con sesiones impartidas por ingenieros activos. Menos diapositivas teóricas, más criterio arquitectónico aplicado a sus proyectos.
              </p>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                onClick={() =>
                  goToConversion({
                    serviceFocus: 'Capacitación Corporativa',
                    preferredMode: 'schedule',
                    trainingTopics: selectedTopics,
                    contextSummary:
                      selectedTopics.length > 0
                        ? `Plan de capacitación con ${selectedTopics.length} módulos seleccionados.`
                        : 'Consulta sobre programa de capacitación corporativa.',
                  })
                }
                className="w-full sm:w-auto px-6 py-4 rounded-xl font-display text-sm font-bold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-xl shadow-brand-primary/20 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>Agendar Diseño de Programa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 1: Delivery Formats */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider block">
              01. MODALIDADES DE IMPARTICIÓN
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Formatos Adaptados a la Operación de su Equipo
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRAINING_DELIVERY_FORMATS.map((fmt, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-brand-primary font-semibold">Modalidad 0{idx + 1}</span>
                  <span className="text-gray-400 tabular-nums">{fmt.duration}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-white">{fmt.title}</h3>
                <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                  {fmt.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Interactive Syllabus Builder */}
        <section className="space-y-8 pt-8 border-t border-brand-border/50">
          <div className="max-w-3xl space-y-2">
            <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
              02. CONSTRUCTOR DE SYLLABUS IN-COMPANY
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Seleccione las Áreas y Módulos para su Equipo
            </h2>
            <p className="font-sans text-sm text-gray-400">
              Combine módulos de distintas áreas y adjunte el temario directamente al agendar la llamada de diagnóstico con nuestros instructores.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {TRAINING_TOPICS.map((item, idx) => (
              <button
                key={idx}
                onClick={() => setActiveCategory(item.category)}
                className={`p-4 rounded-xl border text-center transition-colors cursor-pointer ${
                  activeCategory === item.category
                    ? 'bg-brand-card border-brand-primary text-white'
                    : 'bg-brand-card/30 border-brand-border/60 text-gray-400 hover:text-gray-200'
                }`}
              >
                <GraduationCap
                  className={`w-5 h-5 mx-auto mb-2 ${
                    activeCategory === item.category ? 'text-brand-primary' : 'text-gray-500'
                  }`}
                />
                <span className="font-display font-bold text-xs block leading-tight">
                  {item.category}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Block */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                {currentCategoryData && (
                  <motion.div
                    key={currentCategoryData.category}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="bg-brand-card rounded-2xl border border-brand-border p-6 space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border/60 pb-4">
                      <div className="space-y-1">
                        <h3 className="font-display font-bold text-lg text-white">
                          {currentCategoryData.category}
                        </h3>
                        <p className="font-sans text-xs text-gray-300">
                          {currentCategoryData.description}
                        </p>
                        <span className="font-mono text-[11px] text-brand-secondary block">
                          Dirigido a: {currentCategoryData.audience}
                        </span>
                      </div>

                      <button
                        onClick={() => handleSelectAllCategory(currentCategoryData.category)}
                        className="text-xs font-mono text-brand-primary font-semibold hover:underline cursor-pointer shrink-0"
                      >
                        {currentCategoryData.topics.every((t) => selectedTopics.includes(t))
                          ? 'Deseleccionar todos'
                          : 'Seleccionar todos'}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {currentCategoryData.topics.map((topic, i) => {
                        const isSelected = selectedTopics.includes(topic);
                        return (
                          <button
                            key={i}
                            onClick={() => handleToggleTopic(topic)}
                            className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-brand-dark border-brand-primary text-white'
                                : 'bg-brand-dark/40 border-brand-border/60 text-gray-300 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-brand-primary border-brand-primary text-white'
                                    : 'border-gray-500'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </div>
                              <span className="font-sans text-xs sm:text-sm font-medium">
                                {topic}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-gray-400 shrink-0">
                              {isSelected ? 'Incluido' : '+ Agregar'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Block */}
            <div className="lg:col-span-5 bg-brand-card border border-brand-border rounded-2xl p-6 space-y-6">
              <div>
                <h3 className="font-display font-bold text-lg text-white">
                  Temario Seleccionado
                </h3>
                <p className="font-sans text-xs text-gray-400">
                  Revise carga horaria estimada y envíe el temario al agendar su sesión.
                </p>
              </div>

              {selectedTopics.length === 0 ? (
                <div className="text-center py-12 px-4 border border-dashed border-brand-border rounded-xl space-y-2">
                  <BookOpen className="w-7 h-7 text-gray-500 mx-auto" />
                  <span className="font-display font-bold text-xs text-gray-300 block">
                    Sin módulos seleccionados aún
                  </span>
                  <p className="font-sans text-xs text-gray-400 max-w-xs mx-auto">
                    Marque temas de interés a la izquierda para estructurar una propuesta formativa con nuestro equipo.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-brand-dark rounded-xl p-4 border border-brand-border space-y-2.5 max-h-52 overflow-y-auto">
                    {selectedTopics.map((topic, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 text-xs bg-brand-card p-2.5 rounded-lg border border-brand-border/60"
                      >
                        <span className="font-sans text-gray-200">{topic}</span>
                        <button
                          onClick={() => handleToggleTopic(topic)}
                          className="text-[11px] text-red-400 hover:text-red-300 font-mono shrink-0 cursor-pointer"
                        >
                          Quitar
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 bg-brand-dark rounded-xl border border-brand-border">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Clock className="w-3.5 h-3.5 text-brand-primary" />
                        <span className="font-mono text-[10px] uppercase">Duración base</span>
                      </div>
                      <span className="font-display font-extrabold text-lg text-white tabular-nums">
                        {estimatedHours} Horas
                      </span>
                    </div>

                    <div className="p-3.5 bg-brand-dark rounded-xl border border-brand-border">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Users className="w-3.5 h-3.5 text-brand-secondary" />
                        <span className="font-mono text-[10px] uppercase">Grupo sugerido</span>
                      </div>
                      <span className="font-display font-extrabold text-lg text-white tabular-nums">
                        Hasta 15 Ing.
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={() =>
                        goToConversion({
                          serviceFocus: 'Capacitación Corporativa',
                          preferredMode: 'schedule',
                          trainingTopics: selectedTopics,
                          contextSummary: `Temario a la medida (${selectedTopics.length} módulos · ~${estimatedHours} horas).`,
                        })
                      }
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary font-display text-sm font-bold text-white shadow-lg shadow-brand-primary/20 hover:brightness-110 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Agendar sesión con este temario</span>
                    </button>

                    <button
                      onClick={() =>
                        goToConversion({
                          serviceFocus: 'Capacitación Corporativa',
                          preferredMode: 'contact',
                          trainingTopics: selectedTopics,
                          contextSummary: `Temario a la medida (${selectedTopics.length} módulos · ~${estimatedHours} horas).`,
                        })
                      }
                      className="w-full py-3 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary font-display text-xs font-semibold text-gray-200 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Autorizar contacto para ajustar temario</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: FAQs */}
        <section className="space-y-6 pt-8 border-t border-brand-border/50 max-w-4xl">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            Preguntas Frecuentes de Capacitación
          </h2>

          <div className="space-y-3">
            {TRAINING_FAQS.map((faq, idx) => {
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
          eyebrow="FORMACIÓN IN-COMPANY"
          title="Alineemos un programa técnico con los retos reales de su equipo"
          description="Revisamos el nivel actual de sus desarrolladores, las prioridades de negocio y diseñamos una ruta práctica por sesiones."
          primaryLabel="Agendar llamada con instructor"
          secondaryLabel="Autorizar contacto"
          serviceFocus="Capacitación Corporativa"
          contextSummary={
            selectedTopics.length > 0
              ? `Syllabus con ${selectedTopics.length} temas (${estimatedHours} horas estimadas).`
              : undefined
          }
        />
      </div>
    </div>
  );
}
