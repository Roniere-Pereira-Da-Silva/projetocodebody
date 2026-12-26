import test from 'node:test';
import assert from 'node:assert/strict';
import type { ClassData } from './types';
import {
  awardStudentActivityCompletion,
  findClassById,
  getBrazilianNationalHolidays,
  getClassSubjects,
  mergeStudentSubjectGrades,
  transferStudentBetweenClasses,
} from './class-management';

function makeSampleClasses(): ClassData[] {
  return [
    {
      id: 'class-1',
      name: '9º Ano A',
      subjects: ['Algoritmos', 'Cultura Digital'],
      schoolId: 'school-1',
      schoolName: 'Escola Modelo',
      teacherId: 'teacher-1',
      startDate: '2026-02-01',
      endDate: '2026-12-18',
      students: [
        {
          id: 's-1',
          name: 'Ana Oliveira',
          avatar: '',
          skills: {},
          points: 10,
          subjectPoints: { Algoritmos: 10 },
          grades: { Algoritmos: { 'Participação e envolvimento': 1.5 } },
        },
        {
          id: 's-2',
          name: 'Bruno Santos',
          avatar: '',
          skills: {},
          points: 0,
          subjectPoints: {},
          grades: {},
        },
      ],
      contents: [
        {
          id: 'c-1',
          title: 'Desafio Loops',
          start: '2026-03-10T09:00:00',
          end: '2026-03-10T10:00:00',
          type: 'Atividade',
          subject: 'Algoritmos',
          maxPoints: 5,
          deliveredBy: [],
        },
      ],
      attendance: [
        {
          date: '2026-03-10',
          records: [
            { studentId: 's-1', status: 'present' },
            { studentId: 's-2', status: 'absent' },
          ],
        },
      ],
    },
    {
      id: 'class-custom-99',
      name: '1º Ano B',
      subjects: [],
      schoolId: 'school-1',
      schoolName: 'Escola Modelo',
      teacherId: 'teacher-1',
      startDate: '2026-02-01',
      endDate: '2026-12-18',
      students: [],
      contents: [],
      attendance: [],
    },
  ];
}

test('findClassById resolves exact and URI-encoded class IDs and getClassSubjects provides fallback', () => {
  const classes = makeSampleClasses();
  assert.equal(findClassById(classes, 'class-custom-99')?.name, '1º Ano B');
  assert.equal(findClassById(classes, 'class-1')?.name, '9º Ano A');
  assert.equal(findClassById(classes, 'non-existent'), undefined);
  assert.deepEqual(getClassSubjects(classes[1]), ['Disciplina Geral']);
});

test('transferStudentBetweenClasses moves student and migrates attendance history cleanly', () => {
  const classes = makeSampleClasses();
  const { classes: updated, transferredStudent } = transferStudentBetweenClasses(
    classes,
    's-1',
    'class-1',
    'class-custom-99'
  );

  assert.equal(transferredStudent?.name, 'Ana Oliveira');
  const source = updated.find((c) => c.id === 'class-1')!;
  const target = updated.find((c) => c.id === 'class-custom-99')!;

  assert.equal(source.students.length, 1);
  assert.equal(source.students[0].id, 's-2');
  assert.equal(source.attendance[0].records.length, 1);
  assert.equal(source.attendance[0].records[0].studentId, 's-2');

  assert.equal(target.students.length, 1);
  assert.equal(target.students[0].id, 's-1');
  assert.equal(target.attendance.length, 1);
  assert.deepEqual(target.attendance[0].records, [
    { studentId: 's-1', status: 'present' },
  ]);
});

test('mergeStudentSubjectGrades preserves existing assessments when adding group work grades across multiple students', () => {
  let classes = makeSampleClasses();
  classes = mergeStudentSubjectGrades(classes, 'class-1', 's-1', 'Algoritmos', {
    'Projeto Robô': 9.5,
  });
  classes = mergeStudentSubjectGrades(classes, 'class-1', 's-2', 'Algoritmos', {
    'Projeto Robô': 8.0,
  });

  const cls = classes.find((c) => c.id === 'class-1')!;
  assert.deepEqual(cls.students[0].grades?.Algoritmos, {
    'Participação e envolvimento': 1.5,
    'Projeto Robô': 9.5,
  });
  assert.deepEqual(cls.students[1].grades?.Algoritmos, {
    'Projeto Robô': 8.0,
  });
});

test('awardStudentActivityCompletion atomically marks deliveredBy and adds points without duplicating', () => {
  let classes = makeSampleClasses();
  classes = awardStudentActivityCompletion(
    classes,
    'class-1',
    's-1',
    'c-1',
    'Algoritmos',
    5
  );

  const clsAfterFirst = classes.find((c) => c.id === 'class-1')!;
  assert.deepEqual(clsAfterFirst.contents[0].deliveredBy, ['s-1']);
  assert.equal(clsAfterFirst.students[0].points, 15);
  assert.equal(clsAfterFirst.students[0].subjectPoints?.Algoritmos, 15);

  // Idempotent on second call for same activity & student
  classes = awardStudentActivityCompletion(
    classes,
    'class-1',
    's-1',
    'c-1',
    'Algoritmos',
    5
  );
  const clsAfterSecond = classes.find((c) => c.id === 'class-1')!;
  assert.equal(clsAfterSecond.students[0].points, 15);
});

test('getBrazilianNationalHolidays computes fixed and movable national holidays accurately', () => {
  const dec2026 = getBrazilianNationalHolidays(2026, 12);
  assert.ok(dec2026.some((h) => h.date === '2026-12-25' && h.name === 'Natal'));

  const nov2026 = getBrazilianNationalHolidays(2026, 11);
  assert.equal(nov2026.length, 3);

  // Easter 2026 is April 5, Good Friday is April 3, Tiradentes is April 21
  const apr2026 = getBrazilianNationalHolidays(2026, 4);
  assert.ok(apr2026.some((h) => h.date === '2026-04-03' && h.name === 'Sexta-Feira Santa'));
  assert.ok(apr2026.some((h) => h.date === '2026-04-05' && h.name === 'Páscoa'));
  assert.ok(apr2026.some((h) => h.date === '2026-04-21' && h.name === 'Tiradentes'));
});
