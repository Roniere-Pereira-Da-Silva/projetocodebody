import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCubicBezierPath,
  buildDayMindMapLayout,
  buildWeeklyMindMapLayout,
  projectWeeklyTimetable,
} from './whimsical-mindmap';
import { validateTimetable } from './timetable-engine';
import type { ClassData, TimetableLesson, User } from './types';

const teachers: User[] = [
  {
    id: 't1',
    name: 'Prof. Ricardo Silva',
    email: 'ricardo@escola.com',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-teacher.jpg',
    discipline: 'Algoritmos',
    schoolId: 'org-1',
  },
  {
    id: 't2',
    name: 'Profa. Camila Ferreira',
    email: 'camila@escola.com',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-student-ana.jpg',
    discipline: 'Matemática',
    schoolId: 'org-1',
  },
  {
    id: 't3',
    name: 'Prof. Lucas Mendes',
    email: 'lucas@escola.com',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-teacher.jpg',
    discipline: 'Física',
    schoolId: 'org-1',
  },
];

const classes: ClassData[] = [
  {
    id: 'c1',
    name: '9º Ano A',
    subjects: ['Algoritmos', 'Matemática', 'Física'],
    schoolName: 'Escola Genkit',
    schoolId: 'org-1',
    startDate: '2026-02-01',
    endDate: '2026-12-18',
    students: [],
    contents: [],
    attendance: [],
    teacherId: 't1',
  },
  {
    id: 'c2',
    name: '1º Ano B',
    subjects: ['Informática', 'Matemática', 'Física'],
    schoolName: 'Escola Genkit',
    schoolId: 'org-1',
    startDate: '2026-02-01',
    endDate: '2026-12-18',
    students: [],
    contents: [],
    attendance: [],
    teacherId: 't2',
  },
];

const mondayLessons: TimetableLesson[] = [
  {
    id: 'l1',
    day: 'segunda',
    teacherId: 't1',
    classId: 'c1',
    subject: 'Algoritmos',
    room: 'Sala 101',
    startTime: '07:30',
    endTime: '08:20',
    order: 0,
  },
  {
    id: 'l2',
    day: 'segunda',
    teacherId: 't1',
    classId: 'c2',
    subject: 'Informática',
    room: 'Lab. Informática',
    startTime: '08:20',
    endTime: '09:10',
    order: 1,
  },
  {
    id: 'l3',
    day: 'segunda',
    teacherId: 't2',
    classId: 'c2',
    subject: 'Matemática',
    room: 'Sala 102',
    startTime: '07:30',
    endTime: '08:20',
    order: 0,
  },
];

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

test('buildCubicBezierPath emits valid horizontal SVG cubic curve', () => {
  const path = buildCubicBezierPath(100, 200, 300, 350);
  assert.match(path, /^M 100 200 C \d+ 200, \d+ 350, 300 350$/);
});

test('buildDayMindMapLayout places radial branches on both sides with zero node overlap', () => {
  const layout = buildDayMindMapLayout({
    day: 'segunda',
    teachers,
    activeTeacherIds: ['t1', 't2', 't3'],
    dayLessons: mondayLessons,
    classes,
    conflicts: [],
    orientation: 'radial',
    collapsedIds: new Set(),
  });

  const sides = new Set(layout.nodes.map((n) => n.side));
  assert.equal(sides.has('center'), true);
  assert.equal(sides.has('left'), true);
  assert.equal(sides.has('right'), true);
  assert.equal(layout.edges.length, layout.nodes.length - 1);

  for (let i = 0; i < layout.nodes.length; i++) {
    for (let j = i + 1; j < layout.nodes.length; j++) {
      assert.equal(
        boxesOverlap(layout.nodes[i], layout.nodes[j]),
        false,
        `Nodes ${layout.nodes[i].id} and ${layout.nodes[j].id} overlap`
      );
    }
  }
});

test('buildWeeklyMindMapLayout builds 3-tier weekly tree and respects collapsed day branches', () => {
  const expanded = buildWeeklyMindMapLayout({
    schoolName: 'Escola Genkit',
    teachers,
    allLessons: mondayLessons,
    classes,
    conflicts: [],
    orientation: 'radial',
    collapsedIds: new Set(),
  });

  const collapsed = buildWeeklyMindMapLayout({
    schoolName: 'Escola Genkit',
    teachers,
    allLessons: mondayLessons,
    classes,
    conflicts: [],
    orientation: 'radial',
    collapsedIds: new Set(['day:segunda']),
  });

  assert.ok(
    expanded.nodes.some((n) => n.id === 'lesson:l1'),
    'Expanded weekly map should render lesson leaves'
  );
  assert.equal(
    collapsed.nodes.some((n) => n.id === 'lesson:l1'),
    false,
    'Collapsed day branch should hide descendant lessons'
  );

  // Verify zero overlap in full weekly radial layout
  for (let i = 0; i < expanded.nodes.length; i++) {
    for (let j = i + 1; j < expanded.nodes.length; j++) {
      assert.equal(
        boxesOverlap(expanded.nodes[i], expanded.nodes[j]),
        false,
        `Weekly nodes ${expanded.nodes[i].id} and ${expanded.nodes[j].id} overlap`
      );
    }
  }
});

test('projectWeeklyTimetable replicates and rotates Monday onto Tue-Fri with zero conflicts', () => {
  const replicated = projectWeeklyTimetable({
    existingLessons: mondayLessons,
    sourceDay: 'segunda',
    targetDays: ['terca', 'quarta', 'quinta', 'sexta'],
    teachers,
    classes,
    mode: 'replicate',
    replaceTargetDays: true,
    schoolId: 'org-1',
  });

  assert.equal(replicated.addedLessons.length, mondayLessons.length * 4);
  assert.equal(replicated.skippedCount, 0);
  assert.equal(
    validateTimetable(replicated.nextLessons, teachers, classes).length,
    0
  );

  const rotated = projectWeeklyTimetable({
    existingLessons: mondayLessons,
    sourceDay: 'segunda',
    targetDays: ['terca', 'quarta', 'quinta', 'sexta'],
    teachers,
    classes,
    mode: 'rotate',
    replaceTargetDays: true,
    schoolId: 'org-1',
  });

  assert.ok(rotated.addedLessons.length >= 8);
  assert.equal(
    validateTimetable(rotated.nextLessons, teachers, classes).length,
    0
  );
});

test('projectWeeklyTimetable auto-balance fills empty week cleanly without conflicts', () => {
  const balanced = projectWeeklyTimetable({
    existingLessons: [],
    sourceDay: 'segunda',
    targetDays: ['segunda', 'terca', 'quarta', 'quinta', 'sexta'],
    teachers,
    classes,
    mode: 'auto-balance',
    replaceTargetDays: false,
    schoolId: 'org-1',
  });

  assert.ok(balanced.addedLessons.length >= 15);
  assert.equal(
    validateTimetable(balanced.nextLessons, teachers, classes).length,
    0
  );
});
