import fs from 'fs';
import { dialog } from 'electron';
import type { BrowserWindow } from 'electron';
import { getDatabase } from '../db/database';
import { sanitizeSpreadsheetCell } from './exportService';
import { getActiveSessionContext } from './sessionGuardService';

interface ServiceResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}

export interface AuditLogInput {
  action: string;
  target?: string;
  details?: string;
  actorEmail?: string;
  actorRole?: string;
}

export interface AuditLogRecord {
  id: number;
  actor_email: string;
  actor_role: string;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

/**
 * Inserts a parameterized audit trail record into SQLite `audit_logs`.
 */
export function recordAuditLog(input: AuditLogInput): void {
  try {
    const db = getDatabase();
    const session = getActiveSessionContext();
    const actorEmail = (input.actorEmail ?? session.actorEmail) || 'offline-guest';
    const actorRole = input.actorRole ?? session.role;

    db.prepare(
      `INSERT INTO audit_logs (actor_email, actor_role, action, target, details)
       VALUES (@actor_email, @actor_role, @action, @target, @details)`
    ).run({
      actor_email: actorEmail.slice(0, 200),
      actor_role: actorRole.slice(0, 32),
      action: input.action.slice(0, 100),
      target: (input.target ?? '').slice(0, 250),
      details: (input.details ?? '').slice(0, 500),
    });
  } catch {
    // Audit logging must not crash primary operations.
  }
}

/**
 * Lists recent audit trail records, optionally filtered by search keyword.
 */
export function listAuditLogs(
  search: string = '',
  limit: number = 250
): ServiceResponse<AuditLogRecord[]> {
  try {
    const db = getDatabase();
    const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 1000);
    const trimmed = search.trim();

    if (!trimmed) {
      const rows = db
        .prepare(
          `SELECT id, actor_email, actor_role, action, target, details, created_at
           FROM audit_logs
           ORDER BY id DESC
           LIMIT ?`
        )
        .all(safeLimit) as AuditLogRecord[];

      return {
        success: true,
        data: rows,
        message: 'Log aktivitas berhasil dimuat.',
      };
    }

    const pattern = `%${trimmed}%`;
    const rows = db
      .prepare(
        `SELECT id, actor_email, actor_role, action, target, details, created_at
         FROM audit_logs
         WHERE actor_email LIKE ?
            OR action LIKE ?
            OR target LIKE ?
            OR details LIKE ?
         ORDER BY id DESC
         LIMIT ?`
      )
      .all(pattern, pattern, pattern, pattern, safeLimit) as AuditLogRecord[];

    return {
      success: true,
      data: rows,
      message: 'Log aktivitas berhasil dimuat.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: error instanceof Error ? error.message : 'Gagal memuat log aktivitas.',
    };
  }
}

function escapeCsvField(raw: string): string {
  const safe = sanitizeSpreadsheetCell(raw);
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Exports audit trail records to a sanitized UTF-8 CSV file for archival.
 */
export async function exportAuditLogsCsv(
  parentWindow: BrowserWindow | null,
  search: string = ''
): Promise<ServiceResponse<{ filePath: string; rowCount: number }>> {
  try {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const saveOptions: Electron.SaveDialogOptions = {
      title: 'Ekspor Log Aktivitas & Keamanan (.csv)',
      defaultPath: `RepoBIG_AuditLog_${today}.csv`,
      filters: [{ name: 'Comma-Separated Values (.csv)', extensions: ['csv'] }],
      buttonLabel: 'Ekspor Log',
    };

    const dialogResult = parentWindow
      ? await dialog.showSaveDialog(parentWindow, saveOptions)
      : await dialog.showSaveDialog(saveOptions);

    if (dialogResult.canceled || !dialogResult.filePath) {
      return {
        success: false,
        data: null,
        message: 'Ekspor log dibatalkan.',
      };
    }

    const listResult = listAuditLogs(search, 1000);
    if (!listResult.success || !listResult.data) {
      return {
        success: false,
        data: null,
        message: listResult.message,
      };
    }

    const header = ['ID', 'Waktu', 'Email_Aktor', 'Peran', 'Aksi', 'Target', 'Keterangan'].join(
      ','
    );
    const lines = listResult.data.map((row) =>
      [
        String(row.id),
        escapeCsvField(row.created_at),
        escapeCsvField(row.actor_email),
        escapeCsvField(row.actor_role),
        escapeCsvField(row.action),
        escapeCsvField(row.target),
        escapeCsvField(row.details),
      ].join(',')
    );

    const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}`;
    fs.writeFileSync(dialogResult.filePath, csvContent, 'utf8');

    recordAuditLog({
      action: 'AUDIT_EXPORT',
      target: dialogResult.filePath,
      details: `Ekspor ${listResult.data.length} baris log audit (.csv).`,
    });

    return {
      success: true,
      data: {
        filePath: dialogResult.filePath,
        rowCount: listResult.data.length,
      },
      message: `Berhasil mengekspor ${listResult.data.length} log aktivitas ke ${dialogResult.filePath}.`,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: error instanceof Error ? error.message : 'Gagal mengekspor log aktivitas.',
    };
  }
}
