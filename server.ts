import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import {
  addLeadNote,
  createInsight,
  createLead,
  createProject,
  createTestimonial,
  deleteInsight,
  deleteLead,
  deleteProject,
  deleteTestimonial,
  getInsightById,
  getLeadById,
  getLeadStats,
  getProjectById,
  getPublicContent,
  getPublishedInsightBySlug,
  getTestimonialById,
  initializeDatabase,
  isDuplicateKeyError,
  listInsights,
  listLeads,
  listProjects,
  listPublishedInsightSlugs,
  listTestimonials,
  updateInsight,
  updateLeadStatus,
  updateProject,
  updateTestimonial,
  VALID_INSIGHT_FORMATS,
  VALID_LEAD_STATUSES,
  VALID_PROJECT_STATUSES,
  VALID_SERVICE_FOCUSES,
} from './src/server/db.ts';
import {
  getAuthBootstrapStatus,
  requireAdminAuth,
  setupInitialAdminPasscode,
  signAdminToken,
  verifyAdminCredentials,
} from './src/server/auth.ts';
import { notifyNewLead } from './src/server/mailer.ts';
import { renderInsightHeadTagsHtml, SITE_URL } from './src/seo/seoConfig.ts';
import {
  DiscoveryBrief,
  FaqItem,
  InsightFormat,
  LeadStatus,
  ProjectStatus,
  ServiceFocus,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '128kb' }));

// Simple sliding-window in-memory rate limiter
function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: 'Demasiadas solicitudes seguidas. Intenta nuevamente en unos minutos.',
      });
      return;
    }
    recent.push(now);
    buckets.set(key, recent);
    next();
  };
}

function asyncRoute(
  handler: (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => Promise<void>
): express.RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}

const publicLeadLimiter = createRateLimiter(15, 15 * 60 * 1000);
const adminAuthLimiter = createRateLimiter(20, 15 * 60 * 1000);

function cleanString(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function sanitizeDiscoveryBrief(raw: unknown): DiscoveryBrief | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const startingPoint = cleanString(obj.startingPoint, 200);
  const urgency = cleanString(obj.urgency, 150);
  if (!startingPoint || !urgency) return null;

  const sanitizeList = (arr: unknown, limit: number, itemMax: number): string[] => {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, limit)
      .map((item) => item.trim().slice(0, itemMax));
  };

  return {
    startingPoint,
    constraints: sanitizeList(obj.constraints, 15, 140),
    urgency,
    notes: cleanString(obj.notes, 1000) || '',
    recommendedSpecialists: sanitizeList(obj.recommendedSpecialists, 10, 140),
    sessionAgenda: sanitizeList(obj.sessionAgenda, 10, 200),
  };
}

function slugifyText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

function parseValidatedSlug(raw: unknown, fallbackSource: string): string | null {
  const base = cleanString(raw, 150) || fallbackSource;
  const normalized = slugifyText(base);
  if (!normalized || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
    return null;
  }
  return normalized;
}

function sanitizeExternalHttpUrl(raw: unknown): string | null | 'invalid' {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw !== 'string') return 'invalid';
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'invalid';
    }
    return parsed.toString().slice(0, 380);
  } catch {
    return 'invalid';
  }
}

function sanitizeFaqItems(raw: unknown): FaqItem[] {
  if (!Array.isArray(raw)) return [];
  const items: FaqItem[] = [];
  for (const entry of raw.slice(0, 12)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const question = cleanString(obj.question, 260);
    const answer = cleanString(obj.answer, 2000);
    if (question && answer) {
      items.push({ question, answer });
    }
  }
  return items;
}

function sanitizeStackTags(raw: unknown): string[] {
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 12)
      .map((s) => s.slice(0, 48));
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, 12)
    .map((item) => item.trim().slice(0, 48));
}

function estimateReadingMinutes(body: string, explicit: unknown): number {
  if (typeof explicit === 'number' && Number.isFinite(explicit)) {
    return Math.min(60, Math.max(1, Math.round(explicit)));
  }
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(60, Math.max(1, Math.ceil(words / 180)));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pixaco-backend' });
});

// Dynamic XML Sitemap (static routes + live published Insights)
app.get(
  '/sitemap.xml',
  asyncRoute(async (_req, res) => {
    const baseEntries = [
      { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/desarrollo`, changefreq: 'monthly', priority: '0.9', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/ingenieria`, changefreq: 'monthly', priority: '0.9', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/consultoria`, changefreq: 'monthly', priority: '0.9', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/capacitacion`, changefreq: 'monthly', priority: '0.8', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/insights`, changefreq: 'weekly', priority: '0.85', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/proyectos`, changefreq: 'monthly', priority: '0.85', lastmod: '2026-12-08' },
      { loc: `${SITE_URL}/contacto`, changefreq: 'monthly', priority: '0.8', lastmod: '2026-12-08' },
    ];

    const insightSlugs = await listPublishedInsightSlugs();
    const insightEntries = insightSlugs.map((item) => ({
      loc: `${SITE_URL}/insights/${item.slug}`,
      changefreq: 'monthly',
      priority: '0.75',
      lastmod: (item.updatedAt || item.publishedAt || '2026-12-08').slice(0, 10),
    }));

    const urlsXml = [...baseEntries, ...insightEntries]
      .map(
        (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
      )
      .join('\n');

    res
      .type('application/xml; charset=utf-8')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`);
  })
);

// Public published content (Testimonials, Insights, Projects)
app.get(
  '/api/content/public',
  asyncRoute(async (_req, res) => {
    const payload = await getPublicContent();
    res.json(payload);
  })
);

app.get(
  '/api/insights/:slug',
  asyncRoute(async (req, res) => {
    const rawSlug = typeof req.params.slug === 'string' ? req.params.slug.trim().toLowerCase() : '';
    if (!rawSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug)) {
      res.status(400).json({ error: 'Identificador de artículo inválido.' });
      return;
    }

    const insight = await getPublishedInsightBySlug(rawSlug);
    if (!insight) {
      res.status(404).json({ error: 'Publicación no encontrada.' });
      return;
    }

    res.json({ insight });
  })
);

// Public lead submission endpoint
app.post('/api/leads', publicLeadLimiter, async (req, res) => {
  try {
    const body = req.body as Record<string, unknown>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Cuerpo de solicitud inválido.' });
      return;
    }

    const mode = body.mode === 'contact' ? 'contact' : body.mode === 'schedule' ? 'schedule' : null;
    if (!mode) {
      res.status(400).json({ error: 'Modalidad de solicitud inválida.' });
      return;
    }

    const serviceFocusRaw = cleanString(body.serviceFocus, 80);
    if (
      !serviceFocusRaw ||
      !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw as ServiceFocus)
    ) {
      res.status(400).json({ error: 'Área de servicio inválida.' });
      return;
    }

    const name = cleanString(body.name, 120);
    if (!name) {
      res.status(400).json({ error: 'Indique su nombre completo para dirigirle la atención.' });
      return;
    }

    const email = cleanString(body.email, 160);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      res.status(400).json({ error: 'Ingrese un correo electrónico válido.' });
      return;
    }

    if (body.authorizedContact !== true) {
      res.status(400).json({
        error: 'Debe autorizar expresamente que el equipo de Pixaco lo contacte.',
      });
      return;
    }

    const rawChannel = body.channel;
    const channel: 'meet' | 'phone' | 'whatsapp' | null =
      mode === 'schedule'
        ? rawChannel === 'phone' || rawChannel === 'whatsapp' || rawChannel === 'meet'
          ? rawChannel
          : 'meet'
        : null;

    const phone = cleanString(body.phone, 50);
    if (mode === 'schedule' && channel !== 'meet' && !phone) {
      res.status(400).json({
        error: 'Para llamada o WhatsApp corporativo necesitamos su número telefónico.',
      });
      return;
    }

    const preferredDay = mode === 'schedule' ? cleanString(body.preferredDay, 32) : null;
    const preferredSlot = mode === 'schedule' ? cleanString(body.preferredSlot, 40) : null;
    const timezone = mode === 'schedule' ? cleanString(body.timezone, 80) : null;

    const role = cleanString(body.role, 120);
    const company = cleanString(body.company, 150);
    const message = cleanString(body.message, 3000);
    const sourceRoute = cleanString(body.sourceRoute, 64) || '/';
    const contextSummary = cleanString(body.contextSummary, 600);

    const brief = sanitizeDiscoveryBrief(body.brief);
    const trainingTopics = Array.isArray(body.trainingTopics)
      ? body.trainingTopics
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 35)
          .map((item) => item.trim().slice(0, 150))
      : [];

    const hasStructuredContext = brief !== null || trainingTopics.length > 0;
    const lead = await createLead({
      mode,
      serviceFocus: serviceFocusRaw as ServiceFocus,
      sourceRoute,
      preferredDay,
      preferredSlot,
      timezone,
      channel,
      name,
      role,
      company,
      email,
      phone,
      message,
      contextSummary,
      context: hasStructuredContext
        ? {
            brief,
            trainingTopics: trainingTopics.length > 0 ? trainingTopics : undefined,
          }
        : null,
      authorizedAt: new Date().toISOString(),
    });

    const emailResult = await Promise.race([
      notifyNewLead(lead),
      new Promise<{ status: 'skipped' }>((resolve) =>
        setTimeout(() => resolve({ status: 'skipped' }), 3500)
      ),
    ]);

    res.status(201).json({
      id: lead.id,
      referenceCode: lead.referenceCode,
      createdAt: lead.createdAt,
      emailStatus: emailResult.status,
    });
  } catch (err) {
    console.error('[api/leads] Error creating lead:', err);
    res.status(500).json({
      error: 'No fue posible registrar la solicitud en este momento. Intenta nuevamente.',
    });
  }
});

// Admin authentication endpoints
app.get(
  '/api/admin/auth/status',
  asyncRoute(async (_req, res) => {
    res.json(await getAuthBootstrapStatus());
  })
);

app.post(
  '/api/admin/auth/setup',
  adminAuthLimiter,
  asyncRoute(async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';
    const result = await setupInitialAdminPasscode(passcode);

    if (!result.ok) {
      if (result.reason === 'invalid_length') {
        res.status(400).json({
          error: 'La contraseña debe tener entre 8 y 128 caracteres.',
        });
        return;
      }
      res.status(409).json({
        error: 'El acceso administrativo ya está configurado. Inicia sesión con tu clave.',
      });
      return;
    }

    const session = signAdminToken();
    res.status(201).json(session);
  })
);

app.post(
  '/api/admin/auth/login',
  adminAuthLimiter,
  asyncRoute(async (req, res) => {
    const status = await getAuthBootstrapStatus();
    if (status.needsSetup) {
      res.status(409).json({
        error: 'Debes configurar la clave de administrador inicial antes de ingresar.',
        needsSetup: true,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';
    if (!passcode || !(await verifyAdminCredentials(passcode))) {
      res.status(401).json({ error: 'Clave de acceso incorrecta.' });
      return;
    }

    res.json(signAdminToken());
  })
);

// Protected Backoffice API routes
app.get(
  '/api/admin/leads',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const serviceFocus =
      typeof req.query.serviceFocus === 'string' ? req.query.serviceFocus : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const [leads, stats] = await Promise.all([
      listLeads({ status, serviceFocus, search }),
      getLeadStats(),
    ]);
    res.json({ leads, stats });
  })
);

app.get(
  '/api/admin/leads/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de lead inválido.' });
      return;
    }

    const lead = await getLeadById(id);
    if (!lead) {
      res.status(404).json({ error: 'Solicitud no encontrada.' });
      return;
    }

    res.json({ lead });
  })
);

app.patch(
  '/api/admin/leads/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de lead inválido.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const status = typeof body?.status === 'string' ? body.status : '';
    if (!VALID_LEAD_STATUSES.includes(status as LeadStatus)) {
      res.status(400).json({ error: 'Estado de seguimiento inválido.' });
      return;
    }

    const updated = await updateLeadStatus(id, status as LeadStatus);
    if (!updated) {
      res.status(404).json({ error: 'Solicitud no encontrada.' });
      return;
    }

    res.json({ lead: updated, stats: await getLeadStats() });
  })
);

app.post(
  '/api/admin/leads/:id/notes',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de lead inválido.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const author = cleanString(body?.author, 80) || 'Equipo Pixaco';
    const note = cleanString(body?.note, 2000);
    if (!note) {
      res.status(400).json({ error: 'Escribe una nota técnica antes de guardar.' });
      return;
    }

    const createdNote = await addLeadNote(id, author, note);
    if (!createdNote) {
      res.status(404).json({ error: 'Solicitud no encontrada.' });
      return;
    }

    const lead = await getLeadById(id);
    res.status(201).json({ note: createdNote, lead });
  })
);

app.delete(
  '/api/admin/leads/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de lead inválido.' });
      return;
    }

    const deleted = await deleteLead(id);
    if (!deleted) {
      res.status(404).json({ error: 'Solicitud no encontrada.' });
      return;
    }

    res.json({ deleted: true, stats: await getLeadStats() });
  })
);

// Protected Backoffice Content Routes (Insights, Projects, Testimonials)
function parseAndValidateInsightBody(body: Record<string, unknown>) {
  const title = cleanString(body.title, 200);
  if (!title) return { error: 'El título de la publicación es obligatorio.' } as const;

  const slug = parseValidatedSlug(body.slug, title);
  if (!slug) {
    return {
      error: 'El slug debe contener solo letras minúsculas, números y guiones.',
    } as const;
  }

  const summary = cleanString(body.summary, 600);
  if (!summary) return { error: 'El resumen ejecutivo es obligatorio.' } as const;

  const bodyText = cleanString(body.body, 25000);
  if (!bodyText) return { error: 'El contenido técnico es obligatorio.' } as const;

  const formatRaw = typeof body.format === 'string' ? body.format : 'articulo';
  if (!VALID_INSIGHT_FORMATS.includes(formatRaw as InsightFormat)) {
    return { error: 'Formato de publicación inválido.' } as const;
  }

  const serviceFocusRaw = cleanString(body.serviceFocus, 80);
  if (
    !serviceFocusRaw ||
    !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw as ServiceFocus)
  ) {
    return { error: 'Vertical asociada inválida.' } as const;
  }

  const faqs = formatRaw === 'articulo' ? sanitizeFaqItems(body.faqs) : [];
  const readingTimeMinutes = estimateReadingMinutes(bodyText, body.readingTimeMinutes);
  const published = body.published === true;

  return {
    data: {
      slug,
      title,
      summary,
      format: formatRaw as InsightFormat,
      serviceFocus: serviceFocusRaw as ServiceFocus,
      body: bodyText,
      readingTimeMinutes,
      faqs,
      published,
    },
  } as const;
}

app.get(
  '/api/admin/insights',
  requireAdminAuth,
  asyncRoute(async (_req, res) => {
    const insights = await listInsights(false);
    res.json({ insights });
  })
);

app.post(
  '/api/admin/insights',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const parsed = parseAndValidateInsightBody((req.body || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const insight = await createInsight(parsed.data);
      res.status(201).json({ insight });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({
          error: 'Ya existe otra publicación registrada con ese slug.',
        });
        return;
      }
      throw err;
    }
  })
);

app.put(
  '/api/admin/insights/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de publicación inválido.' });
      return;
    }
    const existing = await getInsightById(id);
    if (!existing) {
      res.status(404).json({ error: 'Publicación no encontrada.' });
      return;
    }

    const parsed = parseAndValidateInsightBody((req.body || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const insight = await updateInsight(id, parsed.data);
      res.json({ insight });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({
          error: 'Ya existe otra publicación registrada con ese slug.',
        });
        return;
      }
      throw err;
    }
  })
);

app.delete(
  '/api/admin/insights/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de publicación inválido.' });
      return;
    }
    const deleted = await deleteInsight(id);
    if (!deleted) {
      res.status(404).json({ error: 'Publicación no encontrada.' });
      return;
    }
    res.json({ deleted: true });
  })
);

function parseAndValidateProjectBody(body: Record<string, unknown>) {
  const title = cleanString(body.title, 200);
  if (!title) return { error: 'El nombre del proyecto o logro es obligatorio.' } as const;

  const slug = parseValidatedSlug(body.slug, title);
  if (!slug) {
    return {
      error: 'El slug debe contener solo letras minúsculas, números y guiones.',
    } as const;
  }

  const serviceFocusRaw = cleanString(body.serviceFocus, 80);
  if (
    !serviceFocusRaw ||
    !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw as ServiceFocus)
  ) {
    return { error: 'Vertical asociada inválida.' } as const;
  }

  const statusRaw = typeof body.status === 'string' ? body.status : 'en_progreso';
  if (!VALID_PROJECT_STATUSES.includes(statusRaw as ProjectStatus)) {
    return { error: 'Estado del proyecto inválido.' } as const;
  }

  const challenge = cleanString(body.challenge, 1500);
  if (!challenge) return { error: 'Describe el desafío o contexto técnico.' } as const;

  const solution = cleanString(body.solution, 2000);
  if (!solution) return { error: 'Describe la solución o arquitectura aplicada.' } as const;

  const outcome = cleanString(body.outcome, 1200);
  if (!outcome) return { error: 'Describe el logro o resultado esperado.' } as const;

  const projectUrl = sanitizeExternalHttpUrl(body.projectUrl);
  if (projectUrl === 'invalid') {
    return {
      error: 'El enlace público del proyecto debe ser una URL http:// o https:// válida.',
    } as const;
  }

  const displayOrder =
    typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)
      ? Math.max(-999, Math.min(9999, Math.round(body.displayOrder)))
      : 0;

  return {
    data: {
      slug,
      title,
      clientLabel: cleanString(body.clientLabel, 140),
      serviceFocus: serviceFocusRaw as ServiceFocus,
      status: statusRaw as ProjectStatus,
      challenge,
      solution,
      outcome,
      stack: sanitizeStackTags(body.stack),
      projectUrl,
      published: body.published === true,
      displayOrder,
      completedAt:
        statusRaw === 'terminado' ? cleanString(body.completedAt, 40) : null,
    },
  } as const;
}

app.get(
  '/api/admin/projects',
  requireAdminAuth,
  asyncRoute(async (_req, res) => {
    const projects = await listProjects(false);
    res.json({ projects });
  })
);

app.post(
  '/api/admin/projects',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const parsed = parseAndValidateProjectBody((req.body || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const project = await createProject(parsed.data);
      res.status(201).json({ project });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({ error: 'Ya existe un proyecto con ese slug.' });
        return;
      }
      throw err;
    }
  })
);

app.put(
  '/api/admin/projects/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de proyecto inválido.' });
      return;
    }
    const existing = await getProjectById(id);
    if (!existing) {
      res.status(404).json({ error: 'Proyecto no encontrado.' });
      return;
    }
    const parsed = parseAndValidateProjectBody((req.body || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const project = await updateProject(id, parsed.data);
      res.json({ project });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({ error: 'Ya existe un proyecto con ese slug.' });
        return;
      }
      throw err;
    }
  })
);

app.delete(
  '/api/admin/projects/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de proyecto inválido.' });
      return;
    }
    const deleted = await deleteProject(id);
    if (!deleted) {
      res.status(404).json({ error: 'Proyecto no encontrado.' });
      return;
    }
    res.json({ deleted: true });
  })
);

function parseAndValidateTestimonialBody(body: Record<string, unknown>) {
  const quote = cleanString(body.quote, 1200);
  if (!quote) return { error: 'La cita o testimonio del cliente es obligatoria.' } as const;

  const authorName = cleanString(body.authorName, 120);
  if (!authorName) return { error: 'El nombre del cliente o contacto es obligatorio.' } as const;

  const authorRole = cleanString(body.authorRole, 120);
  if (!authorRole) return { error: 'El cargo del contacto es obligatorio.' } as const;

  const company = cleanString(body.company, 150);
  if (!company) return { error: 'La organización o empresa es obligatoria.' } as const;

  const serviceFocusRaw = cleanString(body.serviceFocus, 80);
  if (
    !serviceFocusRaw ||
    !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw as ServiceFocus)
  ) {
    return { error: 'Vertical asociada inválida.' } as const;
  }

  const displayOrder =
    typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)
      ? Math.max(-999, Math.min(9999, Math.round(body.displayOrder)))
      : 0;

  return {
    data: {
      quote,
      impactMetric: cleanString(body.impactMetric, 150),
      authorName,
      authorRole,
      company,
      serviceFocus: serviceFocusRaw as ServiceFocus,
      published: body.published === true,
      displayOrder,
    },
  } as const;
}

app.get(
  '/api/admin/testimonials',
  requireAdminAuth,
  asyncRoute(async (_req, res) => {
    const testimonials = await listTestimonials(false);
    res.json({ testimonials });
  })
);

app.post(
  '/api/admin/testimonials',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const parsed = parseAndValidateTestimonialBody(
      (req.body || {}) as Record<string, unknown>
    );
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const testimonial = await createTestimonial(parsed.data);
    res.status(201).json({ testimonial });
  })
);

app.put(
  '/api/admin/testimonials/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de testimonio inválido.' });
      return;
    }
    const existing = await getTestimonialById(id);
    if (!existing) {
      res.status(404).json({ error: 'Testimonio no encontrado.' });
      return;
    }
    const parsed = parseAndValidateTestimonialBody(
      (req.body || {}) as Record<string, unknown>
    );
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const testimonial = await updateTestimonial(id, parsed.data);
    res.json({ testimonial });
  })
);

app.delete(
  '/api/admin/testimonials/:id',
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de testimonio inválido.' });
      return;
    }
    const deleted = await deleteTestimonial(id);
    if (!deleted) {
      res.status(404).json({ error: 'Testimonio no encontrado.' });
      return;
    }
    res.json({ deleted: true });
  })
);

// Reject unknown API endpoints explicitly
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado.' });
});

app.use(
  '/api',
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    console.error(`[api] ${req.method} ${req.path} failed:`, err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
);

async function startServer() {
  await initializeDatabase();
  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.type = 'text/css';
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
        `.trim());
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));

    app.get('*', async (req, res) => {
      const insightMatch = req.path.match(/^\/insights\/([a-z0-9-]+)\/?$/i);
      if (insightMatch) {
        const slug = insightMatch[1].toLowerCase();
        try {
          const insight = await getPublishedInsightBySlug(slug);
          const baseHtmlPath = fs.existsSync(path.join(distDir, 'insights', 'index.html'))
            ? path.join(distDir, 'insights', 'index.html')
            : path.join(distDir, 'index.html');
          if (insight && fs.existsSync(baseHtmlPath)) {
            const template = fs.readFileSync(baseHtmlPath, 'utf-8');
            const injected = template.replace(
              /<!--seo-head-start-->[\s\S]*?<!--seo-head-end-->/,
              `<!--seo-head-start-->\n    ${renderInsightHeadTagsHtml(insight)}\n    <!--seo-head-end-->`
            );
            res.type('text/html; charset=utf-8').send(injected);
            return;
          }
        } catch (err) {
          console.error('[pixaco-server] Insight SEO head injection failed:', err);
        }
      }

      const requestPath = (req.path || '/').replace(/^\/+|\/+$/g, '');
      const candidate = requestPath
        ? path.resolve(distDir, requestPath, 'index.html')
        : path.resolve(distDir, 'index.html');

      if (
        candidate.startsWith(distDir + path.sep) &&
        fs.existsSync(candidate) &&
        fs.statSync(candidate).isFile()
      ) {
        res.sendFile(candidate);
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const host = process.env.HOST || '0.0.0.0';
  httpServer.listen(PORT, host, () => {
    console.log(`[pixaco-server] Listening on http://${host}:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[pixaco-server] Failed to start:', err);
  process.exit(1);
});
