import { motion } from 'motion/react';
import { ArrowRight, Calendar, ShieldCheck } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';

interface HeroProps {
  onExploreServices: () => void;
}

export default function Hero({ onExploreServices }: HeroProps) {
  const { goToConversion } = useNavigation();

  return (
    <section className="relative min-h-[88vh] pt-28 pb-16 flex items-center overflow-hidden bg-radial from-[#121c33] via-brand-dark to-brand-dark">
      {/* Subtle Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(36,50,84,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(36,50,84,0.14)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        {/* Left Column: Narrative Pitch */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <motion.span
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="font-mono text-xs text-brand-primary font-semibold tracking-wider mb-4 block"
          >
            Pixaco Software Studio · Ingeniería y Consultoría B2B
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.08] mb-6 text-balance"
          >
            Traducimos Complejidad en{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-brand-secondary">
              Sistemas Confiables
            </span>
            .
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="text-gray-300 font-sans text-lg sm:text-xl leading-relaxed mb-8 max-w-2xl"
          >
            Diseñamos y construimos software a la medida para organizaciones y fundadores que enfrentan retos reales: desde nuevos productos digitales hasta rescate de código, arquitectura empresarial y modernización legacy.
          </motion.p>

          {/* Primary & Secondary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-12"
          >
            <button
              onClick={() =>
                goToConversion({
                  serviceFocus: 'Evaluación General',
                  preferredMode: 'schedule',
                })
              }
              className="flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl font-display text-sm sm:text-base font-bold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-xl shadow-brand-primary/20 cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              <span>Agendar Sesión Técnica</span>
            </button>

            <button
              onClick={onExploreServices}
              className="flex items-center justify-center gap-2 px-7 py-4 rounded-xl font-display text-sm sm:text-base font-semibold text-gray-200 bg-brand-card hover:bg-brand-card/80 border border-brand-border transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Explorar Áreas de Servicio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>

          {/* Clean Anchors */}
          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-brand-border/60">
            <div>
              <span className="font-display font-extrabold text-xl sm:text-2xl text-white block tabular-nums">
                4 Verticales
              </span>
              <span className="font-sans text-xs sm:text-sm text-gray-400">
                Cobertura de ciclo completo
              </span>
            </div>
            <div>
              <span className="font-display font-extrabold text-xl sm:text-2xl text-white block">
                On-Prem / Cloud
              </span>
              <span className="font-sans text-xs sm:text-sm text-gray-400">
                Despliegue según normativa
              </span>
            </div>
            <div>
              <span className="font-display font-extrabold text-xl sm:text-2xl text-white block">
                100% Propiedad
              </span>
              <span className="font-sans text-xs sm:text-sm text-gray-400">
                Código fuente e IP del cliente
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Engineering Blueprint Summary Card */}
        <div className="lg:col-span-5 flex items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="w-full rounded-2xl border border-brand-border bg-brand-card p-6 sm:p-8 shadow-2xl space-y-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-brand-border/60">
              <span className="font-mono text-xs text-brand-primary font-semibold">
                ENFOQUE DE INGENIERÍA PIXACO
              </span>
              <span className="font-mono text-xs text-gray-400">B2B & Fundadores</span>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-brand-dark/70 border border-brand-border/70">
                <span className="font-display font-bold text-sm text-white block mb-1">
                  01. Diagnóstico directo con ingenieros
                </span>
                <p className="font-sans text-xs text-gray-400 leading-relaxed">
                  Revisamos sus restricciones reales de hardware, legado, conectividad o modelo de negocio antes de proponer arquitectura.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-brand-dark/70 border border-brand-border/70">
                <span className="font-display font-bold text-sm text-white block mb-1">
                  02. Construcción modular o rescate técnico
                </span>
                <p className="font-sans text-xs text-gray-400 leading-relaxed">
                  Lanzamos productos desde cero con bases sólidas o intervenimos sistemas ya iniciados para estabilizarlos y escalarlos.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-brand-dark/70 border border-brand-border/70">
                <span className="font-display font-bold text-sm text-white block mb-1">
                  03. Transferencia y autonomía operativa
                </span>
                <p className="font-sans text-xs text-gray-400 leading-relaxed">
                  Documentación clara, pruebas automatizadas y capacitación a su equipo interno para evitar dependencias opacas.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-brand-border/60 flex items-center justify-between text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-primary" />
                <span>Revisión inicial bajo NDA opcional</span>
              </div>
              <span className="font-mono text-brand-secondary">Respuesta &lt; 24h</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
