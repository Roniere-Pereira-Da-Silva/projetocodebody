import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCodebodyGemInstructions,
  buildEnrichedGeminiPrompt,
  buildSchoolContextMarkdown,
  importGeminiReplyIntoClass,
} from './gemini-bridge';
import type { ClassData, TimetableLesson, User } from './types';

const sampleTeacher: User = {
  id: 't-1',
  name: 'Profa. Carla Mendes',
  email: 'carla@escola.edu.br',
  role: 'teacher',
  accountType: 'organization',
  schoolId: 's-1',
};

const sampleClass: ClassData = {
  id: 'cls-1',
  name: '9º Ano Maker',
  schoolId: 's-1',
  teacherId: 't-1',
  subjects: ['Robótica', 'Matemática'],
  startDate: '2026-02-01',
  endDate: '2026-12-15',
  schedule: 'Seg e Qua 08:00',
  students: [{ id: 'stu-1', name: 'Lucas', points: 10 }],
  attendance: [],
  contents: [],
};

const sampleLesson: TimetableLesson = {
  id: 'l-1',
  day: 'segunda',
  teacherId: 't-1',
  classId: 'cls-1',
  subject: 'Robótica',
  startTime: '08:00',
  endTime: '08:50',
  room: 'Lab 01',
};

describe('gemini-bridge', () => {
  it('formats live school context markdown with classes, teachers, and timetable lessons', () => {
    const md = buildSchoolContextMarkdown({
      schoolName: 'Escola Modelo',
      userName: 'Profa. Carla Mendes',
      userRole: 'teacher',
      teachers: [sampleTeacher],
      classes: [sampleClass],
      lessons: [sampleLesson],
    });

    assert.ok(md.includes('Escola Modelo'));
    assert.ok(md.includes('9º Ano Maker'));
    assert.ok(md.includes('Robótica, Matemática'));
    assert.ok(md.includes('Profa. Carla Mendes'));
    assert.ok(md.includes('SEGUNDA 08:00-08:50'));
    assert.ok(md.includes('Lab 01'));
  });

  it('builds enriched prompt conditionally based on includeContext', () => {
    const input = {
      schoolName: 'Escola Modelo',
      userName: 'Carla',
      userRole: 'teacher' as const,
      teachers: [sampleTeacher],
      classes: [sampleClass],
      lessons: [sampleLesson],
    };

    const plain = buildEnrichedGeminiPrompt('Crie 3 questões.', input, false);
    assert.equal(plain, 'Crie 3 questões.');

    const enriched = buildEnrichedGeminiPrompt('Crie 3 questões.', input, true);
    assert.ok(enriched.includes('Crie 3 questões.'));
    assert.ok(enriched.includes('9º Ano Maker'));
    assert.ok(enriched.includes('português do Brasil'));
  });

  it('generates Gem instructions referencing Google Drive without requiring API keys', () => {
    const gem = buildCodebodyGemInstructions('Escola Estadual Genkit', 'admin');
    assert.ok(gem.gemName.includes('Escola Estadual Genkit'));
    assert.ok(gem.instructions.includes('@Google Drive'));
    assert.ok(gem.instructions.includes('codebody-database.json'));
  });

  it('imports a pasted Gemini reply into the target class immutably', () => {
    const { classes: updated, createdContent } = importGeminiReplyIntoClass(
      [sampleClass],
      {
        classId: 'cls-1',
        subject: 'Robótica',
        title: '',
        replyText: '# Sensores Ultrassônicos\nObjetivo: medir distâncias com Arduino.',
        type: 'Atividade',
        referenceDate: new Date('2026-05-10T10:00:00Z'),
      }
    );

    assert.ok(createdContent);
    assert.equal(createdContent!.title, 'Sensores Ultrassônicos');
    assert.equal(createdContent!.subject, 'Robótica');
    assert.equal(createdContent!.maxPoints, 5);
    assert.equal(updated[0].contents.length, 1);
    assert.equal(sampleClass.contents.length, 0);
  });
});
