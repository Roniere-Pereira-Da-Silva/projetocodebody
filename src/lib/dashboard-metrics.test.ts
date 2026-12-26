import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  getRouteBreadcrumb,
  buildSearchResults,
  formatGreetingName,
} from './dashboard-metrics';
import type { ClassData, User } from './types';

const sampleClasses: ClassData[] = [
  {
    id: 'c-active',
    name: '9º Ano A - Tecnologia',
    subjects: ['Algoritmos', 'Cultura Digital'],
    schoolName: 'Escola Genkit',
    schoolId: 'org-1',
    startDate: '2026-02-01',
    endDate: '2026-12-20',
    teacherId: 'teacher-1',
    students: [
      { id: 's1', name: 'Ana', avatar: '' },
      { id: 's2', name: 'Bruno', avatar: '' },
    ],
    contents: [
      {
        id: 'cnt-1',
        title: 'Introdução',
        type: 'Text',
        description: 'Aula 1',
        start: '2026-03-01T08:00:00',
        end: '2026-03-01T09:00:00',
        color: '#2563eb',
      },
    ],
    attendance: [
      {
        date: '2026-03-01',
        records: [
          { studentId: 's1', status: 'present' },
          { studentId: 's2', status: 'absent' },
        ],
      },
      {
        date: '2026-03-08',
        records: [
          { studentId: 's1', status: 'present' },
          { studentId: 's2', status: 'late', arrivalTime: '08:15' },
        ],
      },
    ],
  },
  {
    id: 'c-ended',
    name: 'Turma Encerrada 2024',
    subjects: ['Robótica'],
    schoolName: 'Escola Genkit',
    schoolId: 'org-1',
    startDate: '2024-02-01',
    endDate: '2024-12-15',
    teacherId: 'teacher-1',
    students: [{ id: 's3', name: 'Carlos', avatar: '' }],
    contents: [],
    attendance: [],
  },
];

test('computeDashboardMetrics handles empty list cleanly', () => {
  const result = computeDashboardMetrics([], new Date('2026-06-01'));
  assert.deepEqual(result, {
    totalClasses: 0,
    activeClasses: 0,
    totalStudents: 0,
    totalContents: 0,
    averageAttendanceRate: 0,
  });
});

test('computeDashboardMetrics calculates active classes, students, lessons, and attendance rate', () => {
  const result = computeDashboardMetrics(sampleClasses, new Date('2026-06-01'));
  assert.equal(result.totalClasses, 2);
  assert.equal(result.activeClasses, 1);
  assert.equal(result.totalStudents, 3);
  assert.equal(result.totalContents, 1);
  // Day 1: 50%, Day 2: 100% -> Average: 75%
  assert.equal(result.averageAttendanceRate, 75);
});

test('getRouteBreadcrumb resolves Portuguese section and title including trailing slashes', () => {
  assert.deepEqual(getRouteBreadcrumb('/dashboard/'), {
    section: 'Início',
    title: 'Painel Principal',
  });
  assert.deepEqual(getRouteBreadcrumb('/dashboard/grades/'), {
    section: 'Avaliação',
    title: 'Boletim de Notas',
  });
  assert.deepEqual(getRouteBreadcrumb('/dashboard/classes/class-1/'), {
    section: 'Turmas',
    title: 'Gestão da Turma',
  });
});

test('formatGreetingName preserves Portuguese honorifics with first name', () => {
  assert.equal(formatGreetingName('Prof. Ricardo Silva'), 'Prof. Ricardo');
  assert.equal(formatGreetingName('Ana Oliveira'), 'Ana');
  assert.equal(formatGreetingName('Dra. Mariana Costa'), 'Dra. Mariana');
});

test('buildSearchResults filters routes and scoped classes by query', () => {
  const teacher: User = {
    id: 'teacher-1',
    name: 'Prof. Ricardo',
    email: 'prof@codebody.com',
    accountType: 'organization',
    role: 'teacher',
    avatar: '',
    schoolId: 'org-1',
  };

  const gradeMatches = buildSearchResults('boletim', teacher, sampleClasses);
  assert.ok(gradeMatches.some((item) => item.href === '/dashboard/grades'));

  const classMatches = buildSearchResults('tecnologia', teacher, sampleClasses);
  assert.equal(classMatches.length, 1);
  assert.equal(classMatches[0].href, '/dashboard/classes/c-active');
});
