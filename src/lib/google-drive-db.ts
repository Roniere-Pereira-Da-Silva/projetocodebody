'use client';

import {
  DEFAULT_ENABLED_INTEGRATIONS,
  mockClasses,
  mockCourses,
  mockMessages,
  mockOrganizations,
  mockTimetableLessons,
  mockUsers,
} from './data';
import {
  CODEBODY_COLLECTION_META,
  CODEBODY_STORAGE_KEYS,
  DRIVE_DB_FILENAME,
  LEGACY_KEY_ALIASES,
  diffDatabaseSnapshots,
  isValidCodebodySnapshot,
  mergeUserIntoSnapshot,
  normalizeSnapshotData,
  summarizeDatabaseSnapshot,
  type CodebodyDatabaseSnapshot,
  type CodebodyStorageKey,
  type CollectionMeta,
  type CollectionSummaryItem,
  type DatabaseDiff,
  type DatabaseSummary,
  type DriveFileMeta,
} from './google-drive-db-core';

export {
  CODEBODY_COLLECTION_META,
  CODEBODY_STORAGE_KEYS,
  DRIVE_DB_FILENAME,
  LEGACY_KEY_ALIASES,
  diffDatabaseSnapshots,
  isValidCodebodySnapshot,
  mergeUserIntoSnapshot,
  normalizeSnapshotData,
  summarizeDatabaseSnapshot,
  type CodebodyDatabaseSnapshot,
  type CodebodyStorageKey,
  type CollectionMeta,
  type CollectionSummaryItem,
  type DatabaseDiff,
  type DatabaseSummary,
  type DriveFileMeta,
};

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  room?: string;
  alternateLink?: string;
  courseState?: string;
}

export interface CalendarLessonEvent {
  summary: string;
  location?: string;
  description?: string;
  startIso: string;
  endIso: string;
}

const DEFAULT_SNAPSHOT_VALUES: Partial<Record<CodebodyStorageKey, unknown>> = {
  users: mockUsers,
  organizations: mockOrganizations,
  classes: mockClasses,
  courses: mockCourses,
  messages: mockMessages,
  timetableLessons: mockTimetableLessons,
  enabledGoogleIntegrations: DEFAULT_ENABLED_INTEGRATIONS,
  studentInterlandProgress: {},
};

/**
 * Collects all Codebody user collections from localStorage into a single
 * Google Drive database snapshot. Falls back to active initial collections
 * for keys not yet touched in localStorage so first-time syncs are complete.
 */
export function collectCodebodyDatabaseSnapshot(
  ownerEmail?: string
): CodebodyDatabaseSnapshot {
  const data: Record<string, unknown> = {};

  if (typeof window !== 'undefined') {
    for (const key of CODEBODY_STORAGE_KEYS) {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        try {
          data[key] = JSON.parse(raw);
        } catch {
          data[key] = raw;
        }
      } else if (key in DEFAULT_SNAPSHOT_VALUES) {
        data[key] = DEFAULT_SNAPSHOT_VALUES[key];
      }
    }
  }

  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    source: 'codebody-web',
    ...(ownerEmail ? { ownerEmail } : {}),
    data,
  };
}

/**
 * Applies a Codebody database snapshot (from Google Drive or local JSON)
 * into browser storage and notifies BOTH useLocalStorage and useDatabase hooks
 * so every active screen updates immediately without a page reload.
 */
export function applyCodebodyDatabaseSnapshot(
  snapshot: CodebodyDatabaseSnapshot
): number {
  if (typeof window === 'undefined' || !snapshot?.data) return 0;

  const normalized = normalizeSnapshotData(snapshot.data);
  let restoredKeys = 0;

  for (const key of CODEBODY_STORAGE_KEYS) {
    if (key in normalized && normalized[key] !== undefined) {
      const value = normalized[key];
      window.localStorage.setItem(key, JSON.stringify(value));
      window.dispatchEvent(
        new CustomEvent('local-storage-update', { detail: { key, value } })
      );
      window.dispatchEvent(
        new CustomEvent('db-update', { detail: { key, value } })
      );
      restoredKeys += 1;
    }
  }

  if (restoredKeys > 0) {
    window.dispatchEvent(new Event('storage'));
  }

  return restoredKeys;
}

async function parseGoogleJson<T>(res: Response, context: string): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const errBody = await res.json();
      detail = errBody?.error?.message || detail;
    } catch {
      // ignore non-json error body
    }
    throw new Error(`${context}: ${detail}`);
  }
  return res.json() as Promise<T>;
}

/**
 * Locate the existing Codebody database file in Google Drive.
 */
export async function findDriveDatabaseFile(
  accessToken: string
): Promise<DriveFileMeta | null> {
  const query = encodeURIComponent(
    `name='${DRIVE_DB_FILENAME}' and trashed=false`
  );
  const fields = encodeURIComponent(
    'files(id, name, modifiedTime, webViewLink)'
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await parseGoogleJson<{ files?: DriveFileMeta[] }>(
    res,
    'Google Drive (consulta de banco)'
  );
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

/**
 * Save or update codebody-database.json inside the user's Google Drive.
 */
export async function saveDatabaseToDrive(
  accessToken: string,
  snapshot: CodebodyDatabaseSnapshot
): Promise<DriveFileMeta> {
  const existing = await findDriveDatabaseFile(accessToken);
  const jsonContent = JSON.stringify(snapshot, null, 2);

  if (existing) {
    const safeFileId = encodeURIComponent(existing.id);
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${safeFileId}?uploadType=media&fields=id,name,modifiedTime,webViewLink`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: jsonContent,
      }
    );
    return parseGoogleJson<DriveFileMeta>(
      res,
      'Google Drive (atualização do banco)'
    );
  }

  const boundary = 'codebody_drive_boundary_v1';
  const metadata = {
    name: DRIVE_DB_FILENAME,
    mimeType: 'application/json',
    description:
      'Banco de dados gratuito dos usuários do Codebody (perfis, turmas, horários, notas, Prédio 3D e Interland).',
  };

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonContent,
    `--${boundary}--`,
  ].join('\r\n');

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  return parseGoogleJson<DriveFileMeta>(res, 'Google Drive (criação do banco)');
}

/**
 * Load codebody-database.json from Google Drive.
 */
export async function loadDatabaseFromDrive(
  accessToken: string
): Promise<{ file: DriveFileMeta; snapshot: CodebodyDatabaseSnapshot } | null> {
  const existing = await findDriveDatabaseFile(accessToken);
  if (!existing) return null;

  const safeFileId = encodeURIComponent(existing.id);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${safeFileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const snapshot = await parseGoogleJson<CodebodyDatabaseSnapshot>(
    res,
    'Google Drive (leitura do banco)'
  );
  return { file: existing, snapshot };
}

/**
 * Export tabular data (timetables or grades) to a brand new Google Sheets file.
 */
export async function exportRowsToGoogleSheets(
  accessToken: string,
  title: string,
  sheetTitle: string,
  rows: string[][]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await fetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: { title },
        sheets: [{ properties: { title: sheetTitle } }],
      }),
    }
  );

  const created = await parseGoogleJson<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(createRes, 'Google Planilhas (criação)');

  const actualTab = created.sheets?.[0]?.properties?.title || sheetTitle;
  const safeId = encodeURIComponent(created.spreadsheetId);
  const safeRange = encodeURIComponent(`'${actualTab}'!A1`);

  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${safeRange}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    }
  );

  await parseGoogleJson(updateRes, 'Google Planilhas (preenchimento)');
  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  };
}

/**
 * Export a formatted schedule or pedagogical summary into Google Docs.
 */
export async function exportSummaryToGoogleDocs(
  accessToken: string,
  title: string,
  contentText: string
): Promise<{ documentId: string; documentUrl: string }> {
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  const created = await parseGoogleJson<{ documentId: string }>(
    createRes,
    'Google Documentos (criação)'
  );

  const safeDocId = encodeURIComponent(created.documentId);
  const batchRes = await fetch(
    `https://docs.googleapis.com/v1/documents/${safeDocId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: contentText,
            },
          },
        ],
      }),
    }
  );

  await parseGoogleJson(batchRes, 'Google Documentos (conteúdo)');
  return {
    documentId: created.documentId,
    documentUrl: `https://docs.google.com/document/d/${created.documentId}/edit`,
  };
}

/**
 * Sync timetable lessons as events on the user's primary Google Calendar.
 */
export async function syncEventsToGoogleCalendar(
  accessToken: string,
  events: CalendarLessonEvent[]
): Promise<{ createdCount: number }> {
  let createdCount = 0;

  for (const ev of events) {
    const res = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: ev.summary,
          location: ev.location || undefined,
          description: ev.description || undefined,
          start: { dateTime: ev.startIso },
          end: { dateTime: ev.endIso },
        }),
      }
    );
    await parseGoogleJson(res, 'Google Agenda (criação de evento)');
    createdCount += 1;
  }

  return { createdCount };
}

/**
 * List active Google Classroom courses for the connected teacher.
 */
export async function fetchGoogleClassroomCourses(
  accessToken: string
): Promise<ClassroomCourse[]> {
  const res = await fetch(
    'https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE&pageSize=20',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await parseGoogleJson<{ courses?: ClassroomCourse[] }>(
    res,
    'Google Sala de Aula'
  );
  return data.courses || [];
}

/**
 * Create a quick Google Form assessment directly in the teacher's account.
 */
export async function createGoogleFormAssessment(
  accessToken: string,
  title: string
): Promise<{ formId: string; responderUri: string; editUrl: string }> {
  const res = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title,
        documentTitle: title,
      },
    }),
  });

  const data = await parseGoogleJson<{
    formId: string;
    responderUri: string;
  }>(res, 'Google Formulários');

  return {
    formId: data.formId,
    responderUri: data.responderUri,
    editUrl: `https://docs.google.com/forms/d/${data.formId}/edit`,
  };
}

/**
 * Generates a ready-to-load Chrome / Google Workspace Side Panel Extension manifest.
 */
export function buildGoogleExtensionManifest(appOrigin: string) {
  const cleanOrigin = appOrigin.replace(/\/+$/, '');
  return {
    manifest_version: 3,
    name: 'Codebody para Professores e Escolas',
    version: '1.0.0',
    description:
      'Painel lateral do Codebody integrado ao Google Drive, Google Planilhas e Google Sala de Aula.',
    permissions: ['sidePanel', 'activeTab'],
    host_permissions: [
      'https://drive.google.com/*',
      'https://docs.google.com/*',
      'https://classroom.google.com/*',
    ],
    action: {
      default_title: 'Abrir Codebody no Painel Lateral',
    },
    side_panel: {
      default_path: 'sidepanel.html',
    },
    homepage_url: cleanOrigin,
  };
}
