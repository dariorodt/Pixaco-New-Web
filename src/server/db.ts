import crypto from 'node:crypto';
import {
  createPool,
  type ResultSetHeader,
  type RowDataPacket,
} from 'mysql2/promise';
import type {
  LeadNoteRecord,
  LeadRecord,
  LeadStats,
  LeadStatus,
  LeadStructuredContext,
  ServiceFocus,
} from '../types.ts';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const mysqlPort = Number(process.env.MYSQL_PORT || 3306);
if (!Number.isInteger(mysqlPort) || mysqlPort < 1 || mysqlPort > 65535) {
  throw new Error('MYSQL_PORT must be a valid TCP port.');
}

export const pool = createPool({
  host: requiredEnv('MYSQL_HOST'),
  port: mysqlPort,
  database: requiredEnv('MYSQL_DATABASE'),
  user: requiredEnv('MYSQL_USER'),
  password: process.env.MYSQL_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  charset: 'utf8mb4',
});

export async function initializeDatabase(): Promise<void> {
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
  ];

  for (const statement of schema) {
    await pool.query(statement);
  }
}

export async function closeDatabase(): Promise<void> {
  await pool.end();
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
    id: row.id,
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
    id: row.id,
    leadId: row.lead_id,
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
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ER_DUP_ENTRY'
  );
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
  const now = new Date().toISOString();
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
      const [result] = await pool.execute<ResultSetHeader>(insertSql, values);
      const created = await getLeadById(Number(result.insertId));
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
  const [rows] = await pool.execute<RawLeadRow[]>(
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

export async function getLeadById(id: number): Promise<LeadRecord | null> {
  const [rows] = await pool.execute<RawLeadRow[]>(
    'SELECT * FROM leads WHERE id = ? LIMIT 1',
    [id]
  );
  const row = rows[0];
  if (!row) return null;

  const [noteRows] = await pool.execute<RawNoteRow[]>(
    'SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC',
    [id]
  );
  const mapped = mapLeadRow(row);
  mapped.notes = noteRows.map(mapNoteRow);
  mapped.notesCount = mapped.notes.length;
  return mapped;
}

export async function updateLeadStatus(
  id: number,
  status: LeadStatus
): Promise<LeadRecord | null> {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE leads SET status = ?, updated_at = ? WHERE id = ?',
    [status, new Date().toISOString(), id]
  );
  if (result.affectedRows === 0) return null;
  return getLeadById(id);
}

export async function addLeadNote(
  leadId: number,
  author: string,
  note: string
): Promise<LeadNoteRecord | null> {
  const [leadRows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM leads WHERE id = ? LIMIT 1',
    [leadId]
  );
  if (!leadRows[0]) return null;

  const now = new Date().toISOString();
  const [result] = await pool.execute<ResultSetHeader>(
    'INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)',
    [leadId, author, note, now]
  );
  await pool.execute('UPDATE leads SET updated_at = ? WHERE id = ?', [now, leadId]);

  return {
    id: Number(result.insertId),
    leadId,
    author,
    note,
    createdAt: now,
  };
}

export async function deleteLead(id: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    'DELETE FROM leads WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

export async function getLeadStats(): Promise<LeadStats> {
  const [rows] = await pool.execute<
    (RowDataPacket & {
      total: number | string;
      nuevos: number | string | null;
      agendados: number | string | null;
      con_brief: number | string | null;
    })[]
  >(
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
    conBrief: Number(row?.con_brief || 0),
  };
}

export async function getAdminPasswordHash(): Promise<string | null> {
  const [rows] = await pool.execute<
    (RowDataPacket & { password_hash: string })[]
  >('SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1');
  return rows[0]?.password_hash ?? null;
}

export async function claimAdminPasswordHash(
  passwordHash: string
): Promise<boolean> {
  try {
    await pool.execute(
      'INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)',
      [passwordHash, new Date().toISOString()]
    );
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}
