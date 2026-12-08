import { useEffect } from 'react';
import { ArrowRight, BookOpen, Briefcase, Quote } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { usePublicContent } from '../context/PublicContentContext';

export default function TestimonialsSection() {
  const { navigate, applyHomeTestimonialsSeo } = useNavigation();
  const { testimonials, insights, projects, loading } = usePublicContent();

  useEffect(() => {
    if (testimonials.length > 0) {
      applyHomeTestimonialsSeo(testimonials);
    }
  }, [testimonials, applyHomeTestimonialsSeo]);

  const publishedInsightsCount = insights.length;
  const inProgressCount = projects.filter((p) => p.status === 'en_progreso').length;
  const completedCount = projects.filter((p) => p.status === 'terminado').length;

  return (
    <section
      id="respaldo"
      className="py-20 bg-[#0b0f19] border-t border-brand-border/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Testimonials Header + Populated / Empty State */}
        <div className="space-y-8">
          <div className="max-w-3xl">
            <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider uppercase block mb-2.5">
              Respaldo y Resultados
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight text-balance">
              Testimonios de Clientes y Dirección Técnica
            </h2>
            <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed mt-2">
              Evaluaciones verificadas de líderes empresariales y fundadores que han confiado su plataforma, migración legacy o capacitación a Pixaco.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="rounded-xl bg-brand-card border border-brand-border p-6 space-y-4 animate-pulse"
                >
                  <div className="h-3 w-36 bg-brand-dark rounded" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-full bg-brand-dark rounded" />
                    <div className="h-3.5 w-5/6 bg-brand-dark rounded" />
                    <div className="h-3.5 w-2/3 bg-brand-dark rounded" />
                  </div>
                  <div className="h-3 w-44 bg-brand-dark rounded pt-2" />
                </div>
              ))}
            </div>
          ) : testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl bg-brand-card border border-brand-border p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-gray-400">
                      <span className="truncate">{item.serviceFocus}</span>
                      <Quote className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
                    </div>

                    <blockquote className="font-sans text-sm text-gray-200 leading-relaxed">
                      “{item.quote}”
                    </blockquote>
                  </div>

                  <footer className="pt-4 border-t border-brand-border/60 space-y-1.5">
                    {item.impactMetric && (
                      <p className="font-mono text-xs text-brand-primary tabular-nums">
                        {item.impactMetric}
                      </p>
                    )}
                    <div className="font-display font-semibold text-sm text-white">
                      {item.authorName}
                    </div>
                    <div className="font-sans text-xs text-gray-400">
                      {item.authorRole} · {item.company}
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-brand-card/70 border border-brand-border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <h3 className="font-display font-bold text-base text-white">
                  Referencias verificadas disponibles bajo solicitud
                </h3>
                <p className="font-sans text-sm text-gray-400 leading-relaxed">
                  Solo publicamos testimonios formalmente autorizados por cada cliente junto al resultado operativo alcanzado. A medida que se incorporen en el panel editorial aparecerán en esta sección.
                </p>
              </div>
              <button
                onClick={() => navigate('/contacto')}
                className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-mono text-gray-200 hover:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Solicitar referencias del sector</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-primary" />
              </button>
            </div>
          )}
        </div>

        {/* Direct Links to Logros y Proyectos & Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          <div className="rounded-xl bg-brand-card border border-brand-border p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-brand-primary/50 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs font-mono text-gray-400 tabular-nums">
                  <Briefcase className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
                  <span>
                    Portafolio Técnico
                    {projects.length > 0
                      ? ` · ${inProgressCount} en progreso · ${completedCount} terminados`
                      : ''}
                  </span>
                </div>
              </div>
              <h3 className="font-display font-bold text-xl text-white tracking-tight">
                Logros y Proyectos en Curso y Entregados
              </h3>
              <p className="font-sans text-sm text-gray-300 leading-relaxed">
                Revisa sistemas en desarrollo activo y soluciones ya desplegadas en producción con su contexto técnico, arquitectura aplicada y resultado medible.
              </p>
            </div>

            <div className="pt-4 border-t border-brand-border/60">
              <button
                onClick={() => navigate('/proyectos')}
                className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs sm:text-sm font-display font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Explorar Logros y Proyectos</span>
                <ArrowRight className="w-4 h-4 text-brand-primary" />
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-brand-card border border-brand-border p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-brand-secondary/50 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs font-mono text-gray-400 tabular-nums">
                  <BookOpen className="w-4 h-4 text-brand-secondary shrink-0" aria-hidden="true" />
                  <span>
                    Insights de Ingeniería
                    {publishedInsightsCount > 0
                      ? ` · ${publishedInsightsCount} ${publishedInsightsCount === 1 ? 'publicación' : 'publicaciones'}`
                      : ''}
                  </span>
                </div>
              </div>
              <h3 className="font-display font-bold text-xl text-white tracking-tight">
                Artículos con FAQ y Notas Técnicas por Vertical
              </h3>
              <p className="font-sans text-sm text-gray-300 leading-relaxed">
                Publicaciones breves escritas desde la práctica real: decisiones de arquitectura, modernización legacy, despliegue On-Premise y criterios para fundadores y CTOs.
              </p>
            </div>

            <div className="pt-4 border-t border-brand-border/60">
              <button
                onClick={() => navigate('/insights')}
                className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-secondary text-xs sm:text-sm font-display font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Leer Insights Técnicos</span>
                <ArrowRight className="w-4 h-4 text-brand-secondary" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
