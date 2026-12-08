import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  FileText,
  Loader2,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { usePublicContent } from '../context/PublicContentContext';
import { AppRoute, InsightFormat, InsightRecord, ServiceFocus } from '../types';

const VERTICAL_FILTERS: ('todas' | ServiceFocus)[] = [
  'todas',
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

const VERTICAL_ROUTE_MAP: Record<ServiceFocus, { route: AppRoute; label: string }> = {
  'Desarrollo de Software': {
    route: '/desarrollo',
    label: 'Ver servicio de Desarrollo a la Medida',
  },
  'Ingeniería Empresarial': {
    route: '/ingenieria',
    label: 'Ver servicio de Ingeniería Empresarial',
  },
  'Consultoría Tecnológica': {
    route: '/consultoria',
    label: 'Ver servicio de Consultoría Tecnológica',
  },
  'Capacitación Corporativa': {
    route: '/capacitacion',
    label: 'Ver programa de Capacitación Corporativa',
  },
  'Evaluación General': {
    route: '/contacto',
    label: 'Ir a Evaluación y Contacto Directo',
  },
};

function formatPublishedDate(iso: string | null | undefined): string {
  if (!iso) return 'Reciente';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-VE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

function renderSafeBodyBlocks(body: string) {
  const blocks = body
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, index) => {
    if (block.startsWith('### ')) {
      return (
        <h3
          key={index}
          className="font-display font-bold text-lg sm:text-xl text-white tracking-tight pt-4"
        >
          {block.slice(4).trim()}
        </h3>
      );
    }

    if (block.startsWith('## ')) {
      return (
        <h2
          key={index}
          className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight pt-5"
        >
          {block.slice(3).trim()}
        </h2>
      );
    }

    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const isBulletList =
      lines.length > 0 && lines.every((line) => line.startsWith('- ') || line.startsWith('• '));

    if (isBulletList) {
      return (
        <ul key={index} className="space-y-2.5 pl-1">
          {lines.map((line, liIdx) => (
            <li
              key={liIdx}
              className="font-sans text-base text-gray-300 leading-relaxed flex items-start gap-2.5"
            >
              <span className="font-mono text-brand-primary font-bold mt-0.5">—</span>
              <span>{line.slice(2).trim()}</span>
            </li>
          ))}
        </ul>
      );
    }

    return (
      <p
        key={index}
        className="font-sans text-base text-gray-300 leading-[1.7] whitespace-pre-line"
      >
        {block}
      </p>
    );
  });
}

export default function InsightsPage() {
  const {
    insightSlug,
    navigate,
    navigateToInsight,
    goToConversion,
    applyInsightSeo,
  } = useNavigation();
  const { insights, loading, error, refresh } = usePublicContent();

  const [formatFilter, setFormatFilter] = useState<'todos' | InsightFormat>('todos');
  const [verticalFilter, setVerticalFilter] = useState<'todas' | ServiceFocus>('todas');

  // Detail state for /insights/:slug
  const [detailInsight, setDetailInsight] = useState<InsightRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailNotFound, setDetailNotFound] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    if (!insightSlug) {
      setDetailInsight(null);
      setDetailNotFound(false);
      setDetailLoading(false);
      return;
    }

    const cached = insights.find((item) => item.slug === insightSlug) || null;
    if (cached) {
      setDetailInsight(cached);
      setDetailNotFound(false);
      applyInsightSeo(cached);
    }

    let cancelled = false;
    setDetailLoading(!cached);
    setOpenFaqIndex(0);

    fetch(`/api/insights/${encodeURIComponent(insightSlug)}`)
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 404) {
          setDetailInsight(null);
          setDetailNotFound(true);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { insight?: InsightRecord };
          if (data.insight) {
            setDetailInsight(data.insight);
            setDetailNotFound(false);
            applyInsightSeo(data.insight);
          }
        }
      })
      .catch(() => {
        if (!cancelled && !cached) {
          setDetailNotFound(true);
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [insightSlug, insights, applyInsightSeo]);

  const filteredInsights = useMemo(() => {
    return insights.filter((item) => {
      if (formatFilter !== 'todos' && item.format !== formatFilter) return false;
      if (verticalFilter !== 'todas' && item.serviceFocus !== verticalFilter) return false;
      return true;
    });
  }, [insights, formatFilter, verticalFilter]);

  // Article / Technical Note Detail View
  if (insightSlug) {
    if (detailLoading && !detailInsight) {
      return (
        <section className="pt-28 pb-24 min-h-[70vh] bg-[#0b0f19]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center gap-3 text-sm font-mono text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin text-brand-primary" />
            <span>Cargando publicación técnica...</span>
          </div>
        </section>
      );
    }

    if (detailNotFound || !detailInsight) {
      return (
        <section className="pt-28 pb-24 min-h-[70vh] bg-[#0b0f19]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl bg-brand-card border border-brand-border p-8 text-center space-y-4">
              <FileText className="w-9 h-9 text-gray-500 mx-auto" />
              <h1 className="font-display font-bold text-2xl text-white">
                Publicación no disponible
              </h1>
              <p className="font-sans text-sm text-gray-400 max-w-md mx-auto leading-relaxed">
                El artículo o nota técnica solicitada no existe o aún se encuentra en estado borrador dentro de la Backoffice.
              </p>
              <button
                onClick={() => navigate('/insights')}
                className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-mono text-white inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a Insights</span>
              </button>
            </div>
          </div>
        </section>
      );
    }

    const verticalTarget = VERTICAL_ROUTE_MAP[detailInsight.serviceFocus];

    return (
      <article className="pt-28 pb-24 bg-[#0b0f19]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Breadcrumb & Back link */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-brand-border/60">
            <button
              onClick={() => navigate('/insights')}
              className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-brand-primary" />
              <span>Todos los Insights</span>
            </button>

            <span className="font-mono text-xs text-gray-400 tabular-nums">
              {detailInsight.format === 'articulo' ? 'Artículo técnico con FAQ' : 'Nota técnica'} ·{' '}
              {detailInsight.serviceFocus}
            </span>
          </div>

          {/* Article Header */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-400 tabular-nums">
              <span className="text-brand-primary font-semibold">
                {detailInsight.serviceFocus}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatPublishedDate(detailInsight.publishedAt || detailInsight.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{detailInsight.readingTimeMinutes} min de lectura</span>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight text-balance leading-[1.15]">
              {detailInsight.title}
            </h1>
          </header>

          {/* Executive Summary Block */}
          <section
            aria-label="Resumen ejecutivo"
            className="rounded-xl bg-brand-card border border-brand-border p-6 space-y-2"
          >
            <span className="font-mono text-xs font-semibold text-brand-secondary uppercase tracking-wider block">
              Resumen Ejecutivo
            </span>
            <p className="font-sans text-base text-gray-200 leading-relaxed">
              {detailInsight.summary}
            </p>
          </section>

          {/* Main Technical Body */}
          <div className="space-y-5 max-w-[70ch]">
            {renderSafeBodyBlocks(detailInsight.body)}
          </div>

          {/* FAQ Section (for articles with FAQ) */}
          {detailInsight.faqs.length > 0 && (
            <section
              aria-label="Preguntas frecuentes"
              className="pt-8 border-t border-brand-border/60 space-y-5"
            >
              <div>
                <span className="font-mono text-xs text-brand-primary font-semibold uppercase tracking-wider block mb-1.5">
                  Preguntas Frecuentes
                </span>
                <h2 className="font-display font-bold text-2xl text-white tracking-tight">
                  Criterios Clave sobre este Tema
                </h2>
              </div>

              <div className="space-y-3">
                {detailInsight.faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-brand-card border border-brand-border overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-brand-dark/40 transition-colors cursor-pointer"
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
                        <div className="px-5 pb-5 pt-1 text-sm text-gray-300 leading-relaxed border-t border-brand-border/50">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Contextual Vertical + Session CTA */}
          <section className="rounded-xl bg-brand-card border border-brand-border p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-lg">
              <span className="font-mono text-xs text-brand-primary block">
                Vertical relacionada · {detailInsight.serviceFocus}
              </span>
              <h2 className="font-display font-bold text-lg text-white">
                ¿Evaluando una decisión similar en tu organización?
              </h2>
              <p className="font-sans text-xs sm:text-sm text-gray-400">
                Conversa directamente con un ingeniero senior de Pixaco o revisa el alcance de esta vertical.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {verticalTarget && (
                <button
                  onClick={() => navigate(verticalTarget.route)}
                  className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-display font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {verticalTarget.label}
                </button>
              )}
              <button
                onClick={() =>
                  goToConversion({
                    serviceFocus: detailInsight.serviceFocus,
                    preferredMode: 'schedule',
                    contextSummary: `Consulta originada desde Insight: ${detailInsight.title}`,
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary text-white text-xs font-display font-semibold hover:brightness-110 transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Agendar Sesión</span>
              </button>
            </div>
          </section>
        </div>
      </article>
    );
  }

  // Index View (/insights)
  return (
    <section className="pt-28 pb-24 min-h-[75vh] bg-[#0b0f19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Editorial Header */}
        <header className="max-w-3xl space-y-4">
          <span className="font-mono text-xs text-brand-secondary font-semibold tracking-wider uppercase block">
            Publicaciones de Ingeniería
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight text-balance">
            Insights Técnicos y Notas de Arquitectura
          </h1>
          <p className="font-sans text-base sm:text-lg text-gray-300 leading-relaxed">
            Artículos cortos con resumen ejecutivo y preguntas frecuentes, junto a notas técnicas directas vinculadas a nuestras cuatro líneas de ingeniería.
          </p>
        </header>

        {/* Interactive Filters */}
        <div className="rounded-xl bg-brand-card border border-brand-border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['todos', 'Todas las piezas'],
                ['articulo', 'Artículos con FAQ'],
                ['nota', 'Notas técnicas'],
              ] as const
            ).map(([key, label]) => {
              const active = formatFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setFormatFilter(key)}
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
            <label htmlFor="insights-vertical-filter" className="font-mono text-xs text-gray-400">
              Vertical:
            </label>
            <select
              id="insights-vertical-filter"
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

        {/* Content Grid / Loading / Empty / Error */}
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="rounded-xl bg-brand-card border border-brand-border p-6 space-y-4 animate-pulse"
              >
                <div className="h-3 w-48 bg-brand-dark rounded" />
                <div className="h-6 w-5/6 bg-brand-dark rounded" />
                <div className="h-4 w-full bg-brand-dark rounded" />
                <div className="h-4 w-2/3 bg-brand-dark rounded" />
              </div>
            ))}
          </div>
        ) : filteredInsights.length === 0 ? (
          <div className="rounded-xl bg-brand-card border border-brand-border p-10 sm:p-14 text-center space-y-4">
            <BookOpen className="w-9 h-9 text-gray-500 mx-auto" />
            <h2 className="font-display font-bold text-xl text-white">
              {insights.length === 0
                ? 'Aún no hay publicaciones en Insights'
                : 'Sin publicaciones con los filtros seleccionados'}
            </h2>
            <p className="font-sans text-sm text-gray-400 max-w-lg mx-auto leading-relaxed">
              {insights.length === 0
                ? 'Esta sección editorial publica artículos breves con FAQ y notas técnicas cargadas directamente desde la Backoffice de Pixaco.'
                : 'Prueba cambiar el formato o la vertical para explorar otras piezas técnicas.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {insights.length > 0 ? (
                <button
                  onClick={() => {
                    setFormatFilter('todos');
                    setVerticalFilter('todas');
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-mono text-white cursor-pointer"
                >
                  Mostrar todas
                </button>
              ) : (
                <>
                  <button
                    onClick={() => navigate('/proyectos')}
                    className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-display font-semibold text-white cursor-pointer"
                  >
                    Ver Logros y Proyectos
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredInsights.map((item) => (
              <article
                key={item.id}
                className="rounded-xl bg-brand-card border border-brand-border p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-brand-primary/50 transition-colors"
              >
                <div className="space-y-3">
                  {/* Zero-pill typographic metadata */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-400 tabular-nums">
                    <span className={item.format === 'articulo' ? 'text-brand-primary' : 'text-brand-secondary'}>
                      {item.format === 'articulo' ? 'Artículo con FAQ' : 'Nota técnica'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.serviceFocus}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.readingTimeMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPublishedDate(item.publishedAt || item.createdAt)}</span>
                  </div>

                  <h2 className="font-display font-bold text-xl text-white tracking-tight">
                    <button
                      onClick={() => navigateToInsight(item.slug)}
                      className="text-left hover:text-brand-primary transition-colors cursor-pointer"
                    >
                      {item.title}
                    </button>
                  </h2>

                  <p className="font-sans text-sm text-gray-300 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-brand-border/60 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-gray-400 tabular-nums">
                    {item.faqs.length > 0
                      ? `${item.faqs.length} ${item.faqs.length === 1 ? 'pregunta FAQ' : 'preguntas FAQ'}`
                      : 'Lectura directa'}
                  </span>

                  <button
                    onClick={() => navigateToInsight(item.slug)}
                    className="inline-flex items-center gap-2 text-xs font-display font-semibold text-white hover:text-brand-primary transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Leer publicación</span>
                    <ArrowRight className="w-4 h-4 text-brand-primary" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
