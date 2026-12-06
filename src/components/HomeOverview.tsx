import { ArrowRight, Code2, Cpu, Compass, GraduationCap, Calendar, PhoneCall } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { AppRoute, ServiceFocus } from '../types';

interface SegmentCard {
  number: string;
  route: AppRoute;
  serviceFocus: ServiceFocus;
  title: string;
  audience: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  icon: typeof Code2;
  featured?: boolean;
}

const SEGMENTS: SegmentCard[] = [
  {
    number: '01',
    route: '/desarrollo',
    serviceFocus: 'Desarrollo de Software',
    title: 'Desarrollo de Software a la Medida',
    audience: 'Emprendedores · PyMEs · Proyectos iniciados',
    summary:
      'Construcción de aplicaciones Web, Móviles (Nativas/Híbridas) y de Escritorio Nativo desde cero, o rescate y continuidad de sistemas ya iniciados.',
    highlights: [
      'MVPs listos para validar y crecer sin código desechable',
      'Rescate de proyectos inconclusos heredados de terceros',
      'Apps de escritorio conectadas a hardware y modo offline',
    ],
    ctaLabel: 'Explorar Desarrollo',
    icon: Code2,
    featured: true,
  },
  {
    number: '02',
    route: '/ingenieria',
    serviceFocus: 'Ingeniería Empresarial',
    title: 'Ingeniería de Software Empresarial',
    audience: 'Operación crítica · Múltiples sedes · Hardware e Integraciones',
    summary:
      'Arquitecturas tolerantes a fallos, integración con ERPs y despliegue On-Premise o Nube Híbrida para procesos administrativos, logísticos o industriales.',
    highlights: [
      'Diseño estructural C4, APIs seguras y alta disponibilidad',
      'Módulos para finanzas, cadena de suministro, campo y telemetría',
      'Control absoluto de datos sensibles dentro o fuera de su red',
    ],
    ctaLabel: 'Explorar Ingeniería',
    icon: Cpu,
    featured: true,
  },
  {
    number: '03',
    route: '/consultoria',
    serviceFocus: 'Consultoría Tecnológica',
    title: 'Consultoría Tecnológica Estratégica',
    audience: 'CTOs · Líderes de TI · Sistemas Legacy',
    summary:
      'Auditorías de arquitectura, refactorización de código lento, migración gradual de sistemas obsoletos (Strangler Fig) y estrategia práctica de IA.',
    highlights: [
      'Dictamen técnico honesto sobre cuellos de botella y costos cloud',
      'Plan de transición sin detener la operación diaria',
      'Brief de Descubrimiento Técnico previo a la llamada',
    ],
    ctaLabel: 'Explorar Consultoría',
    icon: Compass,
  },
  {
    number: '04',
    route: '/capacitacion',
    serviceFocus: 'Capacitación Corporativa',
    title: 'Capacitación de Ingeniería Corporativa',
    audience: 'Equipos internos de desarrollo · QA · DevOps',
    summary:
      'Workshops prácticos, mentoría continua y charlas ejecutivas impartidas por ingenieros en activo sobre arquitectura, pruebas, CI/CD y datos.',
    highlights: [
      'Temario configurable por áreas según el stack de su empresa',
      'Prácticas aplicadas directamente sobre desafíos reales del equipo',
      'Autonomía técnica sostenible sin dependencia externa',
    ],
    ctaLabel: 'Explorar Capacitación',
    icon: GraduationCap,
  },
];

export default function HomeOverview() {
  const { navigate, goToConversion } = useNavigation();

  return (
    <section id="servicios" className="py-24 bg-[#090d16] border-t border-brand-border/40 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Section Header */}
        <div className="max-w-3xl">
          <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block mb-3">
            CUATRO LÍNEAS ESPECIALIZADAS
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight mb-4 text-balance">
            Cada Problema Tecnológico Requiere una Estrategia Distinta
          </h2>
          <p className="font-sans text-gray-300 text-base sm:text-lg leading-relaxed">
            No mezclamos un MVP para validar mercado con la modernización de un núcleo ERP ni con la formación de un equipo interno. Ingrese al área que corresponde a su situación actual para revisar entregables, criterios técnicos y agendar una conversación directa.
          </p>
        </div>

        {/* Asymmetric 2x2 Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {SEGMENTS.map((seg) => {
            const Icon = seg.icon;
            return (
              <div
                key={seg.route}
                className={`${
                  seg.featured ? 'lg:col-span-6' : 'lg:col-span-6'
                } rounded-2xl bg-brand-card border border-brand-border p-7 sm:p-8 flex flex-col justify-between gap-6 hover:border-brand-primary/50 transition-colors`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-dark border border-brand-border flex items-center justify-center text-brand-primary">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs text-gray-400 tabular-nums">
                        {seg.number}. {seg.audience}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-2xl text-white tracking-tight">
                    {seg.title}
                  </h3>

                  <p className="font-sans text-sm text-gray-300 leading-relaxed">
                    {seg.summary}
                  </p>

                  <ul className="space-y-2 pt-2 border-t border-brand-border/60">
                    {seg.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="font-sans text-xs sm:text-sm text-gray-400 flex items-start gap-2.5"
                      >
                        <span className="text-brand-primary font-mono font-bold mt-0.5">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-brand-border/60 flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => navigate(seg.route)}
                    className="px-5 py-2.5 rounded-xl font-display text-sm font-semibold text-white bg-brand-dark border border-brand-border hover:border-brand-primary text-left inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{seg.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 text-brand-primary" />
                  </button>

                  <button
                    onClick={() =>
                      goToConversion({
                        serviceFocus: seg.serviceFocus,
                        preferredMode: 'schedule',
                        contextSummary: `Interés directo desde portada en ${seg.title}.`,
                      })
                    }
                    className="font-mono text-xs text-brand-secondary hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Agendar revisión</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Direct Decision Strip */}
        <div className="rounded-2xl bg-brand-dark border border-brand-border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="font-display font-bold text-lg text-white">
              ¿No está seguro de qué vertical encaja con su problema actual?
            </h3>
            <p className="font-sans text-sm text-gray-400">
              Complete el Brief de Descubrimiento Técnico en Consultoría o autorice directamente una llamada de 20 minutos para orientarlo sin compromiso.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => navigate('/consultoria')}
              className="px-5 py-3 rounded-xl font-display text-sm font-semibold text-gray-200 bg-brand-card border border-brand-border hover:border-brand-secondary transition-colors cursor-pointer whitespace-nowrap"
            >
              Completar Brief Técnico
            </button>
            <button
              onClick={() =>
                goToConversion({
                  serviceFocus: 'Evaluación General',
                  preferredMode: 'contact',
                })
              }
              className="px-5 py-3 rounded-xl font-display text-sm font-semibold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Solicitar Llamada</span>
            </button>
          </div>
        </div>

        {/* Official Social Channels Strip */}
        <div className="rounded-2xl bg-brand-card/60 border border-brand-border/80 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-brand-primary font-semibold uppercase tracking-wider block">
              Canales Oficiales
            </span>
            <p className="font-sans text-xs sm:text-sm text-gray-300 mt-0.5">
              Sigue nuestras novedades técnicas, proyectos y publicaciones de ingeniería en redes sociales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="https://www.facebook.com/pixacostudios/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook oficial de Pixaco Software Studio"
              className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-secondary/70 text-xs font-mono text-gray-200 hover:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <svg className="w-4 h-4 text-brand-secondary shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M22 12.06C22 6.505 17.523 2 12 2S2 6.505 2 12.06c0 5.022 3.657 9.184 8.438 9.94v-7.03H7.898v-2.91h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.57v1.887h2.773l-.443 2.91h-2.33V22c4.78-.756 8.437-4.918 8.437-9.94z" />
              </svg>
              <span>Facebook · @pixacostudios</span>
            </a>

            <a
              href="https://www.instagram.com/pixacosoftware/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram oficial de Pixaco Software Studio"
              className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary/70 text-xs font-mono text-gray-200 hover:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <svg className="w-4 h-4 text-brand-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
              <span>Instagram · @pixacosoftware</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
