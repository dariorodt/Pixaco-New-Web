import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FaqItem, InsightFormat, InsightRecord, ServiceFocus } from '../../types';
import { useNavigation } from '../../context/NavigationContext';

const SERVICE_OPTIONS: ServiceFocus[] = [
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

function slugifyPreview(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

interface AdminInsightsManagerProps {
  token: string;
  onUnauthorized: () => void;
  onPublicContentChanged: () => void;
  refreshSignal: number;
}

export default function AdminInsightsManager({
  token,
  onUnauthorized,
  onPublicContentChanged,
  refreshSignal,
}: AdminInsightsManagerProps) {
  const { navigateToInsight } = useNavigation();
  const [items, setItems] = useState<InsightRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formatFilter, setFormatFilter] = useState<'todos' | InsightFormat>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Editor state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [format, setFormat] = useState<InsightFormat>('articulo');
  const [serviceFocus, setServiceFocus] = useState<ServiceFocus>('Consultoría Tecnológica');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [readingTimeMinutes, setReadingTimeMinutes] = useState(4);
  const [faqs, setFaqs] = useState<FaqItem[]>([{ question: '', answer: '' }]);
  const [published, setPublished] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/insights', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { insights?: InsightRecord[]; error?: string };
      if (!res.ok) {
        setError(data.error || 'Error al cargar publicaciones.');
        return;
      }
      setItems(data.insights || []);
    } catch {
      setError('Error de red al consultar Insights.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    void fetchInsights();
  }, [fetchInsights, refreshSignal]);

  const openCreateForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setFormat('articulo');
    setServiceFocus('Consultoría Tecnológica');
    setSummary('');
    setBody('');
    setReadingTimeMinutes(4);
    setFaqs([{ question: '', answer: '' }]);
    setPublished(false);
    setFormError('');
    setIsEditorOpen(true);
  };

  const openEditForm = (item: InsightRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setSlugTouched(true);
    setFormat(item.format);
    setServiceFocus(item.serviceFocus);
    setSummary(item.summary);
    setBody(item.body);
    setReadingTimeMinutes(item.readingTimeMinutes);
    setFaqs(item.faqs.length > 0 ? item.faqs : [{ question: '', answer: '' }]);
    setPublished(item.published);
    setFormError('');
    setIsEditorOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyPreview(val));
    }
  };

  const handleFaqChange = (index: number, field: 'question' | 'answer', value: string) => {
    setFaqs((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      const cleanedFaqs =
        format === 'articulo'
          ? faqs.filter((f) => f.question.trim() && f.answer.trim())
          : [];

      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugifyPreview(title),
        format,
        serviceFocus,
        summary: summary.trim(),
        body: body.trim(),
        readingTimeMinutes: Number(readingTimeMinutes) || 3,
        faqs: cleanedFaqs,
        published,
      };

      const url =
        editingId !== null ? `/api/admin/insights/${editingId}` : '/api/admin/insights';
      const method = editingId !== null ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        insight?: InsightRecord;
        error?: string;
      };

      if (!res.ok || !data.insight) {
        setFormError(data.error || 'No fue posible guardar la publicación.');
        return;
      }

      await fetchInsights();
      onPublicContentChanged();
      setIsEditorOpen(false);
    } catch {
      setFormError('Error de conexión al guardar la publicación.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/insights/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        if (editingId === id) setIsEditorOpen(false);
        onPublicContentChanged();
      }
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const publishedCount = items.filter((i) => i.published).length;
    const articleCount = items.filter((i) => i.format === 'articulo').length;
    return {
      total: items.length,
      published: publishedCount,
      drafts: items.length - publishedCount,
      articles: articleCount,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (formatFilter !== 'todos' && item.format !== formatFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.slug.toLowerCase().includes(q) &&
        !item.serviceFocus.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, formatFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-gray-400 uppercase tracking-wider block">
            Total Insights
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.total}
          </span>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-emerald-400 uppercase tracking-wider block">
            Publicados
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.published}
          </span>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-amber-400 uppercase tracking-wider block">
            Borradores
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.drafts}
          </span>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-sky-400 uppercase tracking-wider block">
            Artículos con FAQ
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.articles}
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-brand-card border border-brand-border rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, slug o vertical..."
              className="w-full bg-brand-dark border border-brand-border rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-500"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ['todos', 'Todos'],
                ['articulo', 'Artículos FAQ'],
                ['nota', 'Notas técnicas'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFormatFilter(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-mono whitespace-nowrap cursor-pointer ${
                  formatFilter === key
                    ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/50 font-semibold'
                    : 'bg-brand-dark text-gray-400 border border-brand-border hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={openCreateForm}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-display font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva Publicación</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
        >
          {error}
        </div>
      )}

      {/* Main Split: List + Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            isEditorOpen ? 'lg:col-span-6' : 'lg:col-span-12'
          } bg-brand-card border border-brand-border rounded-lg overflow-hidden`}
        >
          {loading && items.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs font-mono text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
              <span>Cargando Insights...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-gray-600 mx-auto" />
              <h2 className="font-display font-bold text-base text-white">
                {items.length === 0
                  ? 'Aún no has creado artículos ni notas técnicas'
                  : 'Sin resultados para este filtro'}
              </h2>
              <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                Publica artículos cortos con resumen y preguntas frecuentes o notas técnicas vinculadas a una vertical para fortalecer el posicionamiento SEO y AEO.
              </p>
              {items.length === 0 && (
                <button
                  onClick={openCreateForm}
                  className="px-4 py-2 rounded-lg bg-brand-primary text-brand-dark font-display font-semibold text-xs cursor-pointer"
                >
                  Crear Primer Insight
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-brand-border/60">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-brand-dark/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-gray-400 tabular-nums">
                      <span
                        className={
                          item.published ? 'text-emerald-400 font-semibold' : 'text-amber-400'
                        }
                      >
                        {item.published ? 'Publicado' : 'Borrador'}
                      </span>
                      <span>·</span>
                      <span>{item.format === 'articulo' ? 'Artículo FAQ' : 'Nota técnica'}</span>
                      <span>·</span>
                      <span>{item.serviceFocus}</span>
                      <span>·</span>
                      <span>/{item.slug}</span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-gray-400 line-clamp-1">{item.summary}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.published && (
                      <button
                        onClick={() => navigateToInsight(item.slug)}
                        title="Abrir vista pública"
                        className="p-2 rounded-lg bg-brand-dark border border-brand-border hover:border-brand-primary text-gray-300 hover:text-white cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => openEditForm(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-mono text-gray-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={deleting}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-xs font-mono text-white cursor-pointer"
                      >
                        {deleting ? '...' : 'Confirmar'}
                      </button>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label="Eliminar publicación"
                        className="p-2 rounded-lg bg-brand-dark border border-brand-border hover:border-red-500/60 text-gray-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create / Edit Drawer */}
        {isEditorOpen && (
          <form
            onSubmit={handleSave}
            className="lg:col-span-6 bg-brand-card border border-brand-border rounded-lg p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-brand-border/70">
              <h2 className="font-display font-bold text-base text-white">
                {editingId !== null ? 'Editar Publicación' : 'Nueva Publicación de Insight'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-brand-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Formato
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as InsightFormat)}
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                >
                  <option value="articulo">Artículo técnico con Resumen y FAQ</option>
                  <option value="nota">Nota técnica corta por vertical</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Vertical vinculada
                </label>
                <select
                  value={serviceFocus}
                  onChange={(e) => setServiceFocus(e.target.value as ServiceFocus)}
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 mb-1">
                Título (H1 / SEO Title)
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Ej. Cuándo migrar un sistema legacy con el patrón Strangler Fig"
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Slug URL (/insights/{slug || 'ejemplo'})
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="migracion-legacy-strangler-fig"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Lectura (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={readingTimeMinutes}
                  onChange={(e) => setReadingTimeMinutes(Number(e.target.value) || 3)}
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 mb-1">
                Resumen Ejecutivo (Meta descripción y extracto AEO)
              </label>
              <textarea
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Síntesis directa en 1–2 frases del criterio técnico principal..."
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 mb-1">
                Contenido Técnico (usa líneas en blanco entre párrafos, ## Subtítulos y - listas)
              </label>
              <textarea
                rows={8}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={'## Contexto del problema\n\nExplicación técnica clara...\n\n## Criterios recomendados\n\n- Primer criterio\n- Segundo criterio'}
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white font-sans leading-relaxed focus:outline-none focus:border-brand-primary"
              />
            </div>

            {format === 'articulo' && (
              <div className="space-y-3 pt-2 border-t border-brand-border/70">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-brand-primary uppercase tracking-wider">
                    Preguntas Frecuentes (FAQPage Schema)
                  </span>
                  <button
                    type="button"
                    onClick={() => setFaqs((prev) => [...prev, { question: '', answer: '' }])}
                    className="px-2.5 py-1 rounded bg-brand-dark border border-brand-border hover:border-brand-primary text-[11px] font-mono text-gray-200 cursor-pointer"
                  >
                    + Agregar FAQ
                  </button>
                </div>

                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-brand-dark/70 border border-brand-border/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-gray-400">
                        Pregunta #{idx + 1}
                      </span>
                      {faqs.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFaqs((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[11px] font-mono text-gray-400 hover:text-red-400 cursor-pointer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => handleFaqChange(idx, 'question', e.target.value)}
                      placeholder="¿Cuál es la duda clave que responde el artículo?"
                      className="w-full bg-brand-dark border border-brand-border rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-brand-primary"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => handleFaqChange(idx, 'answer', e.target.value)}
                      placeholder="Respuesta directa y verificable..."
                      className="w-full bg-brand-dark border border-brand-border rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-brand-border/70">
              <label className="inline-flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="rounded border-brand-border bg-brand-dark text-brand-primary focus:ring-brand-primary"
                />
                <span>Publicar inmediatamente en /insights y sitemap.xml</span>
              </label>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="px-3.5 py-2 rounded-lg bg-brand-dark border border-brand-border text-xs text-gray-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-display font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingId !== null ? 'Guardar Cambios' : 'Crear Publicación'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
