import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Pencil, Plus, Quote, Trash2, X } from 'lucide-react';
import { ServiceFocus, TestimonialRecord } from '../../types';

const SERVICE_OPTIONS: ServiceFocus[] = [
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

interface AdminTestimonialsManagerProps {
  token: string;
  onUnauthorized: () => void;
  onPublicContentChanged: () => void;
  refreshSignal: number;
}

export default function AdminTestimonialsManager({
  token,
  onUnauthorized,
  onPublicContentChanged,
  refreshSignal,
}: AdminTestimonialsManagerProps) {
  const [items, setItems] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [company, setCompany] = useState('');
  const [serviceFocus, setServiceFocus] = useState<ServiceFocus>('Desarrollo de Software');
  const [impactMetric, setImpactMetric] = useState('');
  const [quote, setQuote] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [published, setPublished] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTestimonials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/testimonials', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        testimonials?: TestimonialRecord[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Error cargando testimonios.');
        return;
      }
      setItems(data.testimonials || []);
    } catch {
      setError('Error de red al consultar testimonios.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    void fetchTestimonials();
  }, [fetchTestimonials, refreshSignal]);

  const openCreateForm = () => {
    setEditingId(null);
    setAuthorName('');
    setAuthorRole('');
    setCompany('');
    setServiceFocus('Desarrollo de Software');
    setImpactMetric('');
    setQuote('');
    setDisplayOrder(0);
    setPublished(false);
    setFormError('');
    setIsEditorOpen(true);
  };

  const openEditForm = (item: TestimonialRecord) => {
    setEditingId(item.id);
    setAuthorName(item.authorName);
    setAuthorRole(item.authorRole);
    setCompany(item.company);
    setServiceFocus(item.serviceFocus);
    setImpactMetric(item.impactMetric || '');
    setQuote(item.quote);
    setDisplayOrder(item.displayOrder);
    setPublished(item.published);
    setFormError('');
    setIsEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        authorName: authorName.trim(),
        authorRole: authorRole.trim(),
        company: company.trim(),
        serviceFocus,
        impactMetric: impactMetric.trim() || null,
        quote: quote.trim(),
        displayOrder: Number(displayOrder) || 0,
        published,
      };

      const url =
        editingId !== null
          ? `/api/admin/testimonials/${editingId}`
          : '/api/admin/testimonials';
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
        testimonial?: TestimonialRecord;
        error?: string;
      };
      if (!res.ok || !data.testimonial) {
        setFormError(data.error || 'No se pudo guardar el testimonio.');
        return;
      }

      await fetchTestimonials();
      onPublicContentChanged();
      setIsEditorOpen(false);
    } catch {
      setFormError('Error de conexión al guardar el testimonio.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/testimonials/${id}`, {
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
    const publishedCount = items.filter((t) => t.published).length;
    return {
      total: items.length,
      published: publishedCount,
      drafts: items.length - publishedCount,
    };
  }, [items]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-gray-400 uppercase tracking-wider block">
            Total Testimonios
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.total}
          </span>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-emerald-400 uppercase tracking-wider block">
            Visibles en Portada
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
      </div>

      <div className="bg-brand-card border border-brand-border rounded-lg p-4 flex items-center justify-between gap-3">
        <p className="text-xs text-gray-400">
          Los testimonios publicados se muestran en la portada principal y generan datos estructurados <code className="font-mono text-gray-300">Review</code>.
        </p>
        <button
          onClick={openCreateForm}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-display font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Testimonio</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            isEditorOpen ? 'lg:col-span-6' : 'lg:col-span-12'
          } bg-brand-card border border-brand-border rounded-lg overflow-hidden`}
        >
          {loading && items.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs font-mono text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
              <span>Cargando testimonios...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <Quote className="w-8 h-8 text-gray-600 mx-auto" />
              <h2 className="font-display font-bold text-base text-white">
                Aún no hay testimonios registrados
              </h2>
              <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                Carga aquí las recomendaciones verificadas de clientes (nombre, cargo, organización y resultado concreto) para mostrarlas en la portada.
              </p>
              <button
                onClick={openCreateForm}
                className="px-4 py-2 rounded-lg bg-brand-primary text-brand-dark font-display font-semibold text-xs cursor-pointer"
              >
                Agregar Primer Testimonio
              </button>
            </div>
          ) : (
            <div className="divide-y divide-brand-border/60">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-brand-dark/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-gray-400">
                      <span
                        className={
                          item.published ? 'text-emerald-400 font-semibold' : 'text-amber-400'
                        }
                      >
                        {item.published ? 'Publicado' : 'Borrador'}
                      </span>
                      <span>·</span>
                      <span>{item.serviceFocus}</span>
                      {item.impactMetric && (
                        <>
                          <span>·</span>
                          <span className="text-brand-primary">{item.impactMetric}</span>
                        </>
                      )}
                    </div>
                    <div className="font-display font-bold text-sm text-white">
                      {item.authorName} · {item.authorRole} ({item.company})
                    </div>
                    <p className="text-xs text-gray-300 line-clamp-2">“{item.quote}”</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                        aria-label="Eliminar testimonio"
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

        {isEditorOpen && (
          <form
            onSubmit={handleSave}
            className="lg:col-span-6 bg-brand-card border border-brand-border rounded-lg p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-brand-border/70">
              <h2 className="font-display font-bold text-base text-white">
                {editingId !== null ? 'Editar Testimonio' : 'Nuevo Testimonio de Cliente'}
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
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Nombre del cliente"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Cargo
                </label>
                <input
                  type="text"
                  required
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="Ej. Director de Operaciones / CTO"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Empresa u Organización
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Nombre de la empresa"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Vertical atendida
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
                Cita / Testimonio textual
              </label>
              <textarea
                rows={4}
                required
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Qué problema había antes, cómo intervino Pixaco y qué resultado obtuvieron..."
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Resultado destacado (opcional)
                </label>
                <input
                  type="text"
                  value={impactMetric}
                  onChange={(e) => setImpactMetric(e.target.value)}
                  placeholder="Ej. -45% tiempo de cierre diario"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Orden en portada
                </label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-brand-border/70">
              <label className="inline-flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="rounded border-brand-border bg-brand-dark text-brand-primary focus:ring-brand-primary"
                />
                <span>Publicar inmediatamente en la portada principal</span>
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
                <span>{editingId !== null ? 'Guardar Testimonio' : 'Crear Testimonio'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
