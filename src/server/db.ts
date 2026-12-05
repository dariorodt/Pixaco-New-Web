import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  LeadNoteRecord,
  LeadRecord,
  LeadStats,
  LeadStatus,
  LeadStructuredContext,
  ServiceFocus,
} from '../types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'pixaco.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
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
`);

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

interface RawLeadRow {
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
  notes_count?: number;
}

interface RawNoteRow {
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
    notesCount: typeof row.notes_count === 'number' ? row.notes_count : undefined,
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
  const suffix = crypto.randomInt(1000, 9999);
  return `PX-${year}-${suffix}`;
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

const insertLeadStmt = db.prepare(`
  INSERT INTO leads (
    reference_code, mode, service_focus, source_route,
    preferred_day, preferred_slot, timezone, channel,
    name, role, company, email, phone, message,
    context_summary, context_json, authorized_at, status,
    created_at, updated_at
  ) VALUES (
    ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?,
    ?, ?, ?, 'nuevo',
    ?, ?
  )
`);

const checkRefStmt = db.prepare('SELECT id FROM leads WHERE reference_code = ? LIMIT 1');

export function createLead(input: CreateLeadInput): LeadRecord {
  const now = new Date().toISOString();
  let referenceCode = generateReferenceCode();

  for (let attempt = 0; attempt < 6; attempt++) {
    const existing = checkRefStmt.get(referenceCode);
    if (!existing) break;
    referenceCode = `PX-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
  }

  const contextJson = input.context ? JSON.stringify(input.context) : null;

  const result = insertLeadStmt.run(
    referenceCode,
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
  );

  const created = getLeadById(Number(result.lastInsertRowid));
  if (!created) {
    throw new Error('Failed to load newly created lead');
  }
  return created;
}

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&');
}

export function listLeads(filters?: {
  status?: string;
  serviceFocus?: string;
  search?: string;
}): LeadRecord[] {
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
      `(l.reference_code LIKE ? ESCAPE '\\' OR l.name LIKE ? ESCAPE '\\' OR COALESCE(l.company, '') LIKE ? ESCAPE '\\' OR l.email LIKE ? ESCAPE '\\')`
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const stmt = db.prepare(`
    SELECT l.*, COUNT(n.id) AS notes_count
    FROM leads l
    LEFT JOIN lead_notes n ON n.lead_id = l.id
    ${whereSql}
    GROUP BY l.id
    ORDER BY l.created_at DESC
    LIMIT 250
  `);

  const rows = stmt.all(...params) as unknown as RawLeadRow[];
  return rows.map(mapLeadRow);
}

const getLeadStmt = db.prepare('SELECT * FROM leads WHERE id = ? LIMIT 1');
const getLeadNotesStmt = db.prepare(
  'SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id DESC'
);

export function getLeadById(id: number): LeadRecord | null {
  const row = getLeadStmt.get(id) as unknown as RawLeadRow | undefined;
  if (!row) return null;
  const noteRows = getLeadNotesStmt.all(id) as unknown as RawNoteRow[];
  const mapped = mapLeadRow(row);
  mapped.notes = noteRows.map(mapNoteRow);
  mapped.notesCount = mapped.notes.length;
  return mapped;
}

const updateStatusStmt = db.prepare(
  'UPDATE leads SET status = ?, updated_at = ? WHERE id = ?'
);

export function updateLeadStatus(id: number, status: LeadStatus): LeadRecord | null {
  const now = new Date().toISOString();
  const res = updateStatusStmt.run(status, now, id);
  if (res.changes === 0) return null;
  return getLeadById(id);
}

const insertNoteStmt = db.prepare(
  'INSERT INTO lead_notes (lead_id, author, note, created_at) VALUES (?, ?, ?, ?)'
);
const touchLeadStmt = db.prepare('UPDATE leads SET updated_at = ? WHERE id = ?');

export function addLeadNote(
  leadId: number,
  author: string,
  note: string
): LeadNoteRecord | null {
  const exists = getLeadStmt.get(leadId);
  if (!exists) return null;

  const now = new Date().toISOString();
  const res = insertNoteStmt.run(leadId, author, note, now);
  touchLeadStmt.run(now, leadId);

  return {
    id: Number(res.lastInsertRowid),
    leadId,
    author,
    note,
    createdAt: now,
  };
}

const deleteLeadStmt = db.prepare('DELETE FROM leads WHERE id = ?');

export function deleteLead(id: number): boolean {
  const res = deleteLeadStmt.run(id);
  return res.changes > 0;
}

const statsStmt = db.prepare(`
  SELECT
    COUNT(*) AS total,
    SUM(CASE WHEN status = 'nuevo' THEN 1 ELSE 0 END) AS nuevos,
    SUM(CASE WHEN mode = 'schedule' AND status IN ('nuevo', 'en_revision') THEN 1 ELSE 0 END) AS agendados,
    SUM(CASE WHEN context_json IS NOT NULL AND context_json LIKE '%"brief"%' AND context_json NOT LIKE '%"brief":null%' THEN 1 ELSE 0 END) AS con_brief
  FROM leads
`);

export function getLeadStats(): LeadStats {
  const row = statsStmt.get() as unknown as
    | {
        total: number | null;
        nuevos: number | null;
        agendados: number | null;
        con_brief: number | null;
      }
    | undefined;

  return {
    total: Number(row?.total || 0),
    nuevos: Number(row?.nuevos || 0),
    agendados: Number(row?.agendados || 0),
    conBrief: Number(row?.con_brief || 0),
  };
}

const getAdminHashStmt = db.prepare(
  'SELECT password_hash FROM admin_config WHERE id = 1 LIMIT 1'
);
const claimAdminHashStmt = db.prepare(
  'INSERT INTO admin_config (id, password_hash, updated_at) VALUES (1, ?, ?)'
);

export function getAdminPasswordHash(): string | null {
  const row = getAdminHashStmt.get() as unknown as { password_hash: string } | undefined;
  return row?.password_hash ?? null;
}

export function claimAdminPasswordHash(passwordHash: string): boolean {
  try {
    claimAdminHashStmt.run(passwordHash, new Date().toISOString());
    return true;
  } catch {
    return false;
  }
}
