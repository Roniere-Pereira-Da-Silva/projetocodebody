import test from 'node:test';
import assert from 'node:assert/strict';
import {
  timeToMinutes,
  timesOverlap,
  validateTimetable,
  organizeDayIntoTeacherBoards,
  reorderOrMoveLesson,
  buildTimetableExportRows,
} from './timetable-engine';
import type { ClassData, TimetableLesson, User } from './types';

const teachers: User[] = [
  {
    id: 't1',
    name: 'Prof. Ricardo Silva',
    email: 'ricardo@escola.com',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-teacher.jpg',
    discipline: 'Tecnologia',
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
];

const classes: ClassData[] = [
  {
    id: 'c1',
    name: '9º Ano A',
    subjects: ['Algoritmos', 'Matemática'],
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
    subjects: ['Informática', 'Física'],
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

test('timeToMinutes parses valid times and rejects invalid ones', () => {
  assert.equal(timeToMinutes('07:30'), 450);
  assert.equal(timeToMinutes('23:59'), 1439);
  assert.equal(timeToMinutes('25:00'), null);
  assert.equal(timeToMinutes('invalid'), null);
});

test('timesOverlap treats adjacent periods as non-overlapping and overlapping periods as conflicting', () => {
  assert.equal(timesOverlap('07:30', '08:20', '08:20', '09:10'), false);
  assert.equal(timesOverlap('07:30', '08:20', '08:00', '08:50'), true);
  assert.equal(timesOverlap('09:00', '10:00', '09:00', '10:00'), true);
});

test('validateTimetable detects all 4 school scheduling conflict categories', () => {
  const lessons: TimetableLesson[] = [
    // Teacher double booked: t1 in c1 and c2 at 08:00-09:00
    {
      id: 'l1',
      day: 'segunda',
      teacherId: 't1',
      classId: 'c1',
      subject: 'Algoritmos',
      room: 'Sala 101',
      startTime: '08:00',
      endTime: '09:00',
      order: 0,
    },
    {
      id: 'l2',
      day: 'segunda',
      teacherId: 't1',
      classId: 'c2',
      subject: 'Informática',
      room: 'Sala 102',
      startTime: '08:30',
      endTime: '09:30',
      order: 1,
    },
    // Class double booked AND Room conflict: t2 also in c1 and Sala 101 at 08:00-09:00
    {
      id: 'l3',
      day: 'segunda',
      teacherId: 't2',
      classId: 'c1',
      subject: 'Matemática',
      room: 'Sala 101',
      startTime: '08:00',
      endTime: '09:00',
      order: 0,
    },
    // Incomplete lesson (missing room)
    {
      id: 'l4',
      day: 'terca',
      teacherId: 't2',
      classId: 'c2',
      subject: 'Física',
      room: '',
      startTime: '10:00',
      endTime: '11:00',
      order: 0,
    },
    // Invalid time range (end before start)
    {
      id: 'l5',
      day: 'quarta',
      teacherId: 't1',
      classId: 'c1',
      subject: 'Algoritmos',
      room: 'LIED',
      startTime: '11:00',
      endTime: '10:00',
      order: 0,
    },
  ];

  const conflicts = validateTimetable(lessons, teachers, classes);
  const types = new Set(conflicts.map((c) => c.type));

  assert.equal(types.has('teacher_double_booked'), true);
  assert.equal(types.has('class_double_booked'), true);
  assert.equal(types.has('room_conflict'), true);
  assert.equal(types.has('incomplete_slot'), true);
  assert.equal(types.has('invalid_time'), true);
});

test('organizeDayIntoTeacherBoards sorts teacher lessons chronologically', () => {
  const lessons: TimetableLesson[] = [
    {
      id: 'late',
      day: 'segunda',
      teacherId: 't1',
      classId: 'c2',
      subject: 'Informática',
      room: 'LIED',
      startTime: '10:20',
      endTime: '11:10',
      order: 0,
    },
    {
      id: 'early',
      day: 'segunda',
      teacherId: 't1',
      classId: 'c1',
      subject: 'Algoritmos',
      room: 'Sala 101',
      startTime: '07:30',
      endTime: '08:20',
      order: 1,
    },
  ];

  const boards = organizeDayIntoTeacherBoards(lessons, 'segunda', teachers);
  assert.equal(boards.length, 1);
  assert.deepEqual(
    boards[0].lessons.map((l) => l.id),
    ['early', 'late']
  );
  assert.equal(boards[0].lessons[0].order, 0);
  assert.equal(boards[0].lessons[1].order, 1);
});

test('reorderOrMoveLesson moves a lesson across teachers and updates order', () => {
  const lessons: TimetableLesson[] = [
    {
      id: 'a',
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
      id: 'b',
      day: 'segunda',
      teacherId: 't2',
      classId: 'c2',
      subject: 'Matemática',
      room: 'Sala 102',
      startTime: '08:20',
      endTime: '09:10',
      order: 0,
    },
  ];

  const updated = reorderOrMoveLesson(lessons, 'a', 't2', 0);
  const t2Lessons = updated
    .filter((l) => l.teacherId === 't2')
    .sort((x, y) => x.order - y.order);
  assert.deepEqual(
    t2Lessons.map((l) => l.id),
    ['a', 'b']
  );
});

test('buildTimetableExportRows orders lessons by weekday then startTime', () => {
  const lessons: TimetableLesson[] = [
    {
      id: 'fri',
      day: 'sexta',
      teacherId: 't2',
      classId: 'c2',
      subject: 'Física',
      room: 'Lab. Ciências',
      startTime: '09:30',
      endTime: '10:20',
      order: 0,
    },
    {
      id: 'mon',
      day: 'segunda',
      teacherId: 't1',
      classId: 'c1',
      subject: 'Algoritmos',
      room: 'Sala 101',
      startTime: '07:30',
      endTime: '08:20',
      order: 0,
    },
  ];

  const rows = buildTimetableExportRows(lessons, teachers, classes);
  assert.equal(rows[0].day, 'Segunda-feira');
  assert.equal(rows[1].day, 'Sexta-feira');
  assert.equal(rows[0].teacher, 'Prof. Ricardo Silva');
});

import {
  getPeriodLabel,
  getClassLabelColor,
  suggestNextSlotForTeacher,
} from './timetable-engine';

test('getPeriodLabel maps school times to Portuguese period names', () => {
  assert.equal(getPeriodLabel('07:30'), '1ª aula');
  assert.equal(getPeriodLabel('08:20'), '2ª aula');
  assert.equal(getPeriodLabel('09:30'), '3ª aula');
  assert.equal(getPeriodLabel('13:30'), '6ª aula');
});

test('suggestNextSlotForTeacher picks first available non-overlapping period', () => {
  const existing: TimetableLesson[] = [
    {
      id: 'x1',
      day: 'segunda',
      teacherId: 't1',
      classId: 'c1',
      subject: 'Algoritmos',
      room: 'Sala 101',
      startTime: '07:30',
      endTime: '08:20',
      order: 0,
    },
  ];
  const next = suggestNextSlotForTeacher(existing, 't1');
  assert.equal(next.startTime, '08:20');
  assert.equal(next.endTime, '09:10');
});

test('getClassLabelColor returns deterministic color metadata for classes', () => {
  const color1 = getClassLabelColor('c1', classes);
  const color2 = getClassLabelColor('c2', classes);
  assert.notEqual(color1.hex, color2.hex);
});
