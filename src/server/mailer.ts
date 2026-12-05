import nodemailer from 'nodemailer';
import { LeadRecord } from '../types.ts';

function escapeHtml(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type EmailDispatchResult = {
  status: 'sent' | 'skipped' | 'failed';
  provider?: 'resend' | 'smtp';
};

function buildTeamEmailBody(lead: LeadRecord): { subject: string; text: string; html: string } {
  const modeLabel = lead.mode === 'schedule' ? 'Sesión Exploratoria' : 'Contacto Directo';
  const subject = `[${lead.referenceCode}] Nueva solicitud: ${lead.serviceFocus} (${modeLabel})`;

  const lines = [
    `Referencia: ${lead.referenceCode}`,
    `Tipo: ${modeLabel}`,
    `Vertical: ${lead.serviceFocus}`,
    `Solicitante: ${lead.name}${lead.role ? ` (${lead.role})` : ''}`,
    `Empresa: ${lead.company || 'No especificada'}`,
    `Correo: ${lead.email}`,
    `Teléfono: ${lead.phone || 'No especificado'}`,
  ];

  if (lead.mode === 'schedule') {
    lines.push(
      `Horario sugerido: ${lead.preferredDay || 'Por definir'} · ${lead.preferredSlot || ''} (${lead.timezone || 'GMT-4'})`
    );
    lines.push(`Canal: ${lead.channel || 'meet'}`);
  }

  if (lead.contextSummary) {
    lines.push(`Contexto: ${lead.contextSummary}`);
  }

  if (lead.context?.brief) {
    lines.push(
      `Brief Técnico: ${lead.context.brief.startingPoint} | Restricciones: ${lead.context.brief.constraints.join(', ') || 'Ninguna'} | Urgencia: ${lead.context.brief.urgency}`
    );
  }

  if (lead.context?.trainingTopics && lead.context.trainingTopics.length > 0) {
    lines.push(`Módulos de capacitación: ${lead.context.trainingTopics.join(', ')}`);
  }

  if (lead.message) {
    lines.push(`Mensaje: ${lead.message}`);
  }

  lines.push(`Autorización expresa registrada: ${lead.authorizedAt}`);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#0b0f19; color:#e5e7eb; padding:24px; border-radius:12px;">
      <h2 style="margin:0 0 8px 0; color:#10b981;">Pixaco · Nueva Solicitud (${escapeHtml(lead.referenceCode)})</h2>
      <p style="margin:0 0 16px 0; color:#9ca3af; font-size:14px;">${escapeHtml(modeLabel)} · ${escapeHtml(lead.serviceFocus)}</p>
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <tr><td style="padding:6px 0; color:#9ca3af; width:150px;">Solicitante</td><td style="padding:6px 0; color:#ffffff;"><strong>${escapeHtml(lead.name)}</strong>${lead.role ? ` · ${escapeHtml(lead.role)}` : ''}</td></tr>
        <tr><td style="padding:6px 0; color:#9ca3af;">Empresa</td><td style="padding:6px 0;">${escapeHtml(lead.company || 'No especificada')}</td></tr>
        <tr><td style="padding:6px 0; color:#9ca3af;">Correo</td><td style="padding:6px 0;">${escapeHtml(lead.email)}</td></tr>
        <tr><td style="padding:6px 0; color:#9ca3af;">Teléfono</td><td style="padding:6px 0;">${escapeHtml(lead.phone || 'No especificado')}</td></tr>
        ${
          lead.mode === 'schedule'
            ? `<tr><td style="padding:6px 0; color:#9ca3af;">Sesión solicitada</td><td style="padding:6px 0;">${escapeHtml(lead.preferredDay)} · ${escapeHtml(lead.preferredSlot)} (${escapeHtml(lead.timezone)}) via ${escapeHtml(lead.channel)}</td></tr>`
            : ''
        }
        ${
          lead.message
            ? `<tr><td style="padding:6px 0; color:#9ca3af; vertical-align:top;">Requerimiento</td><td style="padding:6px 0; white-space:pre-wrap;">${escapeHtml(lead.message)}</td></tr>`
            : ''
        }
      </table>
      <p style="margin-top:16px; font-size:12px; color:#6b7280;">Autorización confirmada el ${escapeHtml(lead.authorizedAt)}. Gestiona este lead en /admin.</p>
    </div>
  `;

  return {
    subject,
    text: lines.join('\n'),
    html,
  };
}

export async function notifyNewLead(lead: LeadRecord): Promise<EmailDispatchResult> {
  const notifyTo = process.env.MAIL_NOTIFY_TO?.trim() || 'ingenieria@pixaco.dev';
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!resendApiKey && (!smtpHost || !smtpUser || !smtpPass)) {
    return { status: 'skipped' };
  }

  const teamMail = buildTeamEmailBody(lead);

  if (resendApiKey) {
    try {
      const from = process.env.RESEND_FROM?.trim() || 'Pixaco Ingeniería <ingenieria@pixaco.dev>';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [notifyTo],
          reply_to: lead.email,
          subject: teamMail.subject,
          text: teamMail.text,
          html: teamMail.html,
        }),
      });

      if (!response.ok) {
        return { status: 'failed', provider: 'resend' };
      }

      // Best-effort confirmation to applicant
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [lead.email],
          subject: `Confirmación de solicitud ${lead.referenceCode} — Pixaco Software Studio`,
          text: `Hola ${lead.name},\n\nHemos recibido correctamente tu solicitud (${lead.referenceCode}) para ${lead.serviceFocus}.\nUn ingeniero senior de Pixaco revisará el contexto técnico y se pondrá en contacto en menos de 24 horas hábiles.\n\nPixaco Software Studio\ningenieria@pixaco.dev`,
        }),
      }).catch(() => undefined);

      return { status: 'sent', provider: 'resend' };
    } catch {
      return { status: 'failed', provider: 'resend' };
    }
  }

  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465 || process.env.SMTP_SECURE === 'true',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const from = process.env.SMTP_FROM?.trim() || smtpUser!;
    await transporter.sendMail({
      from,
      to: notifyTo,
      replyTo: lead.email,
      subject: teamMail.subject,
      text: teamMail.text,
      html: teamMail.html,
    });

    return { status: 'sent', provider: 'smtp' };
  } catch {
    return { status: 'failed', provider: 'smtp' };
  }
}
