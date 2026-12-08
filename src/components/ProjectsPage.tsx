import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { usePublicContent } from '../context/PublicContentContext';
import { ProjectStatus, ServiceFocus } from '../types';

const VERTICAL_FILTERS: ('todas' | ServiceFocus)[] = [
  'todas',
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

function getSafeExternalUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function ProjectsPage() {
  const { navigate, goToConversion } = useNavigation();
  const { projects, loading, error, refresh } = usePublicContent();

  const [statusFilter, setStatusFilter] = useState<'todos' | ProjectStatus>('todos');
  const [verticalFilter, setVerticalFilter] = useState<'todas' | ServiceFocus>('todas');

  const counts = useMemo(() => {
    const inProgress = projects.filter((p) => p.status === 'en_progreso').length;
    const completed = projects.filter((p) => p.status === 'terminado').length;
    return {
      total: projects.length,
      inProgress,
      completed,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      if (statusFilter !== 'todos' && project.status !== statusFilter) return false;
      if (verticalFilter !== 'todas' && project.serviceFocus !== verticalFilter) return false;
      return true;
    });
  }, [projects, statusFilter, verticalFilter]);

  return (
    <section className="pt-28 pb-24 min-h-[75vh] bg-[#0b0f19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header + Tabular Summary */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-4">
            <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider uppercase block">
              Evidencia de Ejecución
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight text-balance">
              Logros y Proyectos de Ingeniería
            </h1>
            <p className="font-sans text-base sm:text-lg text-gray-300 leading-relaxed">
              Seguimiento transparente de iniciativas en progreso y sistemas ya entregados en producción, detallando desafío técnico, solución arquitectónica y resultado alcanzado.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-brand-card border border-brand-border px-4 py-3 min-w-[100px]">
              <span className="font-mono text-[11px] text-gray-400 block">Publicados</span>
              <span className="font-mono text-xl font-bold text-white tabular-nums">
                {counts.total}
              </span>
            </div>
            <div className="rounded-xl bg-brand-card border border-brand-border px-4 py-3 min-w-[100px]">
              <span className="font-mono text-[11px] text-amber-400 block">En progreso</span>
              <span className="font-mono text-xl font-bold text-white tabular-nums">
                {counts.inProgress}
              </span>
            </div>
            <div className="rounded-xl bg-brand-card border border-brand-border px-4 py-3 min-w-[100px]">
              <span className="font-mono text-[11px] text-emerald-400 block">Terminados</span>
              <span className="font-mono text-xl font-bold text-white tabular-nums">
                {counts.completed}
              </span>
            </div>
          </div>
        </header>

        {/* Interactive Filter Controls */}
        <div className="rounded-xl bg-brand-card border border-brand-border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['todos', 'Todos'],
                ['en_progreso', 'En progreso'],
                ['terminado', 'Terminados'],
              ] as const
            ).map(([key, label]) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/50 font-semibold'
                      : 'bg-brand-dark text-gray-300 border border-brand-border hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="projects-vertical-filter" className="font-mono text-xs text-gray-400">
              Vertical:
            </label>
            <select
              id="projects-vertical-filter"
              value={verticalFilter}
              onChange={(e) => setVerticalFilter(e.target.value as 'todas' | ServiceFocus)}
              className="bg-brand-dark border border-brand-border rounded-lg px-3 py-1.5 text-xs font-sans text-gray-200 focus:outline-none focus:border-brand-primary"
            >
              {VERTICAL_FILTERS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'todas' ? 'Todas las verticales' : opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Error / Loading / Empty / Populated States */}
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-500/10 border border-red-500/30 p-5 flex items-center justify-between gap-4 text-sm text-red-200"
          >
            <span>{error}</span>
            <button
              onClick={() => void refresh()}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 font-mono text-xs text-white cursor-pointer shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="rounded-xl bg-brand-card border border-brand-border p-7 space-y-4 animate-pulse"
              >
                <div className="h-3 w-48 bg-brand-dark rounded" />
                <div className="h-6 w-3/4 bg-brand-dark rounded" />
                <div className="h-4 w-full bg-brand-dark rounded" />
                <div className="h-4 w-5/6 bg-brand-dark rounded" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-xl bg-brand-card border border-brand-border p-10 sm:p-14 text-center space-y-4">
            <Briefcase className="w-9 h-9 text-gray-500 mx-auto" />
            <h2 className="font-display font-bold text-xl text-white">
              {projects.length === 0
                ? 'Vitrina lista para cargar casos y logros'
                : 'Sin proyectos que coincidan con el filtro'}
            </h2>
            <p className="font-sans text-sm text-gray-400 max-w-lg mx-auto leading-relaxed">
              {projects.length === 0
                ? 'Los proyectos en progreso y entregas terminadas se gestionan directamente desde la Backoffice de Pixaco sin publicar información confidencial no autorizada.'
                : 'Ajusta el filtro de estado o vertical para visualizar otros proyectos registrados.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {projects.length > 0 ? (
                <button
                  onClick={() => {
                    setStatusFilter('todos');
                    setVerticalFilter('todas');
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-mono text-white cursor-pointer"
                >
                  Mostrar todos
                </button>
              ) : (
                <>
                  <button
                    onClick={() => navigate('/consultoria')}
                    className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-display font-semibold text-white cursor-pointer"
                  >
                    Completar Brief Técnico
                  </button>
                  <button
                    onClick={() => navigate('/contacto')}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary text-xs font-display font-semibold text-white cursor-pointer"
                  >
                    Agendar Sesión Técnica
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredProjects.map((project) => {
              const safeUrl = getSafeExternalUrl(project.projectUrl);
              const isCompleted = project.status === 'terminado';
              return (
                <article
                  key={project.id}
                  className="rounded-xl bg-brand-card border border-brand-border p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    {/* Unboxed typographic status & metadata */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isCompleted ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isCompleted ? 'Terminado' : 'En progreso'}</span>
                      </span>

                      <span className="text-gray-400">
                        {project.serviceFocus}
                        {project.clientLabel ? ` · ${project.clientLabel}` : ''}
                        {isCompleted && project.completedAt ? ` · ${project.completedAt}` : ''}
                      </span>
                    </div>

                    <h2 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight">
                      {project.title}
                    </h2>

                    <div className="space-y-3 pt-2 border-t border-brand-border/60 text-sm">
                      <div>
                        <span className="font-mono text-xs text-gray-400 block mb-0.5">
                          Desafío técnico
                        </span>
                        <p className="font-sans text-gray-300 leading-relaxed">
                          {project.challenge}
                        </p>
                      </div>

                      <div>
                        <span className="font-mono text-xs text-gray-400 block mb-0.5">
                          Solución y arquitectura
                        </span>
                        <p className="font-sans text-gray-300 leading-relaxed">
                          {project.solution}
                        </p>
                      </div>

                      <div>
                        <span className="font-mono text-xs text-brand-primary block mb-0.5">
                          Logro y resultado
                        </span>
                        <p className="font-sans text-white leading-relaxed font-medium">
                          {project.outcome}
                        </p>
                      </div>
                    </div>

                    {project.stack.length > 0 && (
                      <div className="pt-2 border-t border-brand-border/60 font-mono text-xs text-gray-400">
                        Stack: <span className="text-gray-200">{project.stack.join(' · ')}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-brand-border/60 flex flex-wrap items-center justify-between gap-3">
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-brand-primary hover:text-white transition-colors"
                      >
                        <span>Ver sitio o referencia</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="font-mono text-xs text-gray-500">
                        Proyecto corporativo privado
                      </span>
                    )}

                    <button
                      onClick={() =>
                        goToConversion({
                          serviceFocus: project.serviceFocus,
                          preferredMode: 'schedule',
                          contextSummary: `Interés en solución similar al proyecto: ${project.title}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-display font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Consultar solución similar</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
