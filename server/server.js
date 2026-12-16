// server.ts
import "dotenv/config";
import fs2 from "node:fs";
import http from "node:http";
import path2 from "node:path";
import express from "express";

// src/server/db.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  createPool
} from "mysql2/promise";
var pool = void 0;
var sqliteDb = null;
var activeBackend = null;
function getMysqlConfig() {
  const host = process.env.MYSQL_HOST?.trim();
  const database = process.env.MYSQL_DATABASE?.trim();
  const user = process.env.MYSQL_USER?.trim();
  if (!host || !database || !user) {
    return null;
  }
  const port = Number(process.env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("MYSQL_PORT must be a valid TCP port.");
  }
  return {
    host,
    port,
    database,
    user,
    password: process.env.MYSQL_PASSWORD || ""
  };
}
async function initMysql() {
  const cfg = getMysqlConfig();
  if (!cfg) return false;
  const candidatePool = createPool({
    host: cfg.host,
    port: cfg.port,
    database: cfg.database,
    user: cfg.user,
    password: cfg.password,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    charset: "utf8mb4"
  });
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS insights (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(160) NOT NULL UNIQUE,
      title VARCHAR(220) NOT NULL,
      summary TEXT NOT NULL,
      format VARCHAR(20) NOT NULL DEFAULT 'articulo',
      service_focus VARCHAR(100) NOT NULL,
      body LONGTEXT NOT NULL,
      reading_time_minutes INT UNSIGNED NOT NULL DEFAULT 3,
      faqs_json LONGTEXT NULL,
      published TINYINT(1) NOT NULL DEFAULT 0,
      published_at VARCHAR(40) NULL,
      created_at VARCHAR(40) NOT NULL,
      updated_at VARCHAR(40) NOT NULL,
      KEY idx_insights_published (published, published_at),
      KEY idx_insights_format (format),
      KEY idx_insights_service (service_focus)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS projects (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(160) NOT NULL UNIQUE,
      title VARCHAR(220) NOT NULL,
      client_label VARCHAR(160) NULL,
      service_focus VARCHAR(100) NOT NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'en_progreso',
      challenge TEXT NOT NULL,
      solution TEXT NOT NULL,
      outcome TEXT NOT NULL,
      stack_json TEXT NULL,
      project_url VARCHAR(400) NULL,
      published TINYINT(1) NOT NULL DEFAULT 0,
      display_order INT NOT NULL DEFAULT 0,
      completed_at VARCHAR(40) NULL,
      created_at VARCHAR(40) NOT NULL,
      updated_at VARCHAR(40) NOT NULL,
      KEY idx_projects_published (published, status, display_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS testimonials (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      quote TEXT NOT NULL,
      impact_metric VARCHAR(160) NULL,
      author_name VARCHAR(120) NOT NULL,
      author_role VARCHAR(120) NOT NULL,
      company VARCHAR(160) NOT NULL,
      service_focus VARCHAR(100) NOT NULL,
      published TINYINT(1) NOT NULL DEFAULT 0,
      display_order INT NOT NULL DEFAULT 0,
      created_at VARCHAR(40) NOT NULL,
      updated_at VARCHAR(40) NOT NULL,
      KEY idx_testimonials_published (published, display_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  ];
  try {
    for (const statement of schema) {
      await candidatePool.query(statement);
    }
    pool = candidatePool;
    activeBackend = "mysql";
    console.log(`[pixaco-db] Connected to MariaDB (${cfg.host}:${cfg.port}/${cfg.database})`);
    return true;
  } catch (err) {
    await candidatePool.end().catch(() => void 0);
    if (process.env.NODE_ENV === "production") {
      throw err;
    }
    console.warn(
      "[pixaco-db] MariaDB unreachable in non-production mode; falling back to local SQLite.",
      err instanceof Error ? err.message : err
    );
    return false;
  }
}
async function initSqlite() {
  const { DatabaseSync } = await import("node:sqlite");
  const dbPath = path.resolve(
    process.cwd(),
    process.env.SQLITE_DB_PATH || path.join("data", "pixaco.db")
  );
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT NOT NULL UNIQUE,
      mode TEXT NOT NULL,
      service_focus TEXT NOT NULL,
      source_route TEXT NOT NULL DEFAULT '/',
      preferred_day TEXT,
      preferred_slot TEXT,
      timezone TEXT,
      channel TEXT,
      name TEXT NOT NULL,
      role TEXT,
      company TEXT,
      email TEXT NOT NULL,
      phone TEXT,
      message TEXT,
      context_summary TEXT,
      context_json TEXT,
      authorized_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'nuevo',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_leads_service ON leads(service_focus);
    CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);

    CREATE TABLE IF NOT EXISTS lead_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      author TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lead_notes_lead_id ON lead_notes(lead_id);

    CREATE TABLE IF NOT EXISTS admin_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS insights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      format TEXT NOT NULL DEFAULT 'articulo',
      service_focus TEXT NOT NULL,
      body TEXT NOT NULL,
      reading_time_minutes INTEGER NOT NULL DEFAULT 3,
      faqs_json TEXT,
      published INTEGER NOT NULL DEFAULT 0,
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_insights_published ON insights(published, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_insights_format ON insights(format);
    CREATE INDEX IF NOT EXISTS idx_insights_service ON insights(service_focus);

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      client_label TEXT,
      service_focus TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'en_progreso',
      challenge TEXT NOT NULL,
      solution TEXT NOT NULL,
      outcome TEXT NOT NULL,
      stack_json TEXT,
      project_url TEXT,
      published INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_projects_published ON projects(published, status, display_order);

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote TEXT NOT NULL,
      impact_metric TEXT,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      company TEXT NOT NULL,
      service_focus TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_testimonials_published ON testimonials(published, display_order);
  `);
  sqliteDb = db;
  activeBackend = "sqlite";
  console.log(`[pixaco-db] Using local SQLite (${dbPath})`);
}
async function initializeDatabase() {
  if (activeBackend !== null) return;
  const mysqlReady = await initMysql();
  if (!mysqlReady) {
    await initSqlite();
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
    id: Number(row.id),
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
    id: Number(row.id),
    leadId: Number(row.lead_id),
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
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error) {
    return error.code === "ER_DUP_ENTRY" || error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.code === "SQLITE_CONSTRAINT_PRIMARYKEY" || error.code === "ERR_SQLITE_ERROR";
  }
  return false;
}
async function createLead(input) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const contextJson = input.context ? JSON.stringify(input.context) : null;
  const roleCol = activeBackend === "mysql" ? "`role`" : "role";
  const insertSql = `
    INSERT INTO leads (
      reference_code, mode, service_focus, source_route,
      preferred_day, preferred_slot, timezone, channel,
      name, ${roleCol}, company, email, phone, message,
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
      let insertedId;
      if (activeBackend === "mysql") {
        const [result] = await pool.execute(insertSql, values);
        insertedId = Number(result.insertId);
      } else {
        const res = sqliteDb.prepare(insertSql).run(...values);
        insertedId = Number(res.lastInsertRowid);
      }
      const created = await getLeadById(insertedId);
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
  await initializeDatabase();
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
  const sql = `
    SELECT l.*,
      (SELECT COUNT(*) FROM lead_notes n WHERE n.lead_id = l.id) AS notes_count
    FROM leads l
    ${whereSql}
    ORDER BY l.created_at DESC
    LIMIT 250
  `;
  if (activeBackend === "mysql") {
    const [rows2] = await pool.execute(sql, params);
    return rows2.map(mapLeadRow);
  }
  const rows = sqliteDb.prepare(sql).all(...params);
  return rows.map(mapLeadRow);
}
async function getLeadById(id) {
  await initializeDatabase();
  let row;
  let noteRows;
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute(
      "SELECT * FROM leads WHERE id = ? LIMIT 1",
      [id]
    );
    row = rows[0];
    if (!row) return null;
    const [notes] = await pool.execute(
      "SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC",
      [id]
    );
    noteRows = notes;
  } else {
    row = sqliteDb.prepare("SELECT * FROM leads WHERE id = ? LIMIT 1").get(id);
    if (!row) return null;
    noteRows = sqliteDb.prepare("SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC").all(id);
  }
  const mapped = mapLeadRow(row);
  mapped.notes = noteRows.map(mapNoteRow);
  mapped.notesCount = mapped.notes.length;
  return mapped;
}
async function updateLeadStatus(id, status) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(
      "UPDATE leads SET status = ?, updated_at = ? WHERE id = ?",
      [status, now, id]
    );
    if (result.affectedRows === 0) return null;
  } else {
    const res = sqliteDb.prepare("UPDATE leads SET status = ?, updated_at = ? WHERE id = ?").run(status, now, id);
    if (res.changes === 0) return null;
  }
  return getLeadById(id);
}
async function addLeadNote(leadId, author, note) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  let noteId;
  if (activeBackend === "mysql") {
    const [leadRows] = await pool.execute(
      "SELECT id FROM leads WHERE id = ? LIMIT 1",
      [leadId]
    );
    if (!leadRows[0]) return null;
    const [result] = await pool.execute(
      "INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)",
      [leadId, author, note, now]
    );
    await pool.execute("UPDATE leads SET updated_at = ? WHERE id = ?", [now, leadId]);
    noteId = Number(result.insertId);
  } else {
    const exists = sqliteDb.prepare("SELECT id FROM leads WHERE id = ? LIMIT 1").get(leadId);
    if (!exists) return null;
    const res = sqliteDb.prepare("INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)").run(leadId, author, note, now);
    sqliteDb.prepare("UPDATE leads SET updated_at = ? WHERE id = ?").run(now, leadId);
    noteId = Number(res.lastInsertRowid);
  }
  return {
    id: noteId,
    leadId,
    author,
    note,
    createdAt: now
  };
}
async function deleteLead(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(
      "DELETE FROM leads WHERE id = ?",
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb.prepare("DELETE FROM leads WHERE id = ?").run(id);
  return res.changes > 0;
}
async function getLeadStats() {
  await initializeDatabase();
  const sql = `
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'nuevo' THEN 1 ELSE 0 END) AS nuevos,
      SUM(CASE WHEN mode = 'schedule' AND status IN ('nuevo', 'en_revision') THEN 1 ELSE 0 END) AS agendados,
      SUM(CASE WHEN context_json IS NOT NULL AND context_json LIKE '%"brief"%' AND context_json NOT LIKE '%"brief":null%' THEN 1 ELSE 0 END) AS con_brief
    FROM leads
  `;
  let row;
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute(sql);
    row = rows[0];
  } else {
    row = sqliteDb.prepare(sql).get();
  }
  return {
    total: Number(row?.total || 0),
    nuevos: Number(row?.nuevos || 0),
    agendados: Number(row?.agendados || 0),
    conBrief: Number(row?.con_brief || 0)
  };
}
async function getAdminPasswordHash() {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute("SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1");
    return rows[0]?.password_hash ?? null;
  }
  const row = sqliteDb.prepare("SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1").get();
  return row?.password_hash ?? null;
}
async function claimAdminPasswordHash(passwordHash) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  try {
    if (activeBackend === "mysql") {
      await pool.execute(
        "INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)",
        [passwordHash, now]
      );
    } else {
      sqliteDb.prepare("INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)").run(passwordHash, now);
    }
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}
var VALID_INSIGHT_FORMATS = ["articulo", "nota"];
var VALID_PROJECT_STATUSES = ["en_progreso", "terminado"];
function parseJsonArray(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function mapInsightRow(row) {
  const rawFaqs = parseJsonArray(row.faqs_json);
  const faqs = rawFaqs.filter(
    (item) => item && typeof item.question === "string" && typeof item.answer === "string" && item.question.trim().length > 0 && item.answer.trim().length > 0
  );
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    format: row.format === "nota" ? "nota" : "articulo",
    serviceFocus: VALID_SERVICE_FOCUSES.includes(row.service_focus) ? row.service_focus : "Evaluaci\xF3n General",
    body: row.body,
    readingTimeMinutes: Math.max(1, Number(row.reading_time_minutes) || 3),
    faqs,
    published: Boolean(Number(row.published)),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function mapProjectRow(row) {
  const rawStack = parseJsonArray(row.stack_json);
  const stack = rawStack.filter(
    (item) => typeof item === "string" && item.trim().length > 0
  );
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    clientLabel: row.client_label,
    serviceFocus: VALID_SERVICE_FOCUSES.includes(row.service_focus) ? row.service_focus : "Desarrollo de Software",
    status: row.status === "terminado" ? "terminado" : "en_progreso",
    challenge: row.challenge,
    solution: row.solution,
    outcome: row.outcome,
    stack,
    projectUrl: row.project_url,
    published: Boolean(Number(row.published)),
    displayOrder: Number(row.display_order) || 0,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function mapTestimonialRow(row) {
  return {
    id: Number(row.id),
    quote: row.quote,
    impactMetric: row.impact_metric,
    authorName: row.author_name,
    authorRole: row.author_role,
    company: row.company,
    serviceFocus: VALID_SERVICE_FOCUSES.includes(row.service_focus) ? row.service_focus : "Desarrollo de Software",
    published: Boolean(Number(row.published)),
    displayOrder: Number(row.display_order) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
async function listInsights(onlyPublished = false) {
  await initializeDatabase();
  const whereSql = onlyPublished ? "WHERE published = 1" : "";
  const orderSql = onlyPublished ? "ORDER BY COALESCE(published_at, created_at) DESC, id DESC" : "ORDER BY updated_at DESC, id DESC";
  const sql = `SELECT * FROM insights ${whereSql} ${orderSql} LIMIT 200`;
  if (activeBackend === "mysql") {
    const [rows2] = await pool.execute(sql);
    return rows2.map(mapInsightRow);
  }
  const rows = sqliteDb.prepare(sql).all();
  return rows.map(mapInsightRow);
}
async function getInsightById(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute(
      "SELECT * FROM insights WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] ? mapInsightRow(rows[0]) : null;
  }
  const row = sqliteDb.prepare("SELECT * FROM insights WHERE id = ? LIMIT 1").get(id);
  return row ? mapInsightRow(row) : null;
}
async function getPublishedInsightBySlug(slug) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute(
      "SELECT * FROM insights WHERE slug = ? AND published = 1 LIMIT 1",
      [slug]
    );
    return rows[0] ? mapInsightRow(rows[0]) : null;
  }
  const row = sqliteDb.prepare("SELECT * FROM insights WHERE slug = ? AND published = 1 LIMIT 1").get(slug);
  return row ? mapInsightRow(row) : null;
}
async function listPublishedInsightSlugs() {
  await initializeDatabase();
  const sql = "SELECT slug, updated_at, published_at FROM insights WHERE published = 1 ORDER BY COALESCE(published_at, created_at) DESC LIMIT 500";
  if (activeBackend === "mysql") {
    const [rows2] = await pool.execute(sql);
    return rows2.map((r) => ({
      slug: r.slug,
      updatedAt: r.updated_at,
      publishedAt: r.published_at
    }));
  }
  const rows = sqliteDb.prepare(sql).all();
  return rows.map((r) => ({
    slug: r.slug,
    updatedAt: r.updated_at,
    publishedAt: r.published_at
  }));
}
async function createInsight(input) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const publishedAt = input.published ? now : null;
  const faqsJson = JSON.stringify(input.faqs);
  const params = [
    input.slug,
    input.title,
    input.summary,
    input.format,
    input.serviceFocus,
    input.body,
    input.readingTimeMinutes,
    faqsJson,
    input.published ? 1 : 0,
    publishedAt,
    now,
    now
  ];
  const sql = `
    INSERT INTO insights (
      slug, title, summary, format, service_focus, body,
      reading_time_minutes, faqs_json, published, published_at,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  let insertedId;
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(sql, params);
    insertedId = Number(result.insertId);
  } else {
    const res = sqliteDb.prepare(sql).run(...params);
    insertedId = Number(res.lastInsertRowid);
  }
  const created = await getInsightById(insertedId);
  if (!created) throw new Error("Failed to load created insight.");
  return created;
}
async function updateInsight(id, input) {
  await initializeDatabase();
  const existing = await getInsightById(id);
  if (!existing) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const publishedAt = input.published ? existing.publishedAt || now : null;
  const faqsJson = JSON.stringify(input.faqs);
  const params = [
    input.slug,
    input.title,
    input.summary,
    input.format,
    input.serviceFocus,
    input.body,
    input.readingTimeMinutes,
    faqsJson,
    input.published ? 1 : 0,
    publishedAt,
    now,
    id
  ];
  const sql = `
    UPDATE insights
    SET slug = ?, title = ?, summary = ?, format = ?, service_focus = ?,
        body = ?, reading_time_minutes = ?, faqs_json = ?, published = ?,
        published_at = ?, updated_at = ?
    WHERE id = ?
  `;
  if (activeBackend === "mysql") {
    await pool.execute(sql, params);
  } else {
    sqliteDb.prepare(sql).run(...params);
  }
  return getInsightById(id);
}
async function deleteInsight(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(
      "DELETE FROM insights WHERE id = ?",
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb.prepare("DELETE FROM insights WHERE id = ?").run(id);
  return res.changes > 0;
}
async function listProjects(onlyPublished = false) {
  await initializeDatabase();
  const whereSql = onlyPublished ? "WHERE published = 1" : "";
  const sql = `SELECT * FROM projects ${whereSql} ORDER BY display_order ASC, id DESC LIMIT 200`;
  if (activeBackend === "mysql") {
    const [rows2] = await pool.execute(sql);
    return rows2.map(mapProjectRow);
  }
  const rows = sqliteDb.prepare(sql).all();
  return rows.map(mapProjectRow);
}
async function getProjectById(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute(
      "SELECT * FROM projects WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] ? mapProjectRow(rows[0]) : null;
  }
  const row = sqliteDb.prepare("SELECT * FROM projects WHERE id = ? LIMIT 1").get(id);
  return row ? mapProjectRow(row) : null;
}
async function createProject(input) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const stackJson = JSON.stringify(input.stack);
  const params = [
    input.slug,
    input.title,
    input.clientLabel,
    input.serviceFocus,
    input.status,
    input.challenge,
    input.solution,
    input.outcome,
    stackJson,
    input.projectUrl,
    input.published ? 1 : 0,
    input.displayOrder,
    input.completedAt,
    now,
    now
  ];
  const sql = `
    INSERT INTO projects (
      slug, title, client_label, service_focus, status,
      challenge, solution, outcome, stack_json, project_url,
      published, display_order, completed_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  let insertedId;
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(sql, params);
    insertedId = Number(result.insertId);
  } else {
    const res = sqliteDb.prepare(sql).run(...params);
    insertedId = Number(res.lastInsertRowid);
  }
  const created = await getProjectById(insertedId);
  if (!created) throw new Error("Failed to load created project.");
  return created;
}
async function updateProject(id, input) {
  await initializeDatabase();
  const existing = await getProjectById(id);
  if (!existing) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const stackJson = JSON.stringify(input.stack);
  const params = [
    input.slug,
    input.title,
    input.clientLabel,
    input.serviceFocus,
    input.status,
    input.challenge,
    input.solution,
    input.outcome,
    stackJson,
    input.projectUrl,
    input.published ? 1 : 0,
    input.displayOrder,
    input.completedAt,
    now,
    id
  ];
  const sql = `
    UPDATE projects
    SET slug = ?, title = ?, client_label = ?, service_focus = ?, status = ?,
        challenge = ?, solution = ?, outcome = ?, stack_json = ?, project_url = ?,
        published = ?, display_order = ?, completed_at = ?, updated_at = ?
    WHERE id = ?
  `;
  if (activeBackend === "mysql") {
    await pool.execute(sql, params);
  } else {
    sqliteDb.prepare(sql).run(...params);
  }
  return getProjectById(id);
}
async function deleteProject(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(
      "DELETE FROM projects WHERE id = ?",
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb.prepare("DELETE FROM projects WHERE id = ?").run(id);
  return res.changes > 0;
}
async function listTestimonials(onlyPublished = false) {
  await initializeDatabase();
  const whereSql = onlyPublished ? "WHERE published = 1" : "";
  const sql = `SELECT * FROM testimonials ${whereSql} ORDER BY display_order ASC, id DESC LIMIT 100`;
  if (activeBackend === "mysql") {
    const [rows2] = await pool.execute(sql);
    return rows2.map(mapTestimonialRow);
  }
  const rows = sqliteDb.prepare(sql).all();
  return rows.map(mapTestimonialRow);
}
async function getTestimonialById(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [rows] = await pool.execute(
      "SELECT * FROM testimonials WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] ? mapTestimonialRow(rows[0]) : null;
  }
  const row = sqliteDb.prepare("SELECT * FROM testimonials WHERE id = ? LIMIT 1").get(id);
  return row ? mapTestimonialRow(row) : null;
}
async function createTestimonial(input) {
  await initializeDatabase();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const params = [
    input.quote,
    input.impactMetric,
    input.authorName,
    input.authorRole,
    input.company,
    input.serviceFocus,
    input.published ? 1 : 0,
    input.displayOrder,
    now,
    now
  ];
  const sql = `
    INSERT INTO testimonials (
      quote, impact_metric, author_name, author_role, company,
      service_focus, published, display_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  let insertedId;
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(sql, params);
    insertedId = Number(result.insertId);
  } else {
    const res = sqliteDb.prepare(sql).run(...params);
    insertedId = Number(res.lastInsertRowid);
  }
  const created = await getTestimonialById(insertedId);
  if (!created) throw new Error("Failed to load created testimonial.");
  return created;
}
async function updateTestimonial(id, input) {
  await initializeDatabase();
  const existing = await getTestimonialById(id);
  if (!existing) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const params = [
    input.quote,
    input.impactMetric,
    input.authorName,
    input.authorRole,
    input.company,
    input.serviceFocus,
    input.published ? 1 : 0,
    input.displayOrder,
    now,
    id
  ];
  const sql = `
    UPDATE testimonials
    SET quote = ?, impact_metric = ?, author_name = ?, author_role = ?, company = ?,
        service_focus = ?, published = ?, display_order = ?, updated_at = ?
    WHERE id = ?
  `;
  if (activeBackend === "mysql") {
    await pool.execute(sql, params);
  } else {
    sqliteDb.prepare(sql).run(...params);
  }
  return getTestimonialById(id);
}
async function deleteTestimonial(id) {
  await initializeDatabase();
  if (activeBackend === "mysql") {
    const [result] = await pool.execute(
      "DELETE FROM testimonials WHERE id = ?",
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb.prepare("DELETE FROM testimonials WHERE id = ?").run(id);
  return res.changes > 0;
}
async function getPublicContent() {
  const [testimonials, insights, projects] = await Promise.all([
    listTestimonials(true),
    listInsights(true),
    listProjects(true)
  ]);
  return { testimonials, insights, projects };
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

// src/seo/seoConfig.ts
var SITE_URL = "https://pixaco.dev";
var SITE_NAME = "Pixaco Software Studio";
var SITE_EMAIL = "ingenieria@pixaco.dev";
var OG_IMAGE_URL = `${SITE_URL}/og-pixaco.jpg`;
function getInsightCanonicalUrl(slug) {
  return `${SITE_URL}/insights/${slug}`;
}
function buildBaseNodes() {
  const organizationNode = {
    "@type": ["Organization", "ProfessionalService"],
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: "Pixaco Software",
    url: SITE_URL,
    email: SITE_EMAIL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/brand/pixaco-isotipo.svg`
    },
    image: OG_IMAGE_URL,
    description: "Firma de ingenier\xEDa de software, desarrollo de productos digitales a medida, consultor\xEDa estrat\xE9gica y capacitaci\xF3n corporativa con sede en Venezuela y operaci\xF3n remota para Latinoam\xE9rica y Espa\xF1a.",
    address: {
      "@type": "PostalAddress",
      addressCountry: "VE"
    },
    areaServed: [
      { "@type": "Country", name: "Venezuela" },
      { "@type": "Country", name: "Espa\xF1a" },
      { "@type": "Country", name: "M\xE9xico" },
      { "@type": "Country", name: "Colombia" },
      { "@type": "Country", name: "Chile" },
      { "@type": "Country", name: "Argentina" },
      { "@type": "Place", name: "Latinoam\xE9rica" }
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "technical sales",
      email: SITE_EMAIL,
      url: `${SITE_URL}/contacto`,
      availableLanguage: ["es-VE", "es-ES", "es"]
    },
    sameAs: [
      "https://www.facebook.com/pixacostudios/",
      "https://www.instagram.com/pixacosoftware/"
    ]
  };
  const websiteNode = {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    inLanguage: "es-VE",
    publisher: { "@id": `${SITE_URL}/#organization` }
  };
  return { organizationNode, websiteNode };
}
function buildInsightStructuredData(insight) {
  const canonicalUrl = getInsightCanonicalUrl(insight.slug);
  const { organizationNode, websiteNode } = buildBaseNodes();
  const datePublished = (insight.publishedAt || insight.createdAt).slice(0, 10);
  const dateModified = insight.updatedAt.slice(0, 10);
  const graph = [
    organizationNode,
    websiteNode,
    {
      "@type": insight.format === "articulo" ? "TechArticle" : "BlogPosting",
      "@id": `${canonicalUrl}#article`,
      mainEntityOfPage: canonicalUrl,
      url: canonicalUrl,
      headline: insight.title,
      description: insight.summary,
      articleSection: insight.serviceFocus,
      inLanguage: "es-VE",
      datePublished,
      dateModified,
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      image: OG_IMAGE_URL
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Inicio",
          item: `${SITE_URL}/`
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Insights T\xE9cnicos",
          item: `${SITE_URL}/insights`
        },
        {
          "@type": "ListItem",
          position: 3,
          name: insight.title,
          item: canonicalUrl
        }
      ]
    }
  ];
  if (insight.faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${canonicalUrl}#faq`,
      mainEntity: insight.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer
        }
      }))
    });
  }
  return {
    "@context": "https://schema.org",
    "@graph": graph
  };
}
function escapeHtmlAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeJsonLdForHtml(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
function renderInsightHeadTagsHtml(insight) {
  const canonicalUrl = getInsightCanonicalUrl(insight.slug);
  const fullTitle = `${insight.title} | Insights Pixaco`;
  const jsonLd = escapeJsonLdForHtml(buildInsightStructuredData(insight));
  return [
    `<title>${escapeHtmlAttr(fullTitle)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(insight.summary)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="icon" type="image/svg+xml" href="/brand/pixaco-isotipo.svg" />`,
    `<link rel="alternate" hreflang="es-VE" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="es-ES" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}" />`,
    `<meta property="og:locale" content="es_VE" />`,
    `<meta property="og:locale:alternate" content="es_ES" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(insight.summary)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(OG_IMAGE_URL)}" />`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(insight.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(fullTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(insight.summary)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(OG_IMAGE_URL)}" />`,
    `<script id="pixaco-jsonld" type="application/ld+json">${jsonLd}</script>`
  ].join("\n    ");
}

// server.ts
var PORT = Number(process.env.PORT) || 3e3;
var IS_PROD = process.env.NODE_ENV === "production";
var app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "128kb" }));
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
function slugifyText(input) {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 140);
}
function parseValidatedSlug(raw, fallbackSource) {
  const base = cleanString(raw, 150) || fallbackSource;
  const normalized = slugifyText(base);
  if (!normalized || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
    return null;
  }
  return normalized;
}
function sanitizeExternalHttpUrl(raw) {
  if (raw === null || raw === void 0 || raw === "") return null;
  if (typeof raw !== "string") return "invalid";
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "invalid";
    }
    return parsed.toString().slice(0, 380);
  } catch {
    return "invalid";
  }
}
function sanitizeFaqItems(raw) {
  if (!Array.isArray(raw)) return [];
  const items = [];
  for (const entry of raw.slice(0, 12)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry;
    const question = cleanString(obj.question, 260);
    const answer = cleanString(obj.answer, 2e3);
    if (question && answer) {
      items.push({ question, answer });
    }
  }
  return items;
}
function sanitizeStackTags(raw) {
  if (typeof raw === "string") {
    return raw.split(",").map((s) => s.trim()).filter((s) => s.length > 0).slice(0, 12).map((s) => s.slice(0, 48));
  }
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => typeof item === "string" && item.trim().length > 0).slice(0, 12).map((item) => item.trim().slice(0, 48));
}
function estimateReadingMinutes(body, explicit) {
  if (typeof explicit === "number" && Number.isFinite(explicit)) {
    return Math.min(60, Math.max(1, Math.round(explicit)));
  }
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(60, Math.max(1, Math.ceil(words / 180)));
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "pixaco-backend" });
});
app.get(
  "/sitemap.xml",
  asyncRoute(async (_req, res) => {
    const baseEntries = [
      { loc: `${SITE_URL}/`, changefreq: "weekly", priority: "1.0", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/desarrollo`, changefreq: "monthly", priority: "0.9", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/ingenieria`, changefreq: "monthly", priority: "0.9", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/consultoria`, changefreq: "monthly", priority: "0.9", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/capacitacion`, changefreq: "monthly", priority: "0.8", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/insights`, changefreq: "weekly", priority: "0.85", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/proyectos`, changefreq: "monthly", priority: "0.85", lastmod: "2026-12-08" },
      { loc: `${SITE_URL}/contacto`, changefreq: "monthly", priority: "0.8", lastmod: "2026-12-08" }
    ];
    const insightSlugs = await listPublishedInsightSlugs();
    const insightEntries = insightSlugs.map((item) => ({
      loc: `${SITE_URL}/insights/${item.slug}`,
      changefreq: "monthly",
      priority: "0.75",
      lastmod: (item.updatedAt || item.publishedAt || "2026-12-08").slice(0, 10)
    }));
    const urlsXml = [...baseEntries, ...insightEntries].map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    ).join("\n");
    res.type("application/xml; charset=utf-8").send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`);
  })
);
app.get(
  "/api/content/public",
  asyncRoute(async (_req, res) => {
    const payload = await getPublicContent();
    res.json(payload);
  })
);
app.get(
  "/api/insights/:slug",
  asyncRoute(async (req, res) => {
    const rawSlug = typeof req.params.slug === "string" ? req.params.slug.trim().toLowerCase() : "";
    if (!rawSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug)) {
      res.status(400).json({ error: "Identificador de art\xEDculo inv\xE1lido." });
      return;
    }
    const insight = await getPublishedInsightBySlug(rawSlug);
    if (!insight) {
      res.status(404).json({ error: "Publicaci\xF3n no encontrada." });
      return;
    }
    res.json({ insight });
  })
);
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
function parseAndValidateInsightBody(body) {
  const title = cleanString(body.title, 200);
  if (!title) return { error: "El t\xEDtulo de la publicaci\xF3n es obligatorio." };
  const slug = parseValidatedSlug(body.slug, title);
  if (!slug) {
    return {
      error: "El slug debe contener solo letras min\xFAsculas, n\xFAmeros y guiones."
    };
  }
  const summary = cleanString(body.summary, 600);
  if (!summary) return { error: "El resumen ejecutivo es obligatorio." };
  const bodyText = cleanString(body.body, 25e3);
  if (!bodyText) return { error: "El contenido t\xE9cnico es obligatorio." };
  const formatRaw = typeof body.format === "string" ? body.format : "articulo";
  if (!VALID_INSIGHT_FORMATS.includes(formatRaw)) {
    return { error: "Formato de publicaci\xF3n inv\xE1lido." };
  }
  const serviceFocusRaw = cleanString(body.serviceFocus, 80);
  if (!serviceFocusRaw || !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw)) {
    return { error: "Vertical asociada inv\xE1lida." };
  }
  const faqs = formatRaw === "articulo" ? sanitizeFaqItems(body.faqs) : [];
  const readingTimeMinutes = estimateReadingMinutes(bodyText, body.readingTimeMinutes);
  const published = body.published === true;
  return {
    data: {
      slug,
      title,
      summary,
      format: formatRaw,
      serviceFocus: serviceFocusRaw,
      body: bodyText,
      readingTimeMinutes,
      faqs,
      published
    }
  };
}
app.get(
  "/api/admin/insights",
  requireAdminAuth,
  asyncRoute(async (_req, res) => {
    const insights = await listInsights(false);
    res.json({ insights });
  })
);
app.post(
  "/api/admin/insights",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const parsed = parseAndValidateInsightBody(req.body || {});
    if ("error" in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const insight = await createInsight(parsed.data);
      res.status(201).json({ insight });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({
          error: "Ya existe otra publicaci\xF3n registrada con ese slug."
        });
        return;
      }
      throw err;
    }
  })
);
app.put(
  "/api/admin/insights/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de publicaci\xF3n inv\xE1lido." });
      return;
    }
    const existing = await getInsightById(id);
    if (!existing) {
      res.status(404).json({ error: "Publicaci\xF3n no encontrada." });
      return;
    }
    const parsed = parseAndValidateInsightBody(req.body || {});
    if ("error" in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const insight = await updateInsight(id, parsed.data);
      res.json({ insight });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({
          error: "Ya existe otra publicaci\xF3n registrada con ese slug."
        });
        return;
      }
      throw err;
    }
  })
);
app.delete(
  "/api/admin/insights/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de publicaci\xF3n inv\xE1lido." });
      return;
    }
    const deleted = await deleteInsight(id);
    if (!deleted) {
      res.status(404).json({ error: "Publicaci\xF3n no encontrada." });
      return;
    }
    res.json({ deleted: true });
  })
);
function parseAndValidateProjectBody(body) {
  const title = cleanString(body.title, 200);
  if (!title) return { error: "El nombre del proyecto o logro es obligatorio." };
  const slug = parseValidatedSlug(body.slug, title);
  if (!slug) {
    return {
      error: "El slug debe contener solo letras min\xFAsculas, n\xFAmeros y guiones."
    };
  }
  const serviceFocusRaw = cleanString(body.serviceFocus, 80);
  if (!serviceFocusRaw || !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw)) {
    return { error: "Vertical asociada inv\xE1lida." };
  }
  const statusRaw = typeof body.status === "string" ? body.status : "en_progreso";
  if (!VALID_PROJECT_STATUSES.includes(statusRaw)) {
    return { error: "Estado del proyecto inv\xE1lido." };
  }
  const challenge = cleanString(body.challenge, 1500);
  if (!challenge) return { error: "Describe el desaf\xEDo o contexto t\xE9cnico." };
  const solution = cleanString(body.solution, 2e3);
  if (!solution) return { error: "Describe la soluci\xF3n o arquitectura aplicada." };
  const outcome = cleanString(body.outcome, 1200);
  if (!outcome) return { error: "Describe el logro o resultado esperado." };
  const projectUrl = sanitizeExternalHttpUrl(body.projectUrl);
  if (projectUrl === "invalid") {
    return {
      error: "El enlace p\xFAblico del proyecto debe ser una URL http:// o https:// v\xE1lida."
    };
  }
  const displayOrder = typeof body.displayOrder === "number" && Number.isFinite(body.displayOrder) ? Math.max(-999, Math.min(9999, Math.round(body.displayOrder))) : 0;
  return {
    data: {
      slug,
      title,
      clientLabel: cleanString(body.clientLabel, 140),
      serviceFocus: serviceFocusRaw,
      status: statusRaw,
      challenge,
      solution,
      outcome,
      stack: sanitizeStackTags(body.stack),
      projectUrl,
      published: body.published === true,
      displayOrder,
      completedAt: statusRaw === "terminado" ? cleanString(body.completedAt, 40) : null
    }
  };
}
app.get(
  "/api/admin/projects",
  requireAdminAuth,
  asyncRoute(async (_req, res) => {
    const projects = await listProjects(false);
    res.json({ projects });
  })
);
app.post(
  "/api/admin/projects",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const parsed = parseAndValidateProjectBody(req.body || {});
    if ("error" in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const project = await createProject(parsed.data);
      res.status(201).json({ project });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({ error: "Ya existe un proyecto con ese slug." });
        return;
      }
      throw err;
    }
  })
);
app.put(
  "/api/admin/projects/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de proyecto inv\xE1lido." });
      return;
    }
    const existing = await getProjectById(id);
    if (!existing) {
      res.status(404).json({ error: "Proyecto no encontrado." });
      return;
    }
    const parsed = parseAndValidateProjectBody(req.body || {});
    if ("error" in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const project = await updateProject(id, parsed.data);
      res.json({ project });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        res.status(409).json({ error: "Ya existe un proyecto con ese slug." });
        return;
      }
      throw err;
    }
  })
);
app.delete(
  "/api/admin/projects/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de proyecto inv\xE1lido." });
      return;
    }
    const deleted = await deleteProject(id);
    if (!deleted) {
      res.status(404).json({ error: "Proyecto no encontrado." });
      return;
    }
    res.json({ deleted: true });
  })
);
function parseAndValidateTestimonialBody(body) {
  const quote = cleanString(body.quote, 1200);
  if (!quote) return { error: "La cita o testimonio del cliente es obligatoria." };
  const authorName = cleanString(body.authorName, 120);
  if (!authorName) return { error: "El nombre del cliente o contacto es obligatorio." };
  const authorRole = cleanString(body.authorRole, 120);
  if (!authorRole) return { error: "El cargo del contacto es obligatorio." };
  const company = cleanString(body.company, 150);
  if (!company) return { error: "La organizaci\xF3n o empresa es obligatoria." };
  const serviceFocusRaw = cleanString(body.serviceFocus, 80);
  if (!serviceFocusRaw || !VALID_SERVICE_FOCUSES.includes(serviceFocusRaw)) {
    return { error: "Vertical asociada inv\xE1lida." };
  }
  const displayOrder = typeof body.displayOrder === "number" && Number.isFinite(body.displayOrder) ? Math.max(-999, Math.min(9999, Math.round(body.displayOrder))) : 0;
  return {
    data: {
      quote,
      impactMetric: cleanString(body.impactMetric, 150),
      authorName,
      authorRole,
      company,
      serviceFocus: serviceFocusRaw,
      published: body.published === true,
      displayOrder
    }
  };
}
app.get(
  "/api/admin/testimonials",
  requireAdminAuth,
  asyncRoute(async (_req, res) => {
    const testimonials = await listTestimonials(false);
    res.json({ testimonials });
  })
);
app.post(
  "/api/admin/testimonials",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const parsed = parseAndValidateTestimonialBody(
      req.body || {}
    );
    if ("error" in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const testimonial = await createTestimonial(parsed.data);
    res.status(201).json({ testimonial });
  })
);
app.put(
  "/api/admin/testimonials/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de testimonio inv\xE1lido." });
      return;
    }
    const existing = await getTestimonialById(id);
    if (!existing) {
      res.status(404).json({ error: "Testimonio no encontrado." });
      return;
    }
    const parsed = parseAndValidateTestimonialBody(
      req.body || {}
    );
    if ("error" in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const testimonial = await updateTestimonial(id, parsed.data);
    res.json({ testimonial });
  })
);
app.delete(
  "/api/admin/testimonials/:id",
  requireAdminAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Identificador de testimonio inv\xE1lido." });
      return;
    }
    const deleted = await deleteTestimonial(id);
    if (!deleted) {
      res.status(404).json({ error: "Testimonio no encontrado." });
      return;
    }
    res.json({ deleted: true });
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
    const distDir = path2.resolve(process.cwd(), "dist");
    app.use(express.static(distDir, { index: false }));
    app.get("*", async (req, res) => {
      const insightMatch = req.path.match(/^\/insights\/([a-z0-9-]+)\/?$/i);
      if (insightMatch) {
        const slug = insightMatch[1].toLowerCase();
        try {
          const insight = await getPublishedInsightBySlug(slug);
          const baseHtmlPath = fs2.existsSync(path2.join(distDir, "insights", "index.html")) ? path2.join(distDir, "insights", "index.html") : path2.join(distDir, "index.html");
          if (insight && fs2.existsSync(baseHtmlPath)) {
            const template = fs2.readFileSync(baseHtmlPath, "utf-8");
            const injected = template.replace(
              /<!--seo-head-start-->[\s\S]*?<!--seo-head-end-->/,
              `<!--seo-head-start-->
    ${renderInsightHeadTagsHtml(insight)}
    <!--seo-head-end-->`
            );
            res.type("text/html; charset=utf-8").send(injected);
            return;
          }
        } catch (err) {
          console.error("[pixaco-server] Insight SEO head injection failed:", err);
        }
      }
      const requestPath = (req.path || "/").replace(/^\/+|\/+$/g, "");
      const candidate = requestPath ? path2.resolve(distDir, requestPath, "index.html") : path2.resolve(distDir, "index.html");
      if (candidate.startsWith(distDir + path2.sep) && fs2.existsSync(candidate) && fs2.statSync(candidate).isFile()) {
        res.sendFile(candidate);
        return;
      }
      res.sendFile(path2.resolve(distDir, "index.html"));
    });
  }
  const host = process.env.HOST || "0.0.0.0";
  httpServer.listen(PORT, host, () => {
    console.log(`[pixaco-server] Listening on http://${host}:${PORT} (${IS_PROD ? "production" : "development"})`);
  });
}
startServer().catch((err) => {
  console.error("[pixaco-server] Failed to start:", err);
  process.exit(1);
});
