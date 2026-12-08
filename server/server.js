// server.ts
import "dotenv/config";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import express from "express";

// src/server/db.ts
import crypto from "node:crypto";
import {
  createPool
} from "mysql2/promise";
function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
var mysqlPort = Number(process.env.MYSQL_PORT || 3306);
if (!Number.isInteger(mysqlPort) || mysqlPort < 1 || mysqlPort > 65535) {
  throw new Error("MYSQL_PORT must be a valid TCP port.");
}
var pool = createPool({
  host: requiredEnv("MYSQL_HOST"),
  port: mysqlPort,
  database: requiredEnv("MYSQL_DATABASE"),
  user: requiredEnv("MYSQL_USER"),
  password: process.env.MYSQL_PASSWORD || "",
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  charset: "utf8mb4"
});
async function initializeDatabase() {
  const schema = [
    `CREATE TABLE IF NOT EXISTS leads (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      reference_code VARCHAR(20) NOT NULL UNIQUE,
      mode VARCHAR(20) NOT NULL,
      service_focus VARCHAR(100) NOT NULL,
      source_route VARCHAR(64) NOT NULL DEFAULT '/',
      preferred_day VARCHAR(32) NULL,
      preferred_slot VARCHAR(40) NULL,
      timezone VARCHAR(80) NULL,
      channel VARCHAR(20) NULL,
      name VARCHAR(120) NOT NULL,
      \`role\` VARCHAR(120) NULL,
      company VARCHAR(150) NULL,
      email VARCHAR(160) NOT NULL,
      phone VARCHAR(50) NULL,
      message TEXT NULL,
      context_summary VARCHAR(600) NULL,
      context_json LONGTEXT NULL,
      authorized_at VARCHAR(40) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'nuevo',
      created_at VARCHAR(40) NOT NULL,
      updated_at VARCHAR(40) NOT NULL,
      KEY idx_leads_status (status),
      KEY idx_leads_service (service_focus),
      KEY idx_leads_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS lead_notes (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      lead_id INT UNSIGNED NOT NULL,
      author VARCHAR(80) NOT NULL,
      note TEXT NOT NULL,
      created_at VARCHAR(40) NOT NULL,
      KEY idx_lead_notes_lead_id (lead_id),
      CONSTRAINT fk_lead_notes_lead
        FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS admin_config (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      password_hash VARCHAR(255) NOT NULL,
      updated_at VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  ];
  for (const statement of schema) {
    await pool.query(statement);
  }
}
var VALID_LEAD_STATUSES = [
  "nuevo",
  "en_revision",
  "agendado",
  "propuesta",
  "cerrado",
  "descartado"
];
var VALID_SERVICE_FOCUSES = [
  "Desarrollo de Software",
  "Ingenier\xEDa Empresarial",
  "Consultor\xEDa Tecnol\xF3gica",
  "Capacitaci\xF3n Corporativa",
  "Evaluaci\xF3n General"
];
function parseContextJson(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function mapLeadRow(row) {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    mode: row.mode === "contact" ? "contact" : "schedule",
    serviceFocus: row.service_focus,
    sourceRoute: row.source_route,
    preferredDay: row.preferred_day,
    preferredSlot: row.preferred_slot,
    timezone: row.timezone,
    channel: row.channel === "meet" || row.channel === "phone" || row.channel === "whatsapp" ? row.channel : null,
    name: row.name,
    role: row.role,
    company: row.company,
    email: row.email,
    phone: row.phone,
    message: row.message,
    contextSummary: row.context_summary,
    context: parseContextJson(row.context_json),
    authorizedAt: row.authorized_at,
    status: VALID_LEAD_STATUSES.includes(row.status) ? row.status : "nuevo",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    notesCount: row.notes_count === void 0 ? void 0 : Number(row.notes_count)
  };
}
function mapNoteRow(row) {
  return {
    id: row.id,
    leadId: row.lead_id,
    author: row.author,
    note: row.note,
    createdAt: row.created_at
  };
}
function generateReferenceCode() {
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  return `PX-${year}-${crypto.randomInt(1e3, 9999)}`;
}
function isDuplicateKeyError(error) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY";
}
async function createLead(input) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const contextJson = input.context ? JSON.stringify(input.context) : null;
  const insertSql = `
    INSERT INTO leads (
      reference_code, mode, service_focus, source_route,
      preferred_day, preferred_slot, timezone, channel,
      name, \`role\`, company, email, phone, message,
      context_summary, context_json, authorized_at, status,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nuevo', ?, ?
    )
  `;
  const values = [
    "",
    input.mode,
    input.serviceFocus,
    input.sourceRoute,
    input.preferredDay,
    input.preferredSlot,
    input.timezone,
    input.channel,
    input.name,
    input.role,
    input.company,
    input.email,
    input.phone,
    input.message,
    input.contextSummary,
    contextJson,
    input.authorizedAt,
    now,
    now
  ];
  for (let attempt = 0; attempt < 6; attempt++) {
    const referenceCode = generateReferenceCode();
    values[0] = referenceCode;
    try {
      const [result] = await pool.execute(insertSql, values);
      const created = await getLeadById(Number(result.insertId));
      if (!created) {
        throw new Error("Failed to load newly created lead.");
      }
      return created;
    } catch (error) {
      if (isDuplicateKeyError(error)) continue;
      throw error;
    }
  }
  throw new Error("Failed to generate a unique lead reference code.");
}
function escapeLikePattern(term) {
  return term.replace(/[!%_]/g, "!$&");
}
async function listLeads(filters) {
  const clauses = [];
  const params = [];
  if (filters?.status && filters.status !== "todos") {
    if (VALID_LEAD_STATUSES.includes(filters.status)) {
      clauses.push("l.status = ?");
      params.push(filters.status);
    }
  }
  if (filters?.serviceFocus && filters.serviceFocus !== "todos") {
    if (VALID_SERVICE_FOCUSES.includes(filters.serviceFocus)) {
      clauses.push("l.service_focus = ?");
      params.push(filters.serviceFocus);
    }
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const pattern = `%${escapeLikePattern(filters.search.trim())}%`;
    clauses.push(
      `(l.reference_code LIKE ? ESCAPE '!' OR l.name LIKE ? ESCAPE '!' OR COALESCE(l.company, '') LIKE ? ESCAPE '!' OR l.email LIKE ? ESCAPE '!')`
    );
    params.push(pattern, pattern, pattern, pattern);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const [rows] = await pool.execute(
    `
      SELECT l.*,
        (SELECT COUNT(*) FROM lead_notes n WHERE n.lead_id = l.id) AS notes_count
      FROM leads l
      ${whereSql}
      ORDER BY l.created_at DESC
      LIMIT 250
    `,
    params
  );
  return rows.map(mapLeadRow);
}
async function getLeadById(id) {
  const [rows] = await pool.execute(
    "SELECT * FROM leads WHERE id = ? LIMIT 1",
    [id]
  );
  const row = rows[0];
  if (!row) return null;
  const [noteRows] = await pool.execute(
    "SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC",
    [id]
  );
  const mapped = mapLeadRow(row);
  mapped.notes = noteRows.map(mapNoteRow);
  mapped.notesCount = mapped.notes.length;
  return mapped;
}
async function updateLeadStatus(id, status) {
  const [result] = await pool.execute(
    "UPDATE leads SET status = ?, updated_at = ? WHERE id = ?",
    [status, (/* @__PURE__ */ new Date()).toISOString(), id]
  );
  if (result.affectedRows === 0) return null;
  return getLeadById(id);
}
async function addLeadNote(leadId, author, note) {
  const [leadRows] = await pool.execute(
    "SELECT id FROM leads WHERE id = ? LIMIT 1",
    [leadId]
  );
  if (!leadRows[0]) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const [result] = await pool.execute(
    "INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)",
    [leadId, author, note, now]
  );
  await pool.execute("UPDATE leads SET updated_at = ? WHERE id = ?", [now, leadId]);
  return {
    id: Number(result.insertId),
    leadId,
    author,
    note,
    createdAt: now
  };
}
async function deleteLead(id) {
  const [result] = await pool.execute(
    "DELETE FROM leads WHERE id = ?",
    [id]
  );
  return result.affectedRows > 0;
}
async function getLeadStats() {
  const [rows] = await pool.execute(
    `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'nuevo' THEN 1 ELSE 0 END) AS nuevos,
        SUM(CASE WHEN mode = 'schedule' AND status IN ('nuevo', 'en_revision') THEN 1 ELSE 0 END) AS agendados,
        SUM(CASE WHEN context_json IS NOT NULL AND context_json LIKE '%"brief"%' AND context_json NOT LIKE '%"brief":null%' THEN 1 ELSE 0 END) AS con_brief
      FROM leads
    `
  );
  const row = rows[0];
  return {
    total: Number(row?.total || 0),
    nuevos: Number(row?.nuevos || 0),
    agendados: Number(row?.agendados || 0),
    conBrief: Number(row?.con_brief || 0)
  };
}
async function getAdminPasswordHash() {
  const [rows] = await pool.execute("SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1");
  return rows[0]?.password_hash ?? null;
}
async function claimAdminPasswordHash(passwordHash) {
  try {
    await pool.execute(
      "INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)",
      [passwordHash, (/* @__PURE__ */ new Date()).toISOString()]
    );
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}

// src/server/auth.ts
import crypto2 from "node:crypto";
var EPHEMERAL_FALLBACK_SECRET = crypto2.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 8 * 60 * 60 * 1e3;
function getSessionSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_FALLBACK_SECRET;
}
function getEnvAdminPasscode() {
  return process.env.ADMIN_PASSCODE?.trim() || "";
}
function hashPasscode(password) {
  const salt = crypto2.randomBytes(16).toString("hex");
  const derived = crypto2.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}
function verifyPasscodeHash(password, storedHash) {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const derivedBuf = crypto2.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexHash, "hex");
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto2.timingSafeEqual(derivedBuf, storedBuf);
}
function timingSafeStringEqual(a, b) {
  const hashA = crypto2.createHash("sha256").update(a).digest();
  const hashB = crypto2.createHash("sha256").update(b).digest();
  return crypto2.timingSafeEqual(hashA, hashB);
}
async function getAuthBootstrapStatus() {
  if (getEnvAdminPasscode().length > 0) {
    return { configuredViaEnv: true, needsSetup: false };
  }
  const hasDbHash = await getAdminPasswordHash() !== null;
  return {
    configuredViaEnv: false,
    needsSetup: !hasDbHash
  };
}
async function verifyAdminCredentials(passcode) {
  const envPasscode = getEnvAdminPasscode();
  if (envPasscode.length > 0) {
    return timingSafeStringEqual(passcode, envPasscode);
  }
  const dbHash = await getAdminPasswordHash();
  if (!dbHash) return false;
  return verifyPasscodeHash(passcode, dbHash);
}
async function setupInitialAdminPasscode(passcode) {
  if (getEnvAdminPasscode().length > 0 || await getAdminPasswordHash() !== null) {
    return { ok: false, reason: "already_configured" };
  }
  if (passcode.length < 8 || passcode.length > 128) {
    return { ok: false, reason: "invalid_length" };
  }
  const hashed = hashPasscode(passcode);
  const claimed = await claimAdminPasswordHash(hashed);
  if (!claimed) {
    return { ok: false, reason: "already_configured" };
  }
  return { ok: true };
}
function signAdminToken() {
  const now = Date.now();
  const exp = now + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ sub: "pixaco-admin", iat: now, exp }),
    "utf8"
  ).toString("base64url");
  const signature = crypto2.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return {
    token: `${payload}.${signature}`,
    expiresAt: new Date(exp).toISOString()
  };
}
function verifyAdminToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;
  const expectedSig = crypto2.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const bufA = Buffer.from(providedSig, "utf8");
  const bufB = Buffer.from(expectedSig, "utf8");
  if (bufA.length !== bufB.length || !crypto2.timingSafeEqual(bufA, bufB)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (decoded.sub !== "pixaco-admin" || typeof decoded.exp !== "number") {
      return false;
    }
    return Date.now() < decoded.exp;
  } catch {
    return false;
  }
}
function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sesi\xF3n administrativa requerida." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: "Token inv\xE1lido o expirado. Inicie sesi\xF3n nuevamente." });
    return;
  }
  next();
}

// src/server/mailer.ts
import nodemailer from "nodemailer";
function escapeHtml(value) {
  if (!value) return "";
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function buildTeamEmailBody(lead) {
  const modeLabel = lead.mode === "schedule" ? "Sesi\xF3n Exploratoria" : "Contacto Directo";
  const subject = `[${lead.referenceCode}] Nueva solicitud: ${lead.serviceFocus} (${modeLabel})`;
  const lines = [
    `Referencia: ${lead.referenceCode}`,
    `Tipo: ${modeLabel}`,
    `Vertical: ${lead.serviceFocus}`,
    `Solicitante: ${lead.name}${lead.role ? ` (${lead.role})` : ""}`,
    `Empresa: ${lead.company || "No especificada"}`,
    `Correo: ${lead.email}`,
    `Tel\xE9fono: ${lead.phone || "No especificado"}`
  ];
  if (lead.mode === "schedule") {
    lines.push(
      `Horario sugerido: ${lead.preferredDay || "Por definir"} \xB7 ${lead.preferredSlot || ""} (${lead.timezone || "GMT-4"})`
    );
    lines.push(`Canal: ${lead.channel || "meet"}`);
  }
  if (lead.contextSummary) {
    lines.push(`Contexto: ${lead.contextSummary}`);
  }
  if (lead.context?.brief) {
    lines.push(
      `Brief T\xE9cnico: ${lead.context.brief.startingPoint} | Restricciones: ${lead.context.brief.constraints.join(", ") || "Ninguna"} | Urgencia: ${lead.context.brief.urgency}`
    );
  }
  if (lead.context?.trainingTopics && lead.context.trainingTopics.length > 0) {
    lines.push(`M\xF3dulos de capacitaci\xF3n: ${lead.context.trainingTopics.join(", ")}`);
  }
  if (lead.message) {
    lines.push(`Mensaje: ${lead.message}`);
  }
  lines.push(`Autorizaci\xF3n expresa registrada: ${lead.authorizedAt}`);
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#0b0f19; color:#e5e7eb; padding:24px; border-radius:12px;">
      <h2 style="margin:0 0 8px 0; color:#10b981;">Pixaco \xB7 Nueva Solicitud (${escapeHtml(lead.referenceCode)})</h2>
      <p style="margin:0 0 16px 0; color:#9ca3af; font-size:14px;">${escapeHtml(modeLabel)} \xB7 ${escapeHtml(lead.serviceFocus)}</p>
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <tr><td style="padding:6px 0; color:#9ca3af; width:150px;">Solicitante</td><td style="padding:6px 0; color:#ffffff;"><strong>${escapeHtml(lead.name)}</strong>${lead.role ? ` \xB7 ${escapeHtml(lead.role)}` : ""}</td></tr>
        <tr><td style="padding:6px 0; color:#9ca3af;">Empresa</td><td style="padding:6px 0;">${escapeHtml(lead.company || "No especificada")}</td></tr>
        <tr><td style="padding:6px 0; color:#9ca3af;">Correo</td><td style="padding:6px 0;">${escapeHtml(lead.email)}</td></tr>
        <tr><td style="padding:6px 0; color:#9ca3af;">Tel\xE9fono</td><td style="padding:6px 0;">${escapeHtml(lead.phone || "No especificado")}</td></tr>
        ${lead.mode === "schedule" ? `<tr><td style="padding:6px 0; color:#9ca3af;">Sesi\xF3n solicitada</td><td style="padding:6px 0;">${escapeHtml(lead.preferredDay)} \xB7 ${escapeHtml(lead.preferredSlot)} (${escapeHtml(lead.timezone)}) via ${escapeHtml(lead.channel)}</td></tr>` : ""}
        ${lead.message ? `<tr><td style="padding:6px 0; color:#9ca3af; vertical-align:top;">Requerimiento</td><td style="padding:6px 0; white-space:pre-wrap;">${escapeHtml(lead.message)}</td></tr>` : ""}
      </table>
      <p style="margin-top:16px; font-size:12px; color:#6b7280;">Autorizaci\xF3n confirmada el ${escapeHtml(lead.authorizedAt)}. Gestiona este lead en /admin.</p>
    </div>
  `;
  return {
    subject,
    text: lines.join("\n"),
    html
  };
}
async function notifyNewLead(lead) {
  const notifyTo = process.env.MAIL_NOTIFY_TO?.trim() || "ingenieria@pixaco.dev";
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || "mail.privateemail.com";
  if (!smtpUser || !smtpPass) {
    return { status: "skipped" };
  }
  const teamMail = buildTeamEmailBody(lead);
  try {
    const port = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465 || process.env.SMTP_SECURE === "true",
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });
    const from = process.env.SMTP_FROM?.trim() || `Pixaco Ingenier\xEDa <${smtpUser}>`;
    await transporter.sendMail({
      from,
      to: notifyTo,
      replyTo: lead.email,
      subject: teamMail.subject,
      text: teamMail.text,
      html: teamMail.html
    });
    await transporter.sendMail({
      from,
      to: lead.email,
      subject: `Confirmaci\xF3n de solicitud ${lead.referenceCode} \u2014 Pixaco Software Studio`,
      text: `Hola ${lead.name},

Hemos recibido correctamente tu solicitud (${lead.referenceCode}) para ${lead.serviceFocus}.
Un ingeniero senior de Pixaco revisar\xE1 el contexto t\xE9cnico y se pondr\xE1 en contacto en menos de 24 horas h\xE1biles.

Pixaco Software Studio
ingenieria@pixaco.dev`
    }).catch((error) => {
      console.error(
        `[mailer] Failed to send lead confirmation for ${lead.referenceCode}:`,
        error
      );
    });
    return { status: "sent", provider: "smtp" };
  } catch {
    return { status: "failed", provider: "smtp" };
  }
}

// server.ts
var PORT = Number(process.env.PORT) || 3e3;
var IS_PROD = process.env.NODE_ENV === "production";
var app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "64kb" }));
function createRateLimiter(maxRequests, windowMs) {
  const buckets = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const key = req.ip || "unknown";
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: "Demasiadas solicitudes seguidas. Intenta nuevamente en unos minutos."
      });
      return;
    }
    recent.push(now);
    buckets.set(key, recent);
    next();
  };
}
function asyncRoute(handler) {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}
var publicLeadLimiter = createRateLimiter(15, 15 * 60 * 1e3);
var adminAuthLimiter = createRateLimiter(20, 15 * 60 * 1e3);
function cleanString(value, maxLen) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}
function sanitizeDiscoveryBrief(raw) {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw;
  const startingPoint = cleanString(obj.startingPoint, 200);
  const urgency = cleanString(obj.urgency, 150);
  if (!startingPoint || !urgency) return null;
  const sanitizeList = (arr, limit, itemMax) => {
    if (!Array.isArray(arr)) return [];
    return arr.filter((item) => typeof item === "string" && item.trim().length > 0).slice(0, limit).map((item) => item.trim().slice(0, itemMax));
  };
  return {
    startingPoint,
    constraints: sanitizeList(obj.constraints, 15, 140),
    urgency,
    notes: cleanString(obj.notes, 1e3) || "",
    recommendedSpecialists: sanitizeList(obj.recommendedSpecialists, 10, 140),
    sessionAgenda: sanitizeList(obj.sessionAgenda, 10, 200)
  };
}
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "pixaco-backend" });
});
app.post("/api/leads", publicLeadLimiter, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "Cuerpo de solicitud inv\xE1lido." });
      return;
    }
    const mode = body.mode === "contact" ? "contact" : body.mode === "schedule" ? "schedule" : null;
    if (!mode) {
      res.status(400).json({ error: "Modalidad de solicitud inv\xE1lida." });
      return;
    }
    const serviceFocusRaw = cleanString(body.serviceFocus, 80);
    if (!serviceFocusRaw || !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw)) {
      res.status(400).json({ error: "\xC1rea de servicio inv\xE1lida." });
      return;
    }
    const name = cleanString(body.name, 120);
    if (!name) {
      res.status(400).json({ error: "Indique su nombre completo para dirigirle la atenci\xF3n." });
      return;
    }
    const email = cleanString(body.email, 160);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      res.status(400).json({ error: "Ingrese un correo electr\xF3nico v\xE1lido." });
      return;
    }
    if (body.authorizedContact !== true) {
      res.status(400).json({
        error: "Debe autorizar expresamente que el equipo de Pixaco lo contacte."
      });
      return;
    }
    const rawChannel = body.channel;
    const channel = mode === "schedule" ? rawChannel === "phone" || rawChannel === "whatsapp" || rawChannel === "meet" ? rawChannel : "meet" : null;
    const phone = cleanString(body.phone, 50);
    if (mode === "schedule" && channel !== "meet" && !phone) {
      res.status(400).json({
        error: "Para llamada o WhatsApp corporativo necesitamos su n\xFAmero telef\xF3nico."
      });
      return;
    }
    const preferredDay = mode === "schedule" ? cleanString(body.preferredDay, 32) : null;
    const preferredSlot = mode === "schedule" ? cleanString(body.preferredSlot, 40) : null;
    const timezone = mode === "schedule" ? cleanString(body.timezone, 80) : null;
    const role = cleanString(body.role, 120);
    const company = cleanString(body.company, 150);
    const message = cleanString(body.message, 3e3);
    const sourceRoute = cleanString(body.sourceRoute, 64) || "/";
    const contextSummary = cleanString(body.contextSummary, 600);
    const brief = sanitizeDiscoveryBrief(body.brief);
    const trainingTopics = Array.isArray(body.trainingTopics) ? body.trainingTopics.filter((item) => typeof item === "string" && item.trim().length > 0).slice(0, 35).map((item) => item.trim().slice(0, 150)) : [];
    const hasStructuredContext = brief !== null || trainingTopics.length > 0;
    const lead = await createLead({
      mode,
      serviceFocus: serviceFocusRaw,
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
      context: hasStructuredContext ? {
        brief,
        trainingTopics: trainingTopics.length > 0 ? trainingTopics : void 0
      } : null,
      authorizedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    const emailResult = await Promise.race([
      notifyNewLead(lead),
      new Promise(
        (resolve) => setTimeout(() => resolve({ status: "skipped" }), 3500)
      )
    ]);
    res.status(201).json({
      id: lead.id,
      referenceCode: lead.referenceCode,
      createdAt: lead.createdAt,
      emailStatus: emailResult.status
    });
  } catch (err) {
    console.error("[api/leads] Error creating lead:", err);
    res.status(500).json({
      error: "No fue posible registrar la solicitud en este momento. Intenta nuevamente."
    });
  }
});
app.get(
  "/api/admin/auth/status",
  asyncRoute(async (_req, res) => {
    res.json(await getAuthBootstrapStatus());
  })
);
app.post(
  "/api/admin/auth/setup",
  adminAuthLimiter,
  asyncRoute(async (req, res) => {
    const body = req.body;
    const passcode = typeof body?.passcode === "string" ? body.passcode : "";
    const result = await setupInitialAdminPasscode(passcode);
    if (!result.ok) {
      if (result.reason === "invalid_length") {
        res.status(400).json({
          error: "La contrase\xF1a debe tener entre 8 y 128 caracteres."
        });
        return;
      }
      res.status(409).json({
        error: "El acceso administrativo ya est\xE1 configurado. Inicia sesi\xF3n con tu clave."
      });
      return;
    }
    const session = signAdminToken();
    res.status(201).json(session);
  })
);
app.post(
  "/api/admin/auth/login",
  adminAuthLimiter,
  asyncRoute(async (req, res) => {
    const status = await getAuthBootstrapStatus();
    if (status.needsSetup) {
      res.status(409).json({
        error: "Debes configurar la clave de administrador inicial antes de ingresar.",
        needsSetup: true
      });
      return;
    }
    const body = req.body;
    const passcode = typeof body?.passcode === "string" ? body.passcode : "";
    if (!passcode || !await verifyAdminCredentials(passcode)) {
      res.status(401).json({ error: "Clave de acceso incorrecta." });
      return;
    }
    res.json(signAdminToken());
  })
);
app.get(
  "/api/admin/leads",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const status = typeof req.query.status === "string" ? req.query.status : void 0;
    const serviceFocus = typeof req.query.serviceFocus === "string" ? req.query.serviceFocus : void 0;
    const search = typeof req.query.search === "string" ? req.query.search : void 0;
    const [leads, stats] = await Promise.all([
      listLeads({ status, serviceFocus, search }),
      getLeadStats()
    ]);
    res.json({ leads, stats });
  })
);
app.get(
  "/api/admin/leads/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de lead inv\xE1lido." });
      return;
    }
    const lead = await getLeadById(id);
    if (!lead) {
      res.status(404).json({ error: "Solicitud no encontrada." });
      return;
    }
    res.json({ lead });
  })
);
app.patch(
  "/api/admin/leads/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de lead inv\xE1lido." });
      return;
    }
    const body = req.body;
    const status = typeof body?.status === "string" ? body.status : "";
    if (!VALID_LEAD_STATUSES.includes(status)) {
      res.status(400).json({ error: "Estado de seguimiento inv\xE1lido." });
      return;
    }
    const updated = await updateLeadStatus(id, status);
    if (!updated) {
      res.status(404).json({ error: "Solicitud no encontrada." });
      return;
    }
    res.json({ lead: updated, stats: await getLeadStats() });
  })
);
app.post(
  "/api/admin/leads/:id/notes",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de lead inv\xE1lido." });
      return;
    }
    const body = req.body;
    const author = cleanString(body?.author, 80) || "Equipo Pixaco";
    const note = cleanString(body?.note, 2e3);
    if (!note) {
      res.status(400).json({ error: "Escribe una nota t\xE9cnica antes de guardar." });
      return;
    }
    const createdNote = await addLeadNote(id, author, note);
    if (!createdNote) {
      res.status(404).json({ error: "Solicitud no encontrada." });
      return;
    }
    const lead = await getLeadById(id);
    res.status(201).json({ note: createdNote, lead });
  })
);
app.delete(
  "/api/admin/leads/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de lead inv\xE1lido." });
      return;
    }
    const deleted = await deleteLead(id);
    if (!deleted) {
      res.status(404).json({ error: "Solicitud no encontrada." });
      return;
    }
    res.json({ deleted: true, stats: await getLeadStats() });
  })
);
app.all("/api/*", (_req, res) => {
  res.status(404).json({ error: "Endpoint no encontrado." });
});
app.use(
  "/api",
  (err, req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    console.error(`[api] ${req.method} ${req.path} failed:`, err);
    res.status(500).json({ error: "Error interno del servidor." });
  }
);
async function startServer() {
  await initializeDatabase();
  const httpServer = http.createServer(app);
  if (!IS_PROD) {
    const hmrDisabled = process.env.DISABLE_HMR === "true";
    if (hmrDisabled) {
      app.get("/@vite/client", (_req, res) => {
        res.type("application/javascript").send(`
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
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir, { index: false }));
    app.get("*", (req, res) => {
      const requestPath = (req.path || "/").replace(/^\/+|\/+$/g, "");
      const candidate = requestPath ? path.resolve(distDir, requestPath, "index.html") : path.resolve(distDir, "index.html");
      if (candidate.startsWith(distDir + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        res.sendFile(candidate);
        return;
      }
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }
  httpServer.listen(PORT, "localhost", () => {
    console.log(`[pixaco-server] Listening on http://localhost:${PORT} (${IS_PROD ? "production" : "development"})`);
  });
}
startServer().catch((err) => {
  console.error("[pixaco-server] Failed to start:", err);
  process.exit(1);
});
