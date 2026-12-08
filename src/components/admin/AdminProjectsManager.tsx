import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Briefcase, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ProjectRecord, ProjectStatus, ServiceFocus } from '../../types';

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

interface AdminProjectsManagerProps {
  token: string;
  onUnauthorized: () => void;
  onPublicContentChanged: () => void;
  refreshSignal: number;
}

export default function AdminProjectsManager({
  token,
  onUnauthorized,
  onPublicContentChanged,
  refreshSignal,
}: AdminProjectsManagerProps) {
  const [items, setItems] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState<'todos' | ProjectStatus>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [clientLabel, setClientLabel] = useState('');
  const [serviceFocus, setServiceFocus] = useState<ServiceFocus>('Desarrollo de Software');
  const [status, setStatus] = useState<ProjectStatus>('en_progreso');
  const [completedAt, setCompletedAt] = useState('');
  const [challenge, setChallenge] = useState('');
  const [solution, setSolution] = useState('');
  const [outcome, setOutcome] = useState('');
  const [stackInput, setStackInput] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [published, setPublished] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { projects?: ProjectRecord[]; error?: string };
      if (!res.ok) {
        setError(data.error || 'Error cargando proyectos.');
        return;
      }
      setItems(data.projects || []);
    } catch {
      setError('Error de red al consultar proyectos.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects, refreshSignal]);

  const openCreateForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setClientLabel('');
    setServiceFocus('Desarrollo de Software');
    setStatus('en_progreso');
    setCompletedAt('');
    setChallenge('');
    setSolution('');
    setOutcome('');
    setStackInput('');
    setProjectUrl('');
    setDisplayOrder(0);
    setPublished(false);
    setFormError('');
    setIsEditorOpen(true);
  };

  const openEditForm = (item: ProjectRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setSlugTouched(true);
    setClientLabel(item.clientLabel || '');
    setServiceFocus(item.serviceFocus);
    setStatus(item.status);
    setCompletedAt(item.completedAt || '');
    setChallenge(item.challenge);
    setSolution(item.solution);
    setOutcome(item.outcome);
    setStackInput(item.stack.join(', '));
    setProjectUrl(item.projectUrl || '');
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
        title: title.trim(),
        slug: slug.trim() || slugifyPreview(title),
        clientLabel: clientLabel.trim() || null,
        serviceFocus,
        status,
        completedAt: status === 'terminado' ? completedAt.trim() || null : null,
        challenge: challenge.trim(),
        solution: solution.trim(),
        outcome: outcome.trim(),
        stack: stackInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        projectUrl: projectUrl.trim() || null,
        displayOrder: Number(displayOrder) || 0,
        published,
      };

      const url =
        editingId !== null ? `/api/admin/projects/${editingId}` : '/api/admin/projects';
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
        project?: ProjectRecord;
        error?: string;
      };
      if (!res.ok || !data.project) {
        setFormError(data.error || 'No se pudo guardar el proyecto.');
        return;
      }

      await fetchProjects();
      onPublicContentChanged();
      setIsEditorOpen(false);
    } catch {
      setFormError('Error de conexión al guardar el proyecto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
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
    const publishedCount = items.filter((p) => p.published).length;
    const inProgress = items.filter((p) => p.status === 'en_progreso').length;
    const completed = items.filter((p) => p.status === 'terminado').length;
    return {
      total: items.length,
      published: publishedCount,
      inProgress,
      completed,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'todos' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !(item.clientLabel || '').toLowerCase().includes(q) &&
        !item.serviceFocus.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-gray-400 uppercase tracking-wider block">
            Total Proyectos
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
            En Progreso
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.inProgress}
          </span>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-lg p-4">
          <span className="font-mono text-[11px] text-sky-400 uppercase tracking-wider block">
            Terminados
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
            {stats.completed}
          </span>
        </div>
      </div>

      <div className="bg-brand-card border border-brand-border rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, cliente/sector o vertical..."
              className="w-full bg-brand-dark border border-brand-border rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-500"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ['todos', 'Todos'],
                ['en_progreso', 'En progreso'],
                ['terminado', 'Terminados'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-mono whitespace-nowrap cursor-pointer ${
                  statusFilter === key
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
          <span>Nuevo Proyecto</span>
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
              <span>Cargando proyectos...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <Briefcase className="w-8 h-8 text-gray-600 mx-auto" />
              <h2 className="font-display font-bold text-base text-white">
                {items.length === 0
                  ? 'Aún no hay proyectos ni logros registrados'
                  : 'Sin coincidencias para este filtro'}
              </h2>
              <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                Documenta desarrollos en curso o entregas terminadas con su desafío, arquitectura aplicada y resultado medible para mostrar en /proyectos.
              </p>
              {items.length === 0 && (
                <button
                  onClick={openCreateForm}
                  className="px-4 py-2 rounded-lg bg-brand-primary text-brand-dark font-display font-semibold text-xs cursor-pointer"
                >
                  Registrar Primer Proyecto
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
                          item.status === 'terminado'
                            ? 'text-emerald-400 font-semibold'
                            : 'text-amber-400 font-semibold'
                        }
                      >
                        {item.status === 'terminado' ? 'Terminado' : 'En progreso'}
                      </span>
                      <span>·</span>
                      <span>{item.published ? 'Visible en web' : 'Oculto (borrador)'}</span>
                      <span>·</span>
                      <span>{item.serviceFocus}</span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-gray-400 line-clamp-1">{item.outcome}</p>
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
                        aria-label="Eliminar proyecto"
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
                {editingId !== null ? 'Editar Proyecto o Logro' : 'Nuevo Proyecto o Logro'}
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
                  Estado operativo
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                >
                  <option value="en_progreso">En progreso</option>
                  <option value="terminado">Terminado</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Vertical asociada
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
                Título del proyecto o logro
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugifyPreview(e.target.value));
                }}
                placeholder="Ej. Plataforma de control de despacho e inventario offline"
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Slug identificador
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="despacho-inventario-offline"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Cliente o sector (opcional)
                </label>
                <input
                  type="text"
                  value={clientLabel}
                  onChange={(e) => setClientLabel(e.target.value)}
                  placeholder="Distribuidora Agroindustrial (VE)"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 mb-1">
                Desafío técnico
              </label>
              <textarea
                rows={2}
                required
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                placeholder="Situación inicial, restricciones de red/hardware o cuellos de botella..."
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 mb-1">
                Solución y arquitectura aplicada
              </label>
              <textarea
                rows={3}
                required
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                placeholder="Qué se diseñó, integraciones ERP o decisiones técnicas clave..."
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 mb-1">
                Logro / Resultado medible o meta del proyecto
              </label>
              <textarea
                rows={2}
                required
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="Ej. Cero pérdidas de facturación por cortes de red y conciliación en 5 minutos..."
                className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Stack (separado por comas)
                </label>
                <input
                  type="text"
                  value={stackInput}
                  onChange={(e) => setStackInput(e.target.value)}
                  placeholder="TypeScript, Node.js, PostgreSQL, Docker"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  URL pública opcional (https://...)
                </label>
                <input
                  type="url"
                  value={projectUrl}
                  onChange={(e) => setProjectUrl(e.target.value)}
                  placeholder="https://cliente.com"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {status === 'terminado' && (
                <div>
                  <label className="block text-[11px] font-mono text-gray-400 mb-1">
                    Fecha o mes de entrega
                  </label>
                  <input
                    type="text"
                    value={completedAt}
                    onChange={(e) => setCompletedAt(e.target.value)}
                    placeholder="Diciembre 2026"
                    className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  Orden de aparición (menor primero)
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
                <span>Publicar en la página pública /proyectos</span>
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
                <span>{editingId !== null ? 'Guardar Proyecto' : 'Crear Proyecto'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
