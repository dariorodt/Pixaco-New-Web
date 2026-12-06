import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import {
  addLeadNote,
  createLead,
  deleteLead,
  getLeadById,
  getLeadStats,
  initializeDatabase,
  listLeads,
  updateLeadStatus,
  VALID_LEAD_STATUSES,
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
import { DiscoveryBrief, LeadStatus, ServiceFocus } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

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

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pixaco-backend' });
});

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

    app.get('*', (req, res) => {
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

  httpServer.listen(PORT, 'localhost', () => {
    console.log(`[pixaco-server] Listening on http://localhost:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[pixaco-server] Failed to start:', err);
  process.exit(1);
});
