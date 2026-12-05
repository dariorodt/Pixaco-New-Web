import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  PhoneCall,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  Video,
  MessageSquare,
  AlertCircle,
  Send,
  FileText,
  Loader2,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { ServiceFocus } from '../types';

const SERVICE_OPTIONS: ServiceFocus[] = [
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

const TIME_SLOTS = [
  '09:00 – 10:30',
  '11:00 – 12:30',
  '15:00 – 16:30',
  '17:00 – 18:30',
];

const CHANNELS = [
  { id: 'meet', label: 'Videollamada (Google Meet)', icon: Video },
  { id: 'phone', label: 'Llamada telefónica directa', icon: PhoneCall },
  { id: 'whatsapp', label: 'Contacto previo por WhatsApp', icon: MessageSquare },
] as const;

function getNextBusinessDays(count = 5): { value: string; label: string }[] {
  const days: { value: string; label: string }[] = [];
  const cursor = new Date();
  const formatter = new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      const iso = cursor.toISOString().split('T')[0];
      days.push({
        value: iso,
        label: formatter.format(cursor),
      });
    }
  }
  return days;
}

interface ContactFormProps {
  asPage?: boolean;
}

export default function ContactForm({ asPage = false }: ContactFormProps) {
  const { leadContext, updateLeadContext } = useNavigation();
  const [businessDays, setBusinessDays] = useState<{ value: string; label: string }[]>([]);

  const [mode, setMode] = useState<'schedule' | 'contact'>(leadContext.preferredMode);
  const [serviceFocus, setServiceFocus] = useState<ServiceFocus>(leadContext.serviceFocus);

  const [selectedDay, setSelectedDay] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>(TIME_SLOTS[0]);
  const [selectedChannel, setSelectedChannel] = useState<'meet' | 'phone' | 'whatsapp'>('meet');

  const [formData, setFormData] = useState({
    nombre: '',
    empresa: '',
    cargo: '',
    email: '',
    telefono: '',
    zonaHoraria: 'GMT-4 (Caracas / Venezuela)',
    mensaje: '',
  });

  useEffect(() => {
    const days = getNextBusinessDays(5);
    setBusinessDays(days);
    setSelectedDay((prev) => prev || days[0]?.value || '');
  }, []);

  const [authorizedContact, setAuthorizedContact] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<'sent' | 'skipped' | 'failed' | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    setMode(leadContext.preferredMode);
    setServiceFocus(leadContext.serviceFocus);
  }, [leadContext.preferredMode, leadContext.serviceFocus]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setErrorMessage('');
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const buildSummaryText = (referenceCode: string) => {
    const dayLabel =
      businessDays.find((d) => d.value === selectedDay)?.label || selectedDay;
    const channelLabel =
      CHANNELS.find((c) => c.id === selectedChannel)?.label || selectedChannel;

    const lines = [
      `SOLICITUD DE ${mode === 'schedule' ? 'SESIÓN EXPLORATORIA' : 'CONTACTO DIRECTO'} — PIXACO SOFTWARE`,
      `Referencia: ${referenceCode}`,
      `Área de interés: ${serviceFocus}`,
      `Solicitante: ${formData.nombre}${formData.cargo ? ` (${formData.cargo})` : ''}`,
      `Organización: ${formData.empresa || 'No especificada'}`,
      `Correo corporativo: ${formData.email}`,
      `Teléfono / WhatsApp: ${formData.telefono || 'No especificado'}`,
    ];

    if (mode === 'schedule') {
      lines.push(`Fecha preferida: ${dayLabel} · ${selectedSlot} (${formData.zonaHoraria})`);
      lines.push(`Canal preferido: ${channelLabel}`);
    }

    if (leadContext.contextSummary) {
      lines.push(`Contexto de navegación: ${leadContext.contextSummary}`);
    }

    if (leadContext.brief) {
      lines.push(
        `Brief Técnico Adjunto: ${leadContext.brief.startingPoint} | Restricciones: ${
          leadContext.brief.constraints.join(', ') || 'Por definir'
        } | Urgencia: ${leadContext.brief.urgency}`
      );
    }

    if (leadContext.trainingTopics && leadContext.trainingTopics.length > 0) {
      lines.push(`Temario de capacitación seleccionado: ${leadContext.trainingTopics.join(', ')}`);
    }

    if (formData.mensaje.trim()) {
      lines.push(`Descripción del requerimiento: ${formData.mensaje.trim()}`);
    }

    lines.push('Autorización de contacto: Confirmada expresamente por el titular.');
    return lines.join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.nombre.trim()) {
      setErrorMessage('Indique su nombre completo para dirigirle la atención.');
      return;
    }
    if (!emailRegex.test(formData.email.trim())) {
      setErrorMessage('Ingrese un correo electrónico válido.');
      return;
    }
    if (mode === 'schedule' && selectedChannel !== 'meet' && !formData.telefono.trim()) {
      setErrorMessage('Para llamada o WhatsApp corporativo necesitamos su número telefónico.');
      return;
    }
    if (!authorizedContact) {
      setErrorMessage('Debe autorizar expresamente que el equipo de Pixaco lo contacte.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          serviceFocus,
          sourceRoute: leadContext.sourceRoute,
          preferredDay: mode === 'schedule' ? selectedDay : null,
          preferredSlot: mode === 'schedule' ? selectedSlot : null,
          timezone: mode === 'schedule' ? formData.zonaHoraria : null,
          channel: mode === 'schedule' ? selectedChannel : null,
          name: formData.nombre.trim(),
          role: formData.cargo.trim(),
          company: formData.empresa.trim(),
          email: formData.email.trim(),
          phone: formData.telefono.trim(),
          message: formData.mensaje.trim(),
          contextSummary: leadContext.contextSummary,
          brief: leadContext.brief || null,
          trainingTopics: leadContext.trainingTopics || [],
          authorizedContact: true,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        referenceCode?: string;
        emailStatus?: 'sent' | 'skipped' | 'failed';
        error?: string;
      };

      if (!response.ok || !data.referenceCode) {
        setErrorMessage(
          data.error ||
            'No fue posible registrar la solicitud en el servidor. Verifique su conexión e intente nuevamente.'
        );
        return;
      }

      setEmailStatus(data.emailStatus || 'skipped');
      setSubmittedRef(data.referenceCode);
    } catch {
      setErrorMessage(
        'Error de conexión con el servidor de Pixaco. Sus datos siguen intactos; intente nuevamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!submittedRef) return;
    await navigator.clipboard.writeText(buildSummaryText(submittedRef));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  return (
    <section id="contacto" className="py-20 bg-[#090d16] relative border-t border-brand-border/40 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <span className="font-mono text-xs text-brand-primary font-semibold tracking-wide block mb-3">
            CONVERSACIÓN TÉCNICA SIN COMPROMISO
          </span>
          {asPage ? (
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight mb-4 text-balance">
              Agende una Revisión Técnica o Autorice Contacto Directo
            </h1>
          ) : (
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight mb-4 text-balance">
              Agende una Revisión Técnica o Autorice Contacto Directo
            </h2>
          )}
          <p className="font-sans text-gray-300 text-base sm:text-lg leading-relaxed">
            Los proyectos complejos no se resuelven con cotizaciones automáticas. Elija horario para conversar con un ingeniero senior o envíenos sus datos autorizando que lo contactemos.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Interactive Form / Scheduler */}
          <div className="lg:col-span-7 bg-brand-card rounded-2xl border border-brand-border p-6 sm:p-8">
            {submittedRef ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 space-y-6"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-brand-primary/15 text-brand-primary flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-mono text-xs text-brand-primary block mb-1">
                      Referencia {submittedRef}
                    </span>
                    <h3 className="font-display font-bold text-2xl text-white">
                      {mode === 'schedule'
                        ? 'Solicitud de Sesión Registrada'
                        : 'Autorización de Contacto Recibida'}
                    </h3>
                    <p className="font-sans text-sm text-gray-300 mt-2 leading-relaxed">
                      Un arquitecto de soluciones de Pixaco revisará el contexto de{' '}
                      <strong className="text-white">{serviceFocus}</strong> y confirmará por{' '}
                      {mode === 'schedule' ? 'su canal seleccionado' : 'correo o teléfono'} en menos de 24 horas hábiles.
                      {emailStatus === 'sent' && (
                        <span className="block mt-1 text-xs text-brand-primary font-mono">
                          Acuse enviado a su correo electrónico.
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-brand-dark border border-brand-border/80 font-mono text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {buildSummaryText(submittedRef)}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleCopySummary}
                    className="px-4 py-2.5 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-primary/60 text-xs font-mono text-gray-200 inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-4 h-4 text-brand-primary" />
                        <span className="text-brand-primary">Resumen copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar comprobante</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setSubmittedRef(null)}
                    className="px-4 py-2.5 rounded-xl text-xs font-sans text-gray-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Editar datos o elegir otro horario
                  </button>
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {/* Mode Switcher Tabs */}
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-brand-dark rounded-xl border border-brand-border">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('schedule');
                      updateLeadContext({ preferredMode: 'schedule' });
                    }}
                    className={`py-2.5 px-3 rounded-lg font-display text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      mode === 'schedule'
                        ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-sm'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>Agendar Reunión</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('contact');
                      updateLeadContext({ preferredMode: 'contact' });
                    }}
                    className={`py-2.5 px-3 rounded-lg font-display text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      mode === 'contact'
                        ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-sm'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <PhoneCall className="w-4 h-4 shrink-0" />
                    <span>Que me Contacten</span>
                  </button>
                </div>

                {/* Service Focus */}
                <div>
                  <label
                    htmlFor="serviceFocus"
                    className="block text-xs font-mono text-gray-400 mb-2"
                  >
                    Área de servicio principal
                  </label>
                  <select
                    id="serviceFocus"
                    value={serviceFocus}
                    onChange={(e) => setServiceFocus(e.target.value as ServiceFocus)}
                    className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary transition-colors font-sans"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Scheduling Controls */}
                {mode === 'schedule' && (
                  <div className="space-y-4 p-4 sm:p-5 rounded-xl bg-brand-dark/70 border border-brand-border/80">
                    <div>
                      <span className="block text-xs font-mono text-gray-400 mb-2.5">
                        Día hábil sugerido para la sesión (30–45 min)
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {businessDays.map((day) => (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => setSelectedDay(day.value)}
                            className={`px-2.5 py-2 rounded-lg text-xs font-mono border transition-colors cursor-pointer capitalize ${
                              selectedDay === day.value
                                ? 'bg-brand-primary/15 border-brand-primary text-white font-semibold'
                                : 'bg-brand-card border-brand-border text-gray-400 hover:text-white'
                            }`}
                          >
                            {day.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-xs font-mono text-gray-400 mb-2">
                          Franja horaria preferida
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {TIME_SLOTS.map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setSelectedSlot(slot)}
                              className={`px-2.5 py-2 rounded-lg text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                                selectedSlot === slot
                                  ? 'bg-brand-secondary/15 border-brand-secondary text-white font-semibold'
                                  : 'bg-brand-card border-brand-border text-gray-400 hover:text-white'
                              }`}
                            >
                              {slot}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="zonaHoraria"
                          className="block text-xs font-mono text-gray-400 mb-2"
                        >
                          Zona horaria
                        </label>
                        <select
                          id="zonaHoraria"
                          name="zonaHoraria"
                          value={formData.zonaHoraria}
                          onChange={handleInputChange}
                          className="w-full bg-brand-card border border-brand-border rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-brand-primary font-sans"
                        >
                          <option value="GMT-4 (Caracas / Venezuela)">GMT-4 (Caracas / Venezuela)</option>
                          <option value="GMT-5 (Bogotá / Lima / EST)">GMT-5 (Bogotá / Lima / EST)</option>
                          <option value="GMT-6 (CDMX / Centro)">GMT-6 (CDMX / Centro)</option>
                          <option value="GMT-3 (Buenos Aires / Santiago)">GMT-3 (Buenos Aires / Santiago)</option>
                          <option value="GMT+1 (Madrid / España)">GMT+1 (Madrid / España)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-mono text-gray-400 mb-2">
                        Canal de la reunión
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {CHANNELS.map((ch) => {
                          const Icon = ch.icon;
                          const active = selectedChannel === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => setSelectedChannel(ch.id)}
                              className={`px-3 py-2.5 rounded-lg border text-left flex items-center gap-2 text-xs font-sans transition-colors cursor-pointer ${
                                active
                                  ? 'bg-brand-primary/15 border-brand-primary text-white font-medium'
                                  : 'bg-brand-card border-brand-border text-gray-400 hover:text-white'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0 text-brand-primary" />
                              <span className="truncate">{ch.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Contact Identity Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="nombre" className="block text-xs font-mono text-gray-400 mb-2">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      id="nombre"
                      name="nombre"
                      required
                      value={formData.nombre}
                      onChange={handleInputChange}
                      placeholder="Ej. Ing. Carlos Mendoza"
                      className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="cargo" className="block text-xs font-mono text-gray-400 mb-2">
                      Cargo o rol
                    </label>
                    <input
                      type="text"
                      id="cargo"
                      name="cargo"
                      value={formData.cargo}
                      onChange={handleInputChange}
                      placeholder="Ej. Fundador / CTO / Gerente TI"
                      className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="empresa" className="block text-xs font-mono text-gray-400 mb-2">
                      Empresa o proyecto
                    </label>
                    <input
                      type="text"
                      id="empresa"
                      name="empresa"
                      value={formData.empresa}
                      onChange={handleInputChange}
                      placeholder="Ej. Logística Global S.A."
                      className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="telefono" className="block text-xs font-mono text-gray-400 mb-2">
                      Teléfono o WhatsApp {mode === 'schedule' && selectedChannel !== 'meet' ? '*' : ''}
                    </label>
                    <input
                      type="tel"
                      id="telefono"
                      name="telefono"
                      value={formData.telefono}
                      onChange={handleInputChange}
                      placeholder="Ej. +52 55 0000 0000"
                      className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-xs font-mono text-gray-400 mb-2">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Ej. cmendoza@empresa.com"
                    className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                  />
                </div>

                <div>
                  <label htmlFor="mensaje" className="block text-xs font-mono text-gray-400 mb-2">
                    Contexto breve del problema u objetivo
                  </label>
                  <textarea
                    id="mensaje"
                    name="mensaje"
                    rows={3}
                    value={formData.mensaje}
                    onChange={handleInputChange}
                    placeholder="Ej. Queremos construir un MVP móvil desde cero, rescatar un sistema en marcha o auditar una plataforma legacy..."
                    className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-primary placeholder:text-gray-600"
                  />
                </div>

                {/* Mandatory Explicit Contact Authorization */}
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-brand-dark/70 border border-brand-border/80 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={authorizedContact}
                    onChange={(e) => {
                      setAuthorizedContact(e.target.checked);
                      setErrorMessage('');
                    }}
                    className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                  />
                  <span className="font-sans text-xs text-gray-300 leading-relaxed">
                    Autorizo expresamente a <strong className="text-white">Pixaco Software Studio</strong> a contactarme por correo, llamada o mensajería para coordinar la revisión técnica de mi solicitud conforme a sus políticas de privacidad.
                  </span>
                </label>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-display text-sm font-bold shadow-lg shadow-brand-primary/20 hover:brightness-110 disabled:opacity-65 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Registrando solicitud...</span>
                    </>
                  ) : mode === 'schedule' ? (
                    <>
                      <Calendar className="w-4 h-4" />
                      <span>Confirmar Solicitud de Reunión</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Autorizar y Enviar Solicitud</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Context & Technical Session Preparation */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-brand-card/70 rounded-2xl border border-brand-border p-6 space-y-5">
              <div className="flex items-center gap-2.5 text-brand-primary font-mono text-xs font-semibold">
                <Clock className="w-4 h-4" />
                <span>QUÉ OCURRE EN LA PRIMERA SESIÓN</span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="font-display font-bold text-sm text-white block">
                    01. Entendimiento técnico real, no discurso comercial
                  </span>
                  <p className="font-sans text-xs text-gray-400 leading-relaxed">
                    Participa directamente un ingeniero/arquitecto senior para revisar restricciones de negocio, sistemas actuales o viabilidad técnica de su idea.
                  </p>
                </div>

                <div className="pt-4 border-t border-brand-border/60 space-y-1">
                  <span className="font-display font-bold text-sm text-white block">
                    02. Identificación de riesgos y rutas posibles
                  </span>
                  <p className="font-sans text-xs text-gray-400 leading-relaxed">
                    Analizamos si conviene construir desde cero por fases, rescatar código existente, integrar vía API o ejecutar primero una auditoría acotada.
                  </p>
                </div>

                <div className="pt-4 border-t border-brand-border/60 space-y-1">
                  <span className="font-display font-bold text-sm text-white block">
                    03. Propuesta de trabajo transparente
                  </span>
                  <p className="font-sans text-xs text-gray-400 leading-relaxed">
                    Solo después de revisar el problema real emitimos un alcance claro con hitos, entregables verificables y esquemas de inversión.
                  </p>
                </div>
              </div>
            </div>

            {/* Attached Context Panel (Brief / Training / Service Origin) */}
            {(leadContext.contextSummary ||
              leadContext.brief ||
              (leadContext.trainingTopics && leadContext.trainingTopics.length > 0)) && (
              <div className="bg-brand-card rounded-2xl border border-brand-primary/40 p-6 space-y-4">
                <div className="flex items-center gap-2 text-brand-primary font-mono text-xs font-semibold">
                  <FileText className="w-4 h-4" />
                  <span>CONTEXTO TÉCNICO VINCULADO</span>
                </div>

                {leadContext.contextSummary && (
                  <p className="font-sans text-xs text-gray-300 leading-relaxed">
                    {leadContext.contextSummary}
                  </p>
                )}

                {leadContext.brief && (
                  <div className="space-y-2 pt-2 border-t border-brand-border/60 text-xs font-sans text-gray-300">
                    <div>
                      <span className="font-mono text-[11px] text-gray-400 block">Punto de partida</span>
                      <span className="text-white font-medium">{leadContext.brief.startingPoint}</span>
                    </div>
                    {leadContext.brief.constraints.length > 0 && (
                      <div>
                        <span className="font-mono text-[11px] text-gray-400 block">Restricciones</span>
                        <span>{leadContext.brief.constraints.join(' · ')}</span>
                      </div>
                    )}
                    <div>
                      <span className="font-mono text-[11px] text-gray-400 block">Urgencia</span>
                      <span>{leadContext.brief.urgency}</span>
                    </div>
                  </div>
                )}

                {leadContext.trainingTopics && leadContext.trainingTopics.length > 0 && (
                  <div className="pt-2 border-t border-brand-border/60">
                    <span className="font-mono text-[11px] text-gray-400 block mb-1.5">
                      Módulos de capacitación incluidos ({leadContext.trainingTopics.length})
                    </span>
                    <p className="font-sans text-xs text-gray-300 leading-relaxed">
                      {leadContext.trainingTopics.join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="p-5 rounded-2xl bg-brand-dark/70 border border-brand-border/80 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-display font-bold text-xs text-white block">
                  Acuerdo de Confidencialidad (NDA) Disponible
                </span>
                <p className="font-sans text-xs text-gray-400 leading-relaxed">
                  Si su proyecto involucra propiedad intelectual sensible, código fuente privado o normativa interna, firmamos NDA previo a la revisión técnica.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
