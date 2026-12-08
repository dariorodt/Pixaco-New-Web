import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import {
  createPool,
  type Pool,
  type ResultSetHeader,
  type RowDataPacket,
} from 'mysql2/promise';
import type {
  FaqItem,
  InsightFormat,
  InsightRecord,
  LeadNoteRecord,
  LeadRecord,
  LeadStats,
  LeadStatus,
  LeadStructuredContext,
  ProjectRecord,
  ProjectStatus,
  PublicContentPayload,
  ServiceFocus,
  TestimonialRecord,
} from '../types.ts';

export let pool: Pool = undefined as unknown as Pool;
let sqliteDb: DatabaseSync | null = null;
let activeBackend: 'mysql' | 'sqlite' | null = null;

function getMysqlConfig(): {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
} | null {
  const host = process.env.MYSQL_HOST?.trim();
  const database = process.env.MYSQL_DATABASE?.trim();
  const user = process.env.MYSQL_USER?.trim();

  if (!host || !database || !user) {
    return null;
  }

  const port = Number(process.env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('MYSQL_PORT must be a valid TCP port.');
  }

  return {
    host,
    port,
    database,
    user,
    password: process.env.MYSQL_PASSWORD || '',
  };
}

async function initMysql(): Promise<boolean> {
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
    charset: 'utf8mb4',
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ];

  try {
    for (const statement of schema) {
      await candidatePool.query(statement);
    }
    pool = candidatePool;
    activeBackend = 'mysql';
    console.log(`[pixaco-db] Connected to MariaDB (${cfg.host}:${cfg.port}/${cfg.database})`);
    return true;
  } catch (err) {
    await candidatePool.end().catch(() => undefined);
    if (process.env.NODE_ENV === 'production') {
      throw err;
    }
    console.warn(
      '[pixaco-db] MariaDB unreachable in non-production mode; falling back to local SQLite.',
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

async function initSqlite(): Promise<void> {
  const { DatabaseSync } = await import('node:sqlite');
  const dbPath = path.resolve(
    process.cwd(),
    process.env.SQLITE_DB_PATH || path.join('data', 'pixaco.db')
  );
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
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
  activeBackend = 'sqlite';
  console.log(`[pixaco-db] Using local SQLite (${dbPath})`);
}

export async function initializeDatabase(): Promise<void> {
  if (activeBackend !== null) return;
  const mysqlReady = await initMysql();
  if (!mysqlReady) {
    await initSqlite();
  }
}

export async function closeDatabase(): Promise<void> {
  if (activeBackend === 'mysql' && pool) {
    await pool.end();
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  activeBackend = null;
}

export function isMysqlActive(): boolean {
  return activeBackend === 'mysql';
}

export const VALID_LEAD_STATUSES: LeadStatus[] = [
  'nuevo',
  'en_revision',
  'agendado',
  'propuesta',
  'cerrado',
  'descartado',
];

export const VALID_SERVICE_FOCUSES: ServiceFocus[] = [
  'Desarrollo de Software',
  'Ingeniería Empresarial',
  'Consultoría Tecnológica',
  'Capacitación Corporativa',
  'Evaluación General',
];

interface RawLeadRow extends RowDataPacket {
  id: number;
  reference_code: string;
  mode: string;
  service_focus: string;
  source_route: string;
  preferred_day: string | null;
  preferred_slot: string | null;
  timezone: string | null;
  channel: string | null;
  name: string;
  role: string | null;
  company: string | null;
  email: string;
  phone: string | null;
  message: string | null;
  context_summary: string | null;
  context_json: string | null;
  authorized_at: string;
  status: string;
  created_at: string;
  updated_at: string;
  notes_count?: number | string;
}

interface RawNoteRow extends RowDataPacket {
  id: number;
  lead_id: number;
  author: string;
  note: string;
  created_at: string;
}

function parseContextJson(raw: string | null): LeadStructuredContext | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LeadStructuredContext;
  } catch {
    return null;
  }
}

function mapLeadRow(row: RawLeadRow): LeadRecord {
  return {
    id: Number(row.id),
    referenceCode: row.reference_code,
    mode: row.mode === 'contact' ? 'contact' : 'schedule',
    serviceFocus: row.service_focus as ServiceFocus,
    sourceRoute: row.source_route,
    preferredDay: row.preferred_day,
    preferredSlot: row.preferred_slot,
    timezone: row.timezone,
    channel:
      row.channel === 'meet' || row.channel === 'phone' || row.channel === 'whatsapp'
        ? row.channel
        : null,
    name: row.name,
    role: row.role,
    company: row.company,
    email: row.email,
    phone: row.phone,
    message: row.message,
    contextSummary: row.context_summary,
    context: parseContextJson(row.context_json),
    authorizedAt: row.authorized_at,
    status: VALID_LEAD_STATUSES.includes(row.status as LeadStatus)
      ? (row.status as LeadStatus)
      : 'nuevo',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    notesCount:
      row.notes_count === undefined ? undefined : Number(row.notes_count),
  };
}

function mapNoteRow(row: RawNoteRow): LeadNoteRecord {
  return {
    id: Number(row.id),
    leadId: Number(row.lead_id),
    author: row.author,
    note: row.note,
    createdAt: row.created_at,
  };
}

function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  return `PX-${year}-${crypto.randomInt(1000, 9999)}`;
}

function isDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ('code' in error) {
    return (
      error.code === 'ER_DUP_ENTRY' ||
      error.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
      error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY' ||
      error.code === 'ERR_SQLITE_ERROR'
    );
  }
  return false;
}

export interface CreateLeadInput {
  mode: 'schedule' | 'contact';
  serviceFocus: ServiceFocus;
  sourceRoute: string;
  preferredDay: string | null;
  preferredSlot: string | null;
  timezone: string | null;
  channel: 'meet' | 'phone' | 'whatsapp' | null;
  name: string;
  role: string | null;
  company: string | null;
  email: string;
  phone: string | null;
  message: string | null;
  contextSummary: string | null;
  context: LeadStructuredContext | null;
  authorizedAt: string;
}

export async function createLead(input: CreateLeadInput): Promise<LeadRecord> {
  await initializeDatabase();
  const now = new Date().toISOString();
  const contextJson = input.context ? JSON.stringify(input.context) : null;
  const roleCol = activeBackend === 'mysql' ? '`role`' : 'role';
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
  const values: (string | null)[] = [
    '',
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
    now,
  ];

  for (let attempt = 0; attempt < 6; attempt++) {
    const referenceCode = generateReferenceCode();
    values[0] = referenceCode;
    try {
      let insertedId: number;
      if (activeBackend === 'mysql') {
        const [result] = await pool.execute<ResultSetHeader>(insertSql, values);
        insertedId = Number(result.insertId);
      } else {
        const res = sqliteDb!.prepare(insertSql).run(...values);
        insertedId = Number(res.lastInsertRowid);
      }
      const created = await getLeadById(insertedId);
      if (!created) {
        throw new Error('Failed to load newly created lead.');
      }
      return created;
    } catch (error) {
      if (isDuplicateKeyError(error)) continue;
      throw error;
    }
  }

  throw new Error('Failed to generate a unique lead reference code.');
}

function escapeLikePattern(term: string): string {
  return term.replace(/[!%_]/g, '!$&');
}

export async function listLeads(filters?: {
  status?: string;
  serviceFocus?: string;
  search?: string;
}): Promise<LeadRecord[]> {
  await initializeDatabase();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.status && filters.status !== 'todos') {
    if (VALID_LEAD_STATUSES.includes(filters.status as LeadStatus)) {
      clauses.push('l.status = ?');
      params.push(filters.status);
    }
  }

  if (filters?.serviceFocus && filters.serviceFocus !== 'todos') {
    if (VALID_SERVICE_FOCUSES.includes(filters.serviceFocus as ServiceFocus)) {
      clauses.push('l.service_focus = ?');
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

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `
    SELECT l.*,
      (SELECT COUNT(*) FROM lead_notes n WHERE n.lead_id = l.id) AS notes_count
    FROM leads l
    ${whereSql}
    ORDER BY l.created_at DESC
    LIMIT 250
  `;

  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawLeadRow[]>(sql, params);
    return rows.map(mapLeadRow);
  }

  const rows = sqliteDb!.prepare(sql).all(...params) as unknown as RawLeadRow[];
  return rows.map(mapLeadRow);
}

export async function getLeadById(id: number): Promise<LeadRecord | null> {
  await initializeDatabase();
  let row: RawLeadRow | undefined;
  let noteRows: RawNoteRow[];

  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawLeadRow[]>(
      'SELECT * FROM leads WHERE id = ? LIMIT 1',
      [id]
    );
    row = rows[0];
    if (!row) return null;

    const [notes] = await pool.execute<RawNoteRow[]>(
      'SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC',
      [id]
    );
    noteRows = notes;
  } else {
    row = sqliteDb!
      .prepare('SELECT * FROM leads WHERE id = ? LIMIT 1')
      .get(id) as unknown as RawLeadRow | undefined;
    if (!row) return null;

    noteRows = sqliteDb!
      .prepare('SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC')
      .all(id) as unknown as RawNoteRow[];
  }

  const mapped = mapLeadRow(row);
  mapped.notes = noteRows.map(mapNoteRow);
  mapped.notesCount = mapped.notes.length;
  return mapped;
}

export async function updateLeadStatus(
  id: number,
  status: LeadStatus
): Promise<LeadRecord | null> {
  await initializeDatabase();
  const now = new Date().toISOString();

  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE leads SET status = ?, updated_at = ? WHERE id = ?',
      [status, now, id]
    );
    if (result.affectedRows === 0) return null;
  } else {
    const res = sqliteDb!
      .prepare('UPDATE leads SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, id);
    if (res.changes === 0) return null;
  }

  return getLeadById(id);
}

export async function addLeadNote(
  leadId: number,
  author: string,
  note: string
): Promise<LeadNoteRecord | null> {
  await initializeDatabase();
  const now = new Date().toISOString();
  let noteId: number;

  if (activeBackend === 'mysql') {
    const [leadRows] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM leads WHERE id = ? LIMIT 1',
      [leadId]
    );
    if (!leadRows[0]) return null;

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)',
      [leadId, author, note, now]
    );
    await pool.execute('UPDATE leads SET updated_at = ? WHERE id = ?', [now, leadId]);
    noteId = Number(result.insertId);
  } else {
    const exists = sqliteDb!
      .prepare('SELECT id FROM leads WHERE id = ? LIMIT 1')
      .get(leadId);
    if (!exists) return null;

    const res = sqliteDb!
      .prepare('INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)')
      .run(leadId, author, note, now);
    sqliteDb!
      .prepare('UPDATE leads SET updated_at = ? WHERE id = ?')
      .run(now, leadId);
    noteId = Number(res.lastInsertRowid);
  }

  return {
    id: noteId,
    leadId,
    author,
    note,
    createdAt: now,
  };
}

export async function deleteLead(id: number): Promise<boolean> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM leads WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  const res = sqliteDb!.prepare('DELETE FROM leads WHERE id = ?').run(id);
  return res.changes > 0;
}

export async function getLeadStats(): Promise<LeadStats> {
  await initializeDatabase();
  const sql = `
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'nuevo' THEN 1 ELSE 0 END) AS nuevos,
      SUM(CASE WHEN mode = 'schedule' AND status IN ('nuevo', 'en_revision') THEN 1 ELSE 0 END) AS agendados,
      SUM(CASE WHEN context_json IS NOT NULL AND context_json LIKE '%"brief"%' AND context_json NOT LIKE '%"brief":null%' THEN 1 ELSE 0 END) AS con_brief
    FROM leads
  `;

  let row:
    | {
        total: number | string | null;
        nuevos: number | string | null;
        agendados: number | string | null;
        con_brief: number | string | null;
      }
    | undefined;

  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<
      (RowDataPacket & {
        total: number | string;
        nuevos: number | string | null;
        agendados: number | string | null;
        con_brief: number | string | null;
      })[]
    >(sql);
    row = rows[0];
  } else {
    row = sqliteDb!.prepare(sql).get() as unknown as typeof row;
  }

  return {
    total: Number(row?.total || 0),
    nuevos: Number(row?.nuevos || 0),
    agendados: Number(row?.agendados || 0),
    conBrief: Number(row?.con_brief || 0),
  };
}

export async function getAdminPasswordHash(): Promise<string | null> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<
      (RowDataPacket & { password_hash: string })[]
    >('SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1');
    return rows[0]?.password_hash ?? null;
  }

  const row = sqliteDb!
    .prepare('SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1')
    .get() as unknown as { password_hash: string } | undefined;
  return row?.password_hash ?? null;
}

export async function claimAdminPasswordHash(
  passwordHash: string
): Promise<boolean> {
  await initializeDatabase();
  const now = new Date().toISOString();
  try {
    if (activeBackend === 'mysql') {
      await pool.execute(
        'INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)',
        [passwordHash, now]
      );
    } else {
      sqliteDb!
        .prepare('INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)')
        .run(passwordHash, now);
    }
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}

export const VALID_INSIGHT_FORMATS: InsightFormat[] = ['articulo', 'nota'];
export const VALID_PROJECT_STATUSES: ProjectStatus[] = ['en_progreso', 'terminado'];

export { isDuplicateKeyError };

interface RawInsightRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  summary: string;
  format: string;
  service_focus: string;
  body: string;
  reading_time_minutes: number | string;
  faqs_json: string | null;
  published: number | boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawProjectRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  client_label: string | null;
  service_focus: string;
  status: string;
  challenge: string;
  solution: string;
  outcome: string;
  stack_json: string | null;
  project_url: string | null;
  published: number | boolean;
  display_order: number | string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawTestimonialRow extends RowDataPacket {
  id: number;
  quote: string;
  impact_metric: string | null;
  author_name: string;
  author_role: string;
  company: string;
  service_focus: string;
  published: number | boolean;
  display_order: number | string;
  created_at: string;
  updated_at: string;
}

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function mapInsightRow(row: RawInsightRow): InsightRecord {
  const rawFaqs = parseJsonArray<FaqItem>(row.faqs_json);
  const faqs = rawFaqs.filter(
    (item) =>
      item &&
      typeof item.question === 'string' &&
      typeof item.answer === 'string' &&
      item.question.trim().length > 0 &&
      item.answer.trim().length > 0
  );

  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    format: row.format === 'nota' ? 'nota' : 'articulo',
    serviceFocus: VALID_SERVICE_FOCUSES.includes(row.service_focus as ServiceFocus)
      ? (row.service_focus as ServiceFocus)
      : 'Evaluación General',
    body: row.body,
    readingTimeMinutes: Math.max(1, Number(row.reading_time_minutes) || 3),
    faqs,
    published: Boolean(Number(row.published)),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProjectRow(row: RawProjectRow): ProjectRecord {
  const rawStack = parseJsonArray<string>(row.stack_json);
  const stack = rawStack.filter(
    (item): item is string => typeof item === 'string' && item.trim().length > 0
  );

  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    clientLabel: row.client_label,
    serviceFocus: VALID_SERVICE_FOCUSES.includes(row.service_focus as ServiceFocus)
      ? (row.service_focus as ServiceFocus)
      : 'Desarrollo de Software',
    status: row.status === 'terminado' ? 'terminado' : 'en_progreso',
    challenge: row.challenge,
    solution: row.solution,
    outcome: row.outcome,
    stack,
    projectUrl: row.project_url,
    published: Boolean(Number(row.published)),
    displayOrder: Number(row.display_order) || 0,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTestimonialRow(row: RawTestimonialRow): TestimonialRecord {
  return {
    id: Number(row.id),
    quote: row.quote,
    impactMetric: row.impact_metric,
    authorName: row.author_name,
    authorRole: row.author_role,
    company: row.company,
    serviceFocus: VALID_SERVICE_FOCUSES.includes(row.service_focus as ServiceFocus)
      ? (row.service_focus as ServiceFocus)
      : 'Desarrollo de Software',
    published: Boolean(Number(row.published)),
    displayOrder: Number(row.display_order) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface UpsertInsightInput {
  slug: string;
  title: string;
  summary: string;
  format: InsightFormat;
  serviceFocus: ServiceFocus;
  body: string;
  readingTimeMinutes: number;
  faqs: FaqItem[];
  published: boolean;
}

export async function listInsights(onlyPublished = false): Promise<InsightRecord[]> {
  await initializeDatabase();
  const whereSql = onlyPublished ? 'WHERE published = 1' : '';
  const orderSql = onlyPublished
    ? 'ORDER BY COALESCE(published_at, created_at) DESC, id DESC'
    : 'ORDER BY updated_at DESC, id DESC';
  const sql = `SELECT * FROM insights ${whereSql} ${orderSql} LIMIT 200`;

  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawInsightRow[]>(sql);
    return rows.map(mapInsightRow);
  }
  const rows = sqliteDb!.prepare(sql).all() as unknown as RawInsightRow[];
  return rows.map(mapInsightRow);
}

export async function getInsightById(id: number): Promise<InsightRecord | null> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawInsightRow[]>(
      'SELECT * FROM insights WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] ? mapInsightRow(rows[0]) : null;
  }
  const row = sqliteDb!
    .prepare('SELECT * FROM insights WHERE id = ? LIMIT 1')
    .get(id) as unknown as RawInsightRow | undefined;
  return row ? mapInsightRow(row) : null;
}

export async function getPublishedInsightBySlug(
  slug: string
): Promise<InsightRecord | null> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawInsightRow[]>(
      'SELECT * FROM insights WHERE slug = ? AND published = 1 LIMIT 1',
      [slug]
    );
    return rows[0] ? mapInsightRow(rows[0]) : null;
  }
  const row = sqliteDb!
    .prepare('SELECT * FROM insights WHERE slug = ? AND published = 1 LIMIT 1')
    .get(slug) as unknown as RawInsightRow | undefined;
  return row ? mapInsightRow(row) : null;
}

export async function listPublishedInsightSlugs(): Promise<
  { slug: string; updatedAt: string; publishedAt: string | null }[]
> {
  await initializeDatabase();
  const sql =
    'SELECT slug, updated_at, published_at FROM insights WHERE published = 1 ORDER BY COALESCE(published_at, created_at) DESC LIMIT 500';
  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<
      (RowDataPacket & { slug: string; updated_at: string; published_at: string | null })[]
    >(sql);
    return rows.map((r) => ({
      slug: r.slug,
      updatedAt: r.updated_at,
      publishedAt: r.published_at,
    }));
  }
  const rows = sqliteDb!.prepare(sql).all() as unknown as {
    slug: string;
    updated_at: string;
    published_at: string | null;
  }[];
  return rows.map((r) => ({
    slug: r.slug,
    updatedAt: r.updated_at,
    publishedAt: r.published_at,
  }));
}

export async function createInsight(input: UpsertInsightInput): Promise<InsightRecord> {
  await initializeDatabase();
  const now = new Date().toISOString();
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
    now,
  ];
  const sql = `
    INSERT INTO insights (
      slug, title, summary, format, service_focus, body,
      reading_time_minutes, faqs_json, published, published_at,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  let insertedId: number;
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(sql, params);
    insertedId = Number(result.insertId);
  } else {
    const res = sqliteDb!.prepare(sql).run(...params);
    insertedId = Number(res.lastInsertRowid);
  }
  const created = await getInsightById(insertedId);
  if (!created) throw new Error('Failed to load created insight.');
  return created;
}

export async function updateInsight(
  id: number,
  input: UpsertInsightInput
): Promise<InsightRecord | null> {
  await initializeDatabase();
  const existing = await getInsightById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const publishedAt = input.published
    ? existing.publishedAt || now
    : null;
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
    id,
  ];
  const sql = `
    UPDATE insights
    SET slug = ?, title = ?, summary = ?, format = ?, service_focus = ?,
        body = ?, reading_time_minutes = ?, faqs_json = ?, published = ?,
        published_at = ?, updated_at = ?
    WHERE id = ?
  `;

  if (activeBackend === 'mysql') {
    await pool.execute<ResultSetHeader>(sql, params);
  } else {
    sqliteDb!.prepare(sql).run(...params);
  }
  return getInsightById(id);
}

export async function deleteInsight(id: number): Promise<boolean> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM insights WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb!.prepare('DELETE FROM insights WHERE id = ?').run(id);
  return res.changes > 0;
}

export interface UpsertProjectInput {
  slug: string;
  title: string;
  clientLabel: string | null;
  serviceFocus: ServiceFocus;
  status: ProjectStatus;
  challenge: string;
  solution: string;
  outcome: string;
  stack: string[];
  projectUrl: string | null;
  published: boolean;
  displayOrder: number;
  completedAt: string | null;
}

export async function listProjects(onlyPublished = false): Promise<ProjectRecord[]> {
  await initializeDatabase();
  const whereSql = onlyPublished ? 'WHERE published = 1' : '';
  const sql = `SELECT * FROM projects ${whereSql} ORDER BY display_order ASC, id DESC LIMIT 200`;

  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawProjectRow[]>(sql);
    return rows.map(mapProjectRow);
  }
  const rows = sqliteDb!.prepare(sql).all() as unknown as RawProjectRow[];
  return rows.map(mapProjectRow);
}

export async function getProjectById(id: number): Promise<ProjectRecord | null> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawProjectRow[]>(
      'SELECT * FROM projects WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] ? mapProjectRow(rows[0]) : null;
  }
  const row = sqliteDb!
    .prepare('SELECT * FROM projects WHERE id = ? LIMIT 1')
    .get(id) as unknown as RawProjectRow | undefined;
  return row ? mapProjectRow(row) : null;
}

export async function createProject(input: UpsertProjectInput): Promise<ProjectRecord> {
  await initializeDatabase();
  const now = new Date().toISOString();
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
    now,
  ];
  const sql = `
    INSERT INTO projects (
      slug, title, client_label, service_focus, status,
      challenge, solution, outcome, stack_json, project_url,
      published, display_order, completed_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  let insertedId: number;
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(sql, params);
    insertedId = Number(result.insertId);
  } else {
    const res = sqliteDb!.prepare(sql).run(...params);
    insertedId = Number(res.lastInsertRowid);
  }
  const created = await getProjectById(insertedId);
  if (!created) throw new Error('Failed to load created project.');
  return created;
}

export async function updateProject(
  id: number,
  input: UpsertProjectInput
): Promise<ProjectRecord | null> {
  await initializeDatabase();
  const existing = await getProjectById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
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
    id,
  ];
  const sql = `
    UPDATE projects
    SET slug = ?, title = ?, client_label = ?, service_focus = ?, status = ?,
        challenge = ?, solution = ?, outcome = ?, stack_json = ?, project_url = ?,
        published = ?, display_order = ?, completed_at = ?, updated_at = ?
    WHERE id = ?
  `;

  if (activeBackend === 'mysql') {
    await pool.execute<ResultSetHeader>(sql, params);
  } else {
    sqliteDb!.prepare(sql).run(...params);
  }
  return getProjectById(id);
}

export async function deleteProject(id: number): Promise<boolean> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM projects WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb!.prepare('DELETE FROM projects WHERE id = ?').run(id);
  return res.changes > 0;
}

export interface UpsertTestimonialInput {
  quote: string;
  impactMetric: string | null;
  authorName: string;
  authorRole: string;
  company: string;
  serviceFocus: ServiceFocus;
  published: boolean;
  displayOrder: number;
}

export async function listTestimonials(
  onlyPublished = false
): Promise<TestimonialRecord[]> {
  await initializeDatabase();
  const whereSql = onlyPublished ? 'WHERE published = 1' : '';
  const sql = `SELECT * FROM testimonials ${whereSql} ORDER BY display_order ASC, id DESC LIMIT 100`;

  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawTestimonialRow[]>(sql);
    return rows.map(mapTestimonialRow);
  }
  const rows = sqliteDb!.prepare(sql).all() as unknown as RawTestimonialRow[];
  return rows.map(mapTestimonialRow);
}

export async function getTestimonialById(
  id: number
): Promise<TestimonialRecord | null> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [rows] = await pool.execute<RawTestimonialRow[]>(
      'SELECT * FROM testimonials WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] ? mapTestimonialRow(rows[0]) : null;
  }
  const row = sqliteDb!
    .prepare('SELECT * FROM testimonials WHERE id = ? LIMIT 1')
    .get(id) as unknown as RawTestimonialRow | undefined;
  return row ? mapTestimonialRow(row) : null;
}

export async function createTestimonial(
  input: UpsertTestimonialInput
): Promise<TestimonialRecord> {
  await initializeDatabase();
  const now = new Date().toISOString();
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
    now,
  ];
  const sql = `
    INSERT INTO testimonials (
      quote, impact_metric, author_name, author_role, company,
      service_focus, published, display_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  let insertedId: number;
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(sql, params);
    insertedId = Number(result.insertId);
  } else {
    const res = sqliteDb!.prepare(sql).run(...params);
    insertedId = Number(res.lastInsertRowid);
  }
  const created = await getTestimonialById(insertedId);
  if (!created) throw new Error('Failed to load created testimonial.');
  return created;
}

export async function updateTestimonial(
  id: number,
  input: UpsertTestimonialInput
): Promise<TestimonialRecord | null> {
  await initializeDatabase();
  const existing = await getTestimonialById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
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
    id,
  ];
  const sql = `
    UPDATE testimonials
    SET quote = ?, impact_metric = ?, author_name = ?, author_role = ?, company = ?,
        service_focus = ?, published = ?, display_order = ?, updated_at = ?
    WHERE id = ?
  `;

  if (activeBackend === 'mysql') {
    await pool.execute<ResultSetHeader>(sql, params);
  } else {
    sqliteDb!.prepare(sql).run(...params);
  }
  return getTestimonialById(id);
}

export async function deleteTestimonial(id: number): Promise<boolean> {
  await initializeDatabase();
  if (activeBackend === 'mysql') {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM testimonials WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
  const res = sqliteDb!.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
  return res.changes > 0;
}

export async function getPublicContent(): Promise<PublicContentPayload> {
  const [testimonials, insights, projects] = await Promise.all([
    listTestimonials(true),
    listInsights(true),
    listProjects(true),
  ]);
  return { testimonials, insights, projects };
}
