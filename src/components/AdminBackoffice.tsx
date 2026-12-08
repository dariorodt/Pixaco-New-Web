import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  Clock,
  Copy,
  FileText,
  Filter,
  Inbox,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Quote,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Terminal,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { usePublicContent } from '../context/PublicContentContext';
import { LeadRecord, LeadStats, LeadStatus, ServiceFocus } from '../types';
import AdminInsightsManager from './admin/AdminInsightsManager';
import AdminProjectsManager from './admin/AdminProjectsManager';
import AdminTestimonialsManager from './admin/AdminTestimonialsManager';

const STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string }
> = {
  nuevo: {
    label: 'Nuevo',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  en_revision: {
    label: 'En revisión',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  agendado: {
    label: 'Agendado',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  propuesta: {
    label: 'Propuesta',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  cerrado: {
    label: 'Cerrado',
    badgeClass: 'bg-emerald-600/20 text-emerald-200 border-emerald-500/40',
  },
  descartado: {
    label: 'Descartado',
    badgeClass: 'bg-gray-500/15 text-gray-400 border-gray-500/30',
  },
};

const SERVICE_FILTERS: ('todos' | ServiceFocus)[] = [
  'todos',
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-VE', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(d);
}

export default function AdminBackoffice() {
  const { navigate } = useNavigation();
  const { refresh: refreshPublicContent } = usePublicContent();

  // Auth & bootstrap state (token kept strictly in React memory)
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [configuredViaEnv, setConfiguredViaEnv] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'leads' | 'insights' | 'projects' | 'testimonials'>('leads');
  const [contentRefreshSignal, setContentRefreshSignal] = useState(0);

  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Leads workspace state
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [stats, setStats] = useState<LeadStats>({
    total: 0,
    nuevos: 0,
    agendados: 0,
    conBrief: 0,
  });
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadsError, setLeadsError] = useState('');

  const [statusFilter, setStatusFilter] = useState<'todos' | LeadStatus>('todos');
  const [serviceFilter, setServiceFilter] = useState<'todos' | ServiceFocus>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected lead detail state
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [noteAuthor, setNoteAuthor] = useState('Equipo Pixaco');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingLead, setDeletingLead] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const checkBootstrapStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const res = await fetch('/api/admin/auth/status');
      if (res.ok) {
        const data = (await res.json()) as {
          configuredViaEnv: boolean;
          needsSetup: boolean;
        };
        setConfiguredViaEnv(Boolean(data.configuredViaEnv));
        setNeedsSetup(Boolean(data.needsSetup));
      }
    } catch {
      setAuthError('No se pudo verificar el estado de autenticación del servidor.');
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    checkBootstrapStatus();
  }, [checkBootstrapStatus]);

  const fetchLeads = useCallback(async () => {
    if (!token) return;
    setLoadingLeads(true);
    setLeadsError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'todos') params.set('status', statusFilter);
      if (serviceFilter !== 'todos') params.set('serviceFocus', serviceFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/admin/leads?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        setToken(null);
        setAuthError('Tu sesión expiró. Ingresa nuevamente.');
        return;
      }

      const data = (await res.json()) as {
        leads?: LeadRecord[];
        stats?: LeadStats;
        error?: string;
      };

      if (!res.ok) {
        setLeadsError(data.error || 'Error cargando solicitudes.');
        return;
      }

      setLeads(data.leads || []);
      if (data.stats) setStats(data.stats);
    } catch {
      setLeadsError('Error de red al consultar la base de datos.');
    } finally {
      setLoadingLeads(false);
    }
  }, [token, statusFilter, serviceFilter, searchQuery]);

  useEffect(() => {
    if (token) {
      fetchLeads();
    }
  }, [token, fetchLeads]);

  const openLeadDetail = async (leadId: number) => {
    if (!token) return;
    setConfirmDeleteId(null);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { lead: LeadRecord };
        setSelectedLead(data.lead);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (needsSetup) {
      if (passcodeInput.length < 8) {
        setAuthError('La clave inicial debe tener al menos 8 caracteres.');
        return;
      }
      if (passcodeInput !== confirmPasscodeInput) {
        setAuthError('Las contraseñas ingresadas no coinciden.');
        return;
      }
    } else if (!passcodeInput) {
      setAuthError('Ingresa tu clave de administrador.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (!res.ok || !data.token) {
        if (data.needsSetup) {
          setNeedsSetup(true);
        }
        setAuthError(data.error || 'No se pudo iniciar sesión.');
        return;
      }

      setNeedsSetup(false);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setToken(data.token);
    } catch {
      setAuthError('Error de conexión con el servidor.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleStatusChange = async (leadId: number, newStatus: LeadStatus) => {
    if (!token || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.status === 401) {
        setToken(null);
        return;
      }

      if (res.ok) {
        const data = (await res.json()) as { lead: LeadRecord; stats?: LeadStats };
        setSelectedLead(data.lead);
        setLeads((prev) =>
          prev.map((item) =>
            item.id === leadId ? { ...item, status: data.lead.status, updatedAt: data.lead.updatedAt } : item
          )
        );
        if (data.stats) setStats(data.stats);
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedLead || !noteText.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/admin/leads/${selectedLead.id}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          author: noteAuthor.trim() || 'Equipo Pixaco',
          note: noteText.trim(),
        }),
      });

      if (res.status === 401) {
        setToken(null);
        return;
      }

      if (res.ok) {
        const data = (await res.json()) as { lead: LeadRecord };
        setSelectedLead(data.lead);
        setNoteText('');
        setLeads((prev) =>
          prev.map((item) =>
            item.id === selectedLead.id
              ? { ...item, notesCount: data.lead.notesCount, updatedAt: data.lead.updatedAt }
              : item
          )
        );
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteLead = async (leadId: number) => {
    if (!token || deletingLead) return;
    setDeletingLead(true);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { stats?: LeadStats };
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
        if (selectedLead?.id === leadId) setSelectedLead(null);
        setConfirmDeleteId(null);
        if (data.stats) setStats(data.stats);
      }
    } finally {
      setDeletingLead(false);
    }
  };

  const handleCopyEmail = async (email: string) => {
    await navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSessionExpired = useCallback(() => {
    setToken(null);
    setSelectedLead(null);
    setAuthError('Tu sesión expiró. Ingresa nuevamente.');
  }, []);

  // Unauthenticated View (Initial Setup OR Login Gate)
  if (!token) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col justify-between p-4 sm:p-8">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a pixaco.dev</span>
          </button>
          <span className="font-mono text-[11px] text-gray-500">BACKOFFICE PRIVADA · /admin</span>
        </div>

        <div className="max-w-md w-full mx-auto my-auto bg-brand-card border border-brand-border rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white shrink-0">
              {needsSetup ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <span className="font-mono text-[11px] text-brand-primary uppercase tracking-wider block">
                Pixaco Software Studio
              </span>
              <h1 className="font-display font-bold text-xl text-white">
                {authStatusLoading
                  ? 'Verificando acceso...'
                  : needsSetup
                    ? 'Configuración Inicial de Backoffice'
                    : 'Acceso a Backoffice de Leads'}
              </h1>
            </div>
          </div>

          {authStatusLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs font-mono text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
              <span>Consultando servidor Node.js...</span>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {needsSetup ? (
                <div className="p-3.5 rounded-lg bg-brand-dark border border-brand-border text-xs text-gray-300 leading-relaxed">
                  Aún no existe una clave administrativa configurada en el servidor. Define la clave inicial de acceso (mínimo 8 caracteres); también puedes sobrescribirla mediante <code className="font-mono text-brand-primary">ADMIN_PASSCODE</code> en las variables secretas del entorno.
                </div>
              ) : (
                <p className="text-xs text-gray-400 leading-relaxed">
                  Ingresa la contraseña administrativa {configuredViaEnv ? '(configurada en variables del servidor)' : ''} para consultar solicitudes, asignar estados y documentar notas técnicas.
                </p>
              )}

              <div>
                <label
                  htmlFor="admin-passcode"
                  className="block text-xs font-mono text-gray-400 mb-1.5"
                >
                  {needsSetup ? 'Nueva clave de administrador' : 'Contraseña de administrador'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="••••••••••••"
                  className="w-full bg-brand-dark border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              {needsSetup && (
                <div>
                  <label
                    htmlFor="admin-passcode-confirm"
                    className="block text-xs font-mono text-gray-400 mb-1.5"
                  >
                    Confirmar clave de administrador
                  </label>
                  <input
                    id="admin-passcode-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPasscodeInput}
                    onChange={(e) => {
                      setConfirmPasscodeInput(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="••••••••••••"
                    className="w-full bg-brand-dark border border-brand-border rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-primary"
                  />
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-display text-sm font-semibold hover:brightness-110 disabled:opacity-65 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>{needsSetup ? 'Guardar Clave e Ingresar' : 'Ingresar a Backoffice'}</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        <div className="text-center font-mono text-[11px] text-gray-600">
          Pixaco Software Studio · Consola de Administración
        </div>
      </div>
    );
  }

  // Authenticated SaaS Backoffice Workspace
  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col">
      {/* Workspace Top Bar */}
      <header className="sticky top-0 z-30 bg-brand-card border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary text-white flex items-center justify-center shrink-0">
              <Terminal className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-display font-bold text-white">Pixaco</span>
              <span className="text-gray-600">/</span>
              <span className="font-sans text-gray-300 truncate">Backoffice</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                if (activeTab === 'leads') {
                  void fetchLeads();
                } else {
                  setContentRefreshSignal((v) => v + 1);
                }
              }}
              disabled={activeTab === 'leads' && loadingLeads}
              className="px-3 py-1.5 rounded-lg bg-brand-dark border border-brand-border hover:border-brand-primary/60 text-xs font-mono text-gray-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  activeTab === 'leads' && loadingLeads ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-lg bg-brand-dark border border-brand-border hover:border-gray-500 text-xs font-sans text-gray-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sitio Público</span>
            </button>

            <button
              onClick={() => {
                setToken(null);
                setSelectedLead(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-brand-dark border border-brand-border hover:border-red-500/50 text-xs font-sans text-gray-300 hover:text-red-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1">
        {/* Workspace Section Switcher */}
        <nav
          aria-label="Módulos de Backoffice"
          className="flex flex-wrap items-center gap-2 border-b border-brand-border pb-4"
        >
          {(
            [
              { key: 'leads', label: 'Leads', icon: Inbox },
              { key: 'insights', label: 'Insights', icon: BookOpen },
              { key: 'projects', label: 'Proyectos y Logros', icon: Briefcase },
              { key: 'testimonials', label: 'Testimonios', icon: Quote },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-display font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/50'
                    : 'bg-brand-card text-gray-300 border border-brand-border hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {activeTab === 'insights' && (
          <AdminInsightsManager
            token={token}
            onUnauthorized={handleSessionExpired}
            onPublicContentChanged={() => void refreshPublicContent()}
            refreshSignal={contentRefreshSignal}
          />
        )}

        {activeTab === 'projects' && (
          <AdminProjectsManager
            token={token}
            onUnauthorized={handleSessionExpired}
            onPublicContentChanged={() => void refreshPublicContent()}
            refreshSignal={contentRefreshSignal}
          />
        )}

        {activeTab === 'testimonials' && (
          <AdminTestimonialsManager
            token={token}
            onUnauthorized={handleSessionExpired}
            onPublicContentChanged={() => void refreshPublicContent()}
            refreshSignal={contentRefreshSignal}
          />
        )}

        {activeTab === 'leads' && (
          <>
            {/* KPI Strip — Flat single-elevation surfaces, tabular-nums */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-brand-card border border-brand-border rounded-lg p-4">
            <span className="font-mono text-[11px] text-gray-400 uppercase tracking-wider block">
              Total de Solicitudes
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
              {stats.total}
            </span>
          </div>

          <div className="bg-brand-card border border-brand-border rounded-lg p-4">
            <span className="font-mono text-[11px] text-sky-400 uppercase tracking-wider block">
              Nuevos sin Atender
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
              {stats.nuevos}
            </span>
          </div>

          <div className="bg-brand-card border border-brand-border rounded-lg p-4">
            <span className="font-mono text-[11px] text-amber-400 uppercase tracking-wider block">
              Sesiones por Confirmar
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
              {stats.agendados}
            </span>
          </div>

          <div className="bg-brand-card border border-brand-border rounded-lg p-4">
            <span className="font-mono text-[11px] text-emerald-400 uppercase tracking-wider block">
              Con Brief Técnico
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums mt-1 block">
              {stats.conBrief}
            </span>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-brand-card border border-brand-border rounded-lg p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por código PX-*, nombre, empresa o correo..."
                className="w-full bg-brand-dark border border-brand-border rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-500"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Filter className="w-4 h-4 text-gray-500" />
              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value as 'todos' | ServiceFocus)}
                aria-label="Filtrar por vertical"
                className="bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs font-sans text-gray-200 focus:outline-none focus:border-brand-primary"
              >
                {SERVICE_FILTERS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'todos' ? 'Todas las verticales' : opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Segmented Status Filters (rectangular controls, zero pills) */}
          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-brand-border/60">
            {(
              [
                ['todos', 'Todos'],
                ['nuevo', 'Nuevo'],
                ['en_revision', 'En revisión'],
                ['agendado', 'Agendado'],
                ['propuesta', 'Propuesta'],
                ['cerrado', 'Cerrado'],
                ['descartado', 'Descartado'],
              ] as const
            ).map(([key, label]) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/50 font-semibold'
                      : 'bg-brand-dark text-gray-400 border border-brand-border hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {leadsError && (
          <div
            role="alert"
            className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-4 text-xs text-red-300"
          >
            <span>{leadsError}</span>
            <button
              onClick={fetchLeads}
              className="px-3 py-1.5 rounded-md bg-red-500/20 hover:bg-red-500/30 text-white font-mono cursor-pointer shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Main Data Workspace: Table + Optional Right Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            className={`${
              selectedLead ? 'lg:col-span-7' : 'lg:col-span-12'
            } bg-brand-card border border-brand-border rounded-lg overflow-hidden`}
          >
            {loadingLeads && leads.length === 0 ? (
              <div className="divide-y divide-brand-border/60">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="px-4 py-3.5 flex items-center justify-between gap-4 animate-pulse">
                    <div className="h-4 w-28 bg-brand-dark rounded" />
                    <div className="h-4 w-48 bg-brand-dark rounded" />
                    <div className="h-4 w-24 bg-brand-dark rounded" />
                  </div>
                ))}
              </div>
            ) : leads.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <FileText className="w-8 h-8 text-gray-600 mx-auto" />
                <h2 className="font-display font-bold text-base text-white">
                  {statusFilter !== 'todos' || serviceFilter !== 'todos' || searchQuery.trim()
                    ? 'Sin coincidencias con los filtros actuales'
                    : 'Aún no hay solicitudes registradas'}
                </h2>
                <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                  {statusFilter !== 'todos' || serviceFilter !== 'todos' || searchQuery.trim()
                    ? 'Ajusta los criterios de búsqueda o limpia los filtros para ver todas las solicitudes.'
                    : 'Cuando un visitante envíe el formulario en /contacto o en la portada, aparecerá aquí con su contexto técnico y código PX.'}
                </p>
                {statusFilter !== 'todos' || serviceFilter !== 'todos' || searchQuery.trim() ? (
                  <button
                    onClick={() => {
                      setStatusFilter('todos');
                      setServiceFilter('todos');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-lg bg-brand-dark border border-brand-border hover:border-brand-primary text-xs font-mono text-white cursor-pointer"
                  >
                    Limpiar filtros
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/contacto')}
                    className="px-4 py-2 rounded-lg bg-brand-primary text-brand-dark font-display font-semibold text-xs cursor-pointer"
                  >
                    Probar formulario de contacto
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-brand-border bg-brand-dark/60 text-[11px] font-mono text-gray-400 uppercase">
                      <th className="py-2.5 px-4 font-medium">Referencia</th>
                      <th className="py-2.5 px-4 font-medium">Solicitante</th>
                      <th className="py-2.5 px-4 font-medium">Vertical</th>
                      <th className="py-2.5 px-4 font-medium">Modalidad</th>
                      <th className="py-2.5 px-4 font-medium">Estado</th>
                      <th className="py-2.5 px-4 font-medium text-right">Registro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/60 text-xs">
                    {leads.map((lead) => {
                      const statusMeta = STATUS_META[lead.status] || STATUS_META.nuevo;
                      const isSelected = selectedLead?.id === lead.id;
                      return (
                        <tr
                          key={lead.id}
                          onClick={() => openLeadDetail(lead.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-brand-primary/10'
                              : 'hover:bg-brand-dark/50'
                          }`}
                        >
                          <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">
                            {lead.referenceCode}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-white truncate max-w-[200px]">
                              {lead.name}
                            </div>
                            <div className="text-[11px] text-gray-400 truncate max-w-[200px]">
                              {lead.company || lead.email}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-300 whitespace-nowrap">
                            {lead.serviceFocus}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-mono text-[11px] text-gray-300">
                              {lead.mode === 'schedule' ? 'Reunión' : 'Contacto'}
                            </span>
                            {lead.context?.brief && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-brand-secondary/15 text-brand-secondary font-mono text-[10px]">
                                Brief
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md border font-mono text-[11px] ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-gray-400 whitespace-nowrap">
                            {formatDateTime(lead.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Lead Detail Side Drawer / Panel */}
          {selectedLead && (
            <aside className="lg:col-span-5 bg-brand-card border border-brand-border rounded-lg p-5 space-y-5">
              {loadingDetail ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs font-mono text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
                  <span>Cargando ficha técnica...</span>
                </div>
              ) : (
                <>
                  {/* Detail Header */}
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-brand-border/70">
                    <div>
                      <span className="font-mono tabular-nums text-xs text-brand-primary block">
                        {selectedLead.referenceCode}
                      </span>
                      <h2 className="font-display font-bold text-lg text-white mt-0.5">
                        {selectedLead.name}
                      </h2>
                      {(selectedLead.role || selectedLead.company) && (
                        <p className="text-xs text-gray-400">
                          {[selectedLead.role, selectedLead.company].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => setSelectedLead(null)}
                      aria-label="Cerrar panel de detalle"
                      className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-brand-dark cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Status Control */}
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="detail-status"
                      className="font-mono text-xs text-gray-400 shrink-0"
                    >
                      Estado del lead
                    </label>
                    <select
                      id="detail-status"
                      value={selectedLead.status}
                      disabled={updatingStatus}
                      onChange={(e) =>
                        handleStatusChange(selectedLead.id, e.target.value as LeadStatus)
                      }
                      className="bg-brand-dark border border-brand-border rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-brand-primary"
                    >
                      {Object.entries(STATUS_META).map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Direct Contact Info */}
                  <div className="space-y-2 text-xs border-t border-brand-border/70 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={`mailto:${selectedLead.email}`}
                        className="inline-flex items-center gap-2 text-sky-300 hover:underline truncate"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{selectedLead.email}</span>
                      </a>
                      <button
                        onClick={() => handleCopyEmail(selectedLead.email)}
                        className="px-2 py-1 rounded bg-brand-dark border border-brand-border text-[11px] font-mono text-gray-300 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="w-3 h-3 text-brand-primary" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>

                    {selectedLead.phone && (
                      <div className="flex items-center gap-2 text-gray-300 font-mono tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                        <span>{selectedLead.phone}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-gray-400">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        Autorizado el{' '}
                        <span className="font-mono tabular-nums text-gray-300">
                          {formatDateTime(selectedLead.authorizedAt)}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Meeting Slot if Scheduled */}
                  {selectedLead.mode === 'schedule' && (
                    <div className="p-3.5 rounded-lg bg-brand-dark border border-brand-border/80 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 font-mono text-[11px] text-brand-secondary">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>SESIÓN SOLICITADA</span>
                      </div>
                      <div className="font-mono tabular-nums text-white">
                        {selectedLead.preferredDay || 'Día por definir'} ·{' '}
                        {selectedLead.preferredSlot || 'Horario por definir'}
                      </div>
                      <div className="text-gray-400 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {selectedLead.timezone || 'GMT-4'} · Canal:{' '}
                          <strong className="text-gray-200 uppercase">
                            {selectedLead.channel || 'meet'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Message & Origin Context */}
                  {(selectedLead.message || selectedLead.contextSummary) && (
                    <div className="space-y-2 border-t border-brand-border/70 pt-4 text-xs">
                      <span className="font-mono text-[11px] text-gray-400 block">
                        Contexto y Requerimiento ({selectedLead.sourceRoute})
                      </span>
                      {selectedLead.contextSummary && (
                        <p className="text-gray-400 italic">{selectedLead.contextSummary}</p>
                      )}
                      {selectedLead.message && (
                        <p className="text-gray-200 leading-relaxed whitespace-pre-wrap bg-brand-dark/70 p-3 rounded-lg border border-brand-border/60">
                          {selectedLead.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Discovery Brief */}
                  {selectedLead.context?.brief && (
                    <div className="space-y-2 border-t border-brand-border/70 pt-4 text-xs">
                      <span className="font-mono text-[11px] text-brand-primary block">
                        BRIEF DE DESCUBRIMIENTO TÉCNICO
                      </span>
                      <div className="p-3 rounded-lg bg-brand-dark/70 border border-brand-border/60 space-y-2">
                        <div>
                          <span className="text-gray-400 block text-[11px]">Punto de partida</span>
                          <span className="text-white font-medium">
                            {selectedLead.context.brief.startingPoint}
                          </span>
                        </div>
                        {selectedLead.context.brief.constraints.length > 0 && (
                          <div>
                            <span className="text-gray-400 block text-[11px]">Restricciones</span>
                            <span className="text-gray-200">
                              {selectedLead.context.brief.constraints.join(' · ')}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="text-gray-400 block text-[11px]">Urgencia</span>
                          <span className="text-gray-200">
                            {selectedLead.context.brief.urgency}
                          </span>
                        </div>
                        {selectedLead.context.brief.notes && (
                          <div>
                            <span className="text-gray-400 block text-[11px]">Notas del brief</span>
                            <span className="text-gray-200">{selectedLead.context.brief.notes}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Training Topics */}
                  {selectedLead.context?.trainingTopics &&
                    selectedLead.context.trainingTopics.length > 0 && (
                      <div className="space-y-2 border-t border-brand-border/70 pt-4 text-xs">
                        <span className="font-mono text-[11px] text-brand-secondary block">
                          TEMARIO DE CAPACITACIÓN ({selectedLead.context.trainingTopics.length})
                        </span>
                        <ul className="space-y-1 text-gray-300 bg-brand-dark/70 p-3 rounded-lg border border-brand-border/60">
                          {selectedLead.context.trainingTopics.map((topic) => (
                            <li key={topic}>• {topic}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {/* Internal Follow-up Notes */}
                  <div className="space-y-3 border-t border-brand-border/70 pt-4">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-gray-400">
                      <MessageSquare className="w-3.5 h-3.5 text-brand-primary" />
                      <span>BITÁCORA INTERNA ({selectedLead.notes?.length || 0})</span>
                    </div>

                    <form onSubmit={handleAddNote} className="space-y-2">
                      <input
                        type="text"
                        value={noteAuthor}
                        onChange={(e) => setNoteAuthor(e.target.value)}
                        placeholder="Responsable (ej. Arq. Software)"
                        className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-primary"
                      />
                      <textarea
                        rows={2}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Registrar avance, enlace de reunión o evaluación técnica..."
                        className="w-full bg-brand-dark border border-brand-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-primary"
                      />
                      <button
                        type="submit"
                        disabled={savingNote || !noteText.trim()}
                        className="px-3 py-1.5 rounded-lg bg-brand-primary text-brand-dark font-display font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {savingNote ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Agregar Nota</span>
                      </button>
                    </form>

                    {selectedLead.notes && selectedLead.notes.length > 0 && (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {selectedLead.notes.map((n) => (
                          <div
                            key={n.id}
                            className="p-2.5 rounded-lg bg-brand-dark/70 border border-brand-border/60 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-gray-400">
                              <span className="text-gray-200 font-semibold">{n.author}</span>
                              <span className="tabular-nums">{formatDateTime(n.createdAt)}</span>
                            </div>
                            <p className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                              {n.note}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Delete Lead Control (2-step inline confirmation) */}
                  <div className="pt-3 border-t border-brand-border/70 flex items-center justify-between">
                    {confirmDeleteId === selectedLead.id ? (
                      <div className="flex items-center gap-2 w-full justify-between">
                        <span className="text-xs text-red-300">¿Eliminar permanentemente?</span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded bg-brand-dark border border-brand-border text-xs text-gray-300 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => handleDeleteLead(selectedLead.id)}
                            disabled={deletingLead}
                            className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-xs text-white font-semibold cursor-pointer"
                          >
                            {deletingLead ? 'Eliminando...' : 'Confirmar'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(selectedLead.id)}
                        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar registro</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </aside>
          )}
        </div>
          </>
        )}
      </div>
    </div>
  );
}
