import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CODEBODY_COLLECTION_META,
  CODEBODY_STORAGE_KEYS,
  diffDatabaseSnapshots,
  isValidCodebodySnapshot,
  mergeUserIntoSnapshot,
  normalizeSnapshotData,
  summarizeDatabaseSnapshot,
  type CodebodyDatabaseSnapshot,
} from './google-drive-db-core';
import type { User } from './types';

test('CODEBODY_STORAGE_KEYS covers every canonical user collection and has metadata', () => {
  const expected = [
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
  ];

  for (const key of expected) {
    assert.ok(
      (CODEBODY_STORAGE_KEYS as readonly string[]).includes(key),
      `Missing canonical key: ${key}`
    );
  }

  for (const key of CODEBODY_STORAGE_KEYS) {
    assert.ok(CODEBODY_COLLECTION_META[key]?.label, `Missing label for ${key}`);
  }
});

test('normalizeSnapshotData migrates legacy keys without overwriting canonical keys', () => {
  const normalized = normalizeSnapshotData({
    chatMessages: [{ id: 'old-msg' }],
    dailyActivities: [{ id: 'old-act' }],
    kanbanBoard: { board1: { id: 'board1' } },
    messages: [{ id: 'canonical-msg' }],
  });

  assert.deepEqual(normalized['messages'], [{ id: 'canonical-msg' }]);
  assert.deepEqual(normalized['daily-activities'], [{ id: 'old-act' }]);
  assert.deepEqual(normalized['kanban-boards'], { board1: { id: 'board1' } });
});

test('isValidCodebodySnapshot validates schema structure accurately', () => {
  assert.equal(isValidCodebodySnapshot(null), false);
  assert.equal(isValidCodebodySnapshot({ version: 0, data: {} }), false);
  assert.equal(isValidCodebodySnapshot({ version: 1, data: [] }), false);
  assert.equal(
    isValidCodebodySnapshot({
      version: 2,
      exportedAt: '2026-01-01T00:00:00.000Z',
      source: 'codebody-web',
      data: { users: [] },
    }),
    true
  );
});

test('summarizeDatabaseSnapshot counts array, boolean map, and Interland progress collections', () => {
  const snapshot: CodebodyDatabaseSnapshot = {
    version: 2,
    exportedAt: '2026-01-01T00:00:00.000Z',
    source: 'codebody-web',
    data: {
      users: [{ id: 'u1' }, { id: 'u2' }, { id: 'u3' }],
      classes: [{ id: 'c1' }, { id: 'c2' }],
      enabledGoogleIntegrations: { drive: true, sheets: true, forms: false },
      studentInterlandProgress: {
        'student-1': { completedKingdoms: ['kind', 'reality'] },
        'student-2': { completedKingdoms: ['mindful'] },
      },
    },
  };

  const summary = summarizeDatabaseSnapshot(snapshot);
  const byKey = new Map(summary.collections.map((c) => [c.key, c]));

  assert.equal(byKey.get('users')?.count, 3);
  assert.equal(byKey.get('classes')?.count, 2);
  assert.equal(byKey.get('enabledGoogleIntegrations')?.count, 2);
  assert.equal(byKey.get('studentInterlandProgress')?.count, 3);
  assert.equal(summary.populatedCollections, 4);
  assert.equal(summary.totalRecords, 10);
});

test('diffDatabaseSnapshots detects modified collections ignoring object key order', () => {
  const synced: CodebodyDatabaseSnapshot = {
    version: 2,
    exportedAt: '2026-01-01T00:00:00.000Z',
    source: 'codebody-web',
    data: {
      users: [{ id: 'u1', name: 'Ana' }],
      enabledGoogleIntegrations: { drive: true, sheets: false },
      timetableLessons: [{ id: 'l1', subject: 'Matemática' }],
    },
  };

  const sameDifferentOrder: CodebodyDatabaseSnapshot = {
    version: 2,
    exportedAt: '2026-01-02T00:00:00.000Z',
    source: 'codebody-web',
    data: {
      users: [{ name: 'Ana', id: 'u1' }],
      enabledGoogleIntegrations: { sheets: false, drive: true },
      timetableLessons: [{ subject: 'Matemática', id: 'l1' }],
    },
  };

  assert.equal(diffDatabaseSnapshots(sameDifferentOrder, synced).hasChanges, false);

  const modified: CodebodyDatabaseSnapshot = {
    ...synced,
    data: {
      ...synced.data,
      timetableLessons: [
        { id: 'l1', subject: 'Matemática' },
        { id: 'l2', subject: 'Física' },
      ],
      studentInterlandProgress: {
        'student-1': { completedKingdoms: ['kind'] },
      },
    },
  };

  const diff = diffDatabaseSnapshots(modified, synced);
  assert.equal(diff.hasChanges, true);
  assert.deepEqual(diff.changedKeys, [
    'timetableLessons',
    'studentInterlandProgress',
  ]);
  assert.deepEqual(diff.changedLabels, [
    'Horários Escolares',
    'Prédio 3D & Interland',
  ]);
});

test('mergeUserIntoSnapshot avoids duplicating existing user by email and appends new users', () => {
  const existingUser: User = {
    id: 'user-1',
    name: 'Prof. Roniere',
    email: 'roniere@escola.com',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-teacher.jpg',
    schoolId: 'org-1',
    schoolName: 'Escola Genkit',
  };

  const baseSnapshot: CodebodyDatabaseSnapshot = {
    version: 2,
    exportedAt: '2026-01-01T00:00:00.000Z',
    source: 'codebody-web',
    data: { users: [existingUser] },
  };

  const sameEmailMerge = mergeUserIntoSnapshot(baseSnapshot, {
    ...existingUser,
    id: 'google-999',
    email: 'RONIERE@ESCOLA.COM',
    avatar: 'https://example.com/photo.jpg',
  });

  assert.equal(sameEmailMerge.added, false);
  assert.equal((sameEmailMerge.snapshot.data.users as User[]).length, 1);
  assert.equal(sameEmailMerge.resolvedUser.id, 'user-1');
  assert.equal(sameEmailMerge.resolvedUser.avatar, 'https://example.com/photo.jpg');

  const newUser: User = {
    id: 'google-new',
    name: 'Nova Coordenadora',
    email: 'coord@escola.com',
    accountType: 'organization',
    role: 'admin',
    avatar: '/images/avatar-admin.jpg',
  };

  const appended = mergeUserIntoSnapshot(baseSnapshot, newUser);
  assert.equal(appended.added, true);
  assert.equal((appended.snapshot.data.users as User[]).length, 2);
  assert.equal(appended.resolvedUser.email, 'coord@escola.com');
});
