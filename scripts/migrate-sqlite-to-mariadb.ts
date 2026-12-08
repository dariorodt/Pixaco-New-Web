import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import {
  closeDatabase,
  initializeDatabase,
  isMysqlActive,
  pool,
} from '../src/server/db.ts';

interface SqliteLeadRow {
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
}

interface SqliteNoteRow {
  id: number;
  lead_id: number;
  author: string;
  note: string;
  created_at: string;
}

interface SqliteAdminRow {
  id: number;
  password_hash: string;
  updated_at: string;
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isSqliteLeadRow(
  row: Record<string, unknown>
): row is Record<string, unknown> & SqliteLeadRow {
  return (
    typeof row.id === 'number' &&
    typeof row.reference_code === 'string' &&
    typeof row.mode === 'string' &&
    typeof row.service_focus === 'string' &&
    typeof row.source_route === 'string' &&
    isStringOrNull(row.preferred_day) &&
    isStringOrNull(row.preferred_slot) &&
    isStringOrNull(row.timezone) &&
    isStringOrNull(row.channel) &&
    typeof row.name === 'string' &&
    isStringOrNull(row.role) &&
    isStringOrNull(row.company) &&
    typeof row.email === 'string' &&
    isStringOrNull(row.phone) &&
    isStringOrNull(row.message) &&
    isStringOrNull(row.context_summary) &&
    isStringOrNull(row.context_json) &&
    typeof row.authorized_at === 'string' &&
    typeof row.status === 'string' &&
    typeof row.created_at === 'string' &&
    typeof row.updated_at === 'string'
  );
}

function isSqliteNoteRow(
  row: Record<string, unknown>
): row is Record<string, unknown> & SqliteNoteRow {
  return (
    typeof row.id === 'number' &&
    typeof row.lead_id === 'number' &&
    typeof row.author === 'string' &&
    typeof row.note === 'string' &&
    typeof row.created_at === 'string'
  );
}

function isSqliteAdminRow(
  row: Record<string, unknown> | undefined
): row is Record<string, unknown> & SqliteAdminRow {
  return (
    row !== undefined &&
    typeof row.id === 'number' &&
    typeof row.password_hash === 'string' &&
    typeof row.updated_at === 'string'
  );
}

function hasSqliteTable(sqlite: DatabaseSync, tableName: string): boolean {
  const row = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1")
    .get(tableName) as { name?: string } | undefined;
  return Boolean(row?.name);
}

async function migrate(): Promise<void> {
  let sqlite: DatabaseSync | undefined;
  let connection: PoolConnection | undefined;

  try {
    const sqlitePath = path.resolve(
      process.cwd(),
      process.env.SQLITE_DB_PATH || 'data/pixaco.db'
    );
    if (!fs.existsSync(sqlitePath)) {
      throw new Error(`SQLite database not found: ${sqlitePath}`);
    }

    sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
    const integrity = sqlite.prepare('PRAGMA integrity_check').get() as
      | { integrity_check: string }
      | undefined;
    if (integrity?.integrity_check !== 'ok') {
      throw new Error('SQLite integrity check failed; migration was not started.');
    }

    const rawLeads = sqlite
      .prepare('SELECT * FROM leads ORDER BY id')
      .all();
    const leads = rawLeads.filter(isSqliteLeadRow);
    if (leads.length !== rawLeads.length) {
      throw new Error('SQLite contains a lead row with an unexpected format.');
    }

    const rawNotes = sqlite
      .prepare('SELECT * FROM lead_notes ORDER BY id')
      .all();
    const notes = rawNotes.filter(isSqliteNoteRow);
    if (notes.length !== rawNotes.length) {
      throw new Error('SQLite contains a note row with an unexpected format.');
    }

    const rawAdminConfig = sqlite
      .prepare('SELECT * FROM admin_config WHERE id = 1')
      .get();
    let adminConfig: SqliteAdminRow | undefined;
    if (rawAdminConfig) {
      if (!isSqliteAdminRow(rawAdminConfig)) {
        throw new Error('SQLite admin configuration has an unexpected format.');
      }
      adminConfig = rawAdminConfig;
    }

    const insights = hasSqliteTable(sqlite, 'insights')
      ? (sqlite.prepare('SELECT * FROM insights ORDER BY id').all() as Record<string, unknown>[])
      : [];
    const projects = hasSqliteTable(sqlite, 'projects')
      ? (sqlite.prepare('SELECT * FROM projects ORDER BY id').all() as Record<string, unknown>[])
      : [];
    const testimonials = hasSqliteTable(sqlite, 'testimonials')
      ? (sqlite.prepare('SELECT * FROM testimonials ORDER BY id').all() as Record<string, unknown>[])
      : [];

    await initializeDatabase();
    if (!isMysqlActive()) {
      throw new Error(
        'MariaDB is not configured or unreachable. Set MYSQL_HOST, MYSQL_DATABASE and MYSQL_USER before migrating.'
      );
    }
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [existingRows] = await connection.execute<
      (RowDataPacket & {
        leads_count: number;
        notes_count: number;
        admin_count: number;
        insights_count: number;
        projects_count: number;
        testimonials_count: number;
      })[]
    >(
      `SELECT
        (SELECT COUNT(*) FROM leads) AS leads_count,
        (SELECT COUNT(*) FROM lead_notes) AS notes_count,
        (SELECT COUNT(*) FROM admin_config) AS admin_count,
        (SELECT COUNT(*) FROM insights) AS insights_count,
        (SELECT COUNT(*) FROM projects) AS projects_count,
        (SELECT COUNT(*) FROM testimonials) AS testimonials_count`
    );
    const existing = existingRows[0];
    if (
      Number(existing.leads_count) > 0 ||
      Number(existing.notes_count) > 0 ||
      Number(existing.admin_count) > 0 ||
      Number(existing.insights_count) > 0 ||
      Number(existing.projects_count) > 0 ||
      Number(existing.testimonials_count) > 0
    ) {
      throw new Error(
        'MariaDB already contains data. Migration stopped to avoid overwriting it.'
      );
    }

    const insertLead = `
      INSERT INTO leads (
        id, reference_code, mode, service_focus, source_route,
        preferred_day, preferred_slot, timezone, channel,
        name, \`role\`, company, email, phone, message,
        context_summary, context_json, authorized_at, status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    for (const lead of leads) {
      await connection.execute(insertLead, [
        lead.id,
        lead.reference_code,
        lead.mode,
        lead.service_focus,
        lead.source_route,
        lead.preferred_day,
        lead.preferred_slot,
        lead.timezone,
        lead.channel,
        lead.name,
        lead.role,
        lead.company,
        lead.email,
        lead.phone,
        lead.message,
        lead.context_summary,
        lead.context_json,
        lead.authorized_at,
        lead.status,
        lead.created_at,
        lead.updated_at,
      ]);
    }

    for (const note of notes) {
      await connection.execute(
        `INSERT INTO lead_notes (id, lead_id, author, note, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [note.id, note.lead_id, note.author, note.note, note.created_at]
      );
    }

    if (adminConfig) {
      await connection.execute(
        `INSERT INTO admin_config (id, password_hash, updated_at)
         VALUES (?, ?, ?)`,
        [adminConfig.id, adminConfig.password_hash, adminConfig.updated_at]
      );
    }

    for (const row of insights) {
      await connection.execute(
        `INSERT INTO insights (
          id, slug, title, summary, format, service_focus, body,
          reading_time_minutes, faqs_json, published, published_at,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(row.id),
          String(row.slug),
          String(row.title),
          String(row.summary),
          String(row.format),
          String(row.service_focus),
          String(row.body),
          Number(row.reading_time_minutes ?? 3),
          row.faqs_json == null ? null : String(row.faqs_json),
          Number(row.published ?? 0),
          row.published_at == null ? null : String(row.published_at),
          String(row.created_at),
          String(row.updated_at),
        ]
      );
    }

    for (const row of projects) {
      await connection.execute(
        `INSERT INTO projects (
          id, slug, title, client_label, service_focus, status,
          challenge, solution, outcome, stack_json, project_url,
          published, display_order, completed_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(row.id),
          String(row.slug),
          String(row.title),
          row.client_label == null ? null : String(row.client_label),
          String(row.service_focus),
          String(row.status),
          String(row.challenge),
          String(row.solution),
          String(row.outcome),
          row.stack_json == null ? null : String(row.stack_json),
          row.project_url == null ? null : String(row.project_url),
          Number(row.published ?? 0),
          Number(row.display_order ?? 0),
          row.completed_at == null ? null : String(row.completed_at),
          String(row.created_at),
          String(row.updated_at),
        ]
      );
    }

    for (const row of testimonials) {
      await connection.execute(
        `INSERT INTO testimonials (
          id, quote, impact_metric, author_name, author_role, company,
          service_focus, published, display_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(row.id),
          String(row.quote),
          row.impact_metric == null ? null : String(row.impact_metric),
          String(row.author_name),
          String(row.author_role),
          String(row.company),
          String(row.service_focus),
          Number(row.published ?? 0),
          Number(row.display_order ?? 0),
          String(row.created_at),
          String(row.updated_at),
        ]
      );
    }

    await connection.commit();
    console.log(
      `[migration] Imported ${leads.length} leads, ${notes.length} notes, ${insights.length} insights, ${projects.length} projects, ${testimonials.length} testimonials, and ${
        adminConfig ? 'the existing admin configuration' : 'no admin configuration'
      }.`
    );
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    throw error;
  } finally {
    connection?.release();
    sqlite?.close();
    await closeDatabase();
  }
}

migrate().catch((error: unknown) => {
  console.error('[migration] Failed:', error);
  process.exitCode = 1;
});
