import type { User } from './types';

export const DRIVE_DB_FILENAME = 'codebody-database.json';

export const CODEBODY_STORAGE_KEYS = [
  'users',
  'organizations',
  'classes',
  'courses',
  'messages',
  'daily-activities',
  'kanban-boards',
  'weekly-goals',
  'timetableLessons',
  'enabledGoogleIntegrations',
  'studentInterlandProgress',
] as const;

export type CodebodyStorageKey = (typeof CODEBODY_STORAGE_KEYS)[number];

/**
 * Legacy key names from earlier versions of codebody-database.json.
 * Mapped automatically onto canonical storage keys on restore.
 */
export const LEGACY_KEY_ALIASES: Record<string, CodebodyStorageKey> = {
  chatMessages: 'messages',
  dailyActivities: 'daily-activities',
  kanbanBoard: 'kanban-boards',
};

export interface CollectionMeta {
  key: CodebodyStorageKey;
  label: string;
  description: string;
  unitLabel: string;
}

export const CODEBODY_COLLECTION_META: Record<
  CodebodyStorageKey,
  CollectionMeta
> = {
  users: {
    key: 'users',
    label: 'Usuários',
    description: 'Coordenação, professores e alunos cadastrados',
    unitLabel: 'perfis',
  },
  organizations: {
    key: 'organizations',
    label: 'Escolas',
    description: 'Instituições e redes de ensino vinculadas',
    unitLabel: 'escolas',
  },
  classes: {
    key: 'classes',
    label: 'Turmas e Notas',
    description: 'Turmas, avaliações, presença, reservas e competências',
    unitLabel: 'turmas',
  },
  timetableLessons: {
    key: 'timetableLessons',
    label: 'Horários Escolares',
    description: 'Aulas da Central de Horários (Mapa Mental e Quadros)',
    unitLabel: 'aulas',
  },
  courses: {
    key: 'courses',
    label: 'Cursos e Grade',
    description: 'Estruturas curriculares e módulos de ensino',
    unitLabel: 'cursos',
  },
  studentInterlandProgress: {
    key: 'studentInterlandProgress',
    label: 'Prédio 3D & Interland',
    description: 'Reinos concluídos e andares bônus dos alunos',
    unitLabel: 'reinos',
  },
  'daily-activities': {
    key: 'daily-activities',
    label: 'Questões Diárias',
    description: 'Atividades rápidas e exercícios publicados',
    unitLabel: 'questões',
  },
  'weekly-goals': {
    key: 'weekly-goals',
    label: 'Metas de Estudo',
    description: 'Objetivos semanais e progresso de estudos',
    unitLabel: 'metas',
  },
  'kanban-boards': {
    key: 'kanban-boards',
    label: 'Quadros Kanban',
    description: 'Projetos e tarefas em andamento nas turmas',
    unitLabel: 'quadros',
  },
  messages: {
    key: 'messages',
    label: 'Mensagens',
    description: 'Histórico do chat interno entre professores e alunos',
    unitLabel: 'mensagens',
  },
  enabledGoogleIntegrations: {
    key: 'enabledGoogleIntegrations',
    label: 'Integrações Google',
    description: 'Ferramentas do Google Workspace habilitadas',
    unitLabel: 'ativas',
  },
};

export interface CodebodyDatabaseSnapshot {
  version: number;
  exportedAt: string;
  source: 'codebody-web';
  ownerEmail?: string;
  data: Record<string, unknown>;
}

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface CollectionSummaryItem {
  key: CodebodyStorageKey;
  label: string;
  description: string;
  unitLabel: string;
  count: number;
  present: boolean;
}

export interface DatabaseSummary {
  collections: CollectionSummaryItem[];
  populatedCollections: number;
  totalRecords: number;
}

export interface DatabaseDiff {
  hasChanges: boolean;
  changedKeys: CodebodyStorageKey[];
  changedLabels: string[];
}

/**
 * Normalizes raw snapshot data, mapping any legacy keys into canonical storage keys
 * without clobbering canonical keys that are already present.
 */
export function normalizeSnapshotData(
  rawData: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  if (!rawData || typeof rawData !== 'object') return normalized;

  for (const [legacyKey, canonicalKey] of Object.entries(LEGACY_KEY_ALIASES)) {
    if (legacyKey in rawData && rawData[legacyKey] !== undefined) {
      normalized[canonicalKey] = rawData[legacyKey];
    }
  }

  for (const key of CODEBODY_STORAGE_KEYS) {
    if (key in rawData && rawData[key] !== undefined) {
      normalized[key] = rawData[key];
    }
  }

  return normalized;
}

/**
 * Validates that an unknown JSON payload is a valid Codebody database snapshot.
 */
export function isValidCodebodySnapshot(
  raw: unknown
): raw is CodebodyDatabaseSnapshot {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<CodebodyDatabaseSnapshot>;
  if (typeof candidate.version !== 'number' || candidate.version < 1) {
    return false;
  }
  if (!candidate.data || typeof candidate.data !== 'object' || Array.isArray(candidate.data)) {
    return false;
  }
  return true;
}

function countCollectionRecords(key: CodebodyStorageKey, value: unknown): number {
  if (value === null || value === undefined) return 0;

  if (Array.isArray(value)) {
    return value.length;
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (key === 'enabledGoogleIntegrations') {
      return Object.values(obj).filter(Boolean).length;
    }
    if (key === 'studentInterlandProgress') {
      // Map of studentId -> { completedKingdoms?: string[] }
      return Object.values(obj).reduce<number>((sum, entry) => {
        if (
          entry &&
          typeof entry === 'object' &&
          Array.isArray((entry as { completedKingdoms?: unknown[] }).completedKingdoms)
        ) {
          return (
            sum +
            (entry as { completedKingdoms: unknown[] }).completedKingdoms.length
          );
        }
        return sum;
      }, 0);
    }
    return Object.keys(obj).length;
  }

  return 1;
}

/**
 * Computes human-readable collection counts for UI previews and confirmation dialogs.
 */
export function summarizeDatabaseSnapshot(
  snapshot: CodebodyDatabaseSnapshot | null | undefined
): DatabaseSummary {
  const normalized = normalizeSnapshotData(snapshot?.data);
  const collections: CollectionSummaryItem[] = CODEBODY_STORAGE_KEYS.map(
    (key) => {
      const meta = CODEBODY_COLLECTION_META[key];
      const present = key in normalized && normalized[key] !== undefined;
      const count = present ? countCollectionRecords(key, normalized[key]) : 0;
      return {
        key,
        label: meta.label,
        description: meta.description,
        unitLabel: meta.unitLabel,
        count,
        present,
      };
    }
  );

  const populatedCollections = collections.filter((c) => c.present).length;
  const totalRecords = collections.reduce((acc, item) => acc + item.count, 0);

  return {
    collections,
    populatedCollections,
    totalRecords,
  };
}

function stableStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(
    ([a], [b]) => a.localeCompare(b)
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(',')}}`;
}

/**
 * Detects which canonical collections differ between the current local database
 * and the last snapshot synchronized with Google Drive.
 */
export function diffDatabaseSnapshots(
  localSnapshot: CodebodyDatabaseSnapshot | null | undefined,
  syncedSnapshot: CodebodyDatabaseSnapshot | null | undefined
): DatabaseDiff {
  const localData = normalizeSnapshotData(localSnapshot?.data);
  const syncedData = normalizeSnapshotData(syncedSnapshot?.data);
  const changedKeys: CodebodyStorageKey[] = [];

  for (const key of CODEBODY_STORAGE_KEYS) {
    const a = localData[key];
    const b = syncedData[key];
    if (a === undefined && b === undefined) continue;
    if (stableStringify(a) !== stableStringify(b)) {
      changedKeys.push(key);
    }
  }

  return {
    hasChanges: changedKeys.length > 0,
    changedKeys,
    changedLabels: changedKeys.map((k) => CODEBODY_COLLECTION_META[k].label),
  };
}

/**
 * Ensures the signed-in Google user exists in a restored snapshot's `users` array
 * without creating duplicates (matching by email or id).
 */
export function mergeUserIntoSnapshot(
  snapshot: CodebodyDatabaseSnapshot,
  googleUser: User
): { snapshot: CodebodyDatabaseSnapshot; resolvedUser: User; added: boolean } {
  const normalizedData = normalizeSnapshotData(snapshot.data);
  const existingUsers = Array.isArray(normalizedData.users)
    ? (normalizedData.users as User[])
    : [];

  const targetEmail = googleUser.email.trim().toLowerCase();
  const matchIndex = existingUsers.findIndex(
    (u) =>
      u.email.trim().toLowerCase() === targetEmail || u.id === googleUser.id
  );

  if (matchIndex >= 0) {
    const existing = existingUsers[matchIndex];
    const resolvedUser: User = {
      ...existing,
      name: existing.name || googleUser.name,
      avatar: googleUser.avatar || existing.avatar,
    };
    const nextUsers = [...existingUsers];
    nextUsers[matchIndex] = resolvedUser;
    return {
      snapshot: {
        ...snapshot,
        data: {
          ...normalizedData,
          users: nextUsers,
        },
      },
      resolvedUser,
      added: false,
    };
  }

  return {
    snapshot: {
      ...snapshot,
      data: {
        ...normalizedData,
        users: [...existingUsers, googleUser],
      },
    },
    resolvedUser: googleUser,
    added: true,
  };
}
