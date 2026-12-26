import type {
  ClassData,
  DayOfWeek,
  TimetableConflict,
  TimetableLesson,
  User,
} from './types';

export const DAYS_OF_WEEK: ReadonlyArray<{
  key: DayOfWeek;
  label: string;
  shortLabel: string;
  dayOffsetFromMonday: number;
}> = [
  { key: 'segunda', label: 'Segunda-feira', shortLabel: 'Seg', dayOffsetFromMonday: 0 },
  { key: 'terca', label: 'Terça-feira', shortLabel: 'Ter', dayOffsetFromMonday: 1 },
  { key: 'quarta', label: 'Quarta-feira', shortLabel: 'Qua', dayOffsetFromMonday: 2 },
  { key: 'quinta', label: 'Quinta-feira', shortLabel: 'Qui', dayOffsetFromMonday: 3 },
  { key: 'sexta', label: 'Sexta-feira', shortLabel: 'Sex', dayOffsetFromMonday: 4 },
  { key: 'sabado', label: 'Sábado', shortLabel: 'Sáb', dayOffsetFromMonday: 5 },
];

export const DEFAULT_TIME_SLOTS: ReadonlyArray<{
  label: string;
  startTime: string;
  endTime: string;
}> = [
  { label: '1ª Aula', startTime: '07:30', endTime: '08:20' },
  { label: '2ª Aula', startTime: '08:20', endTime: '09:10' },
  { label: '3ª Aula', startTime: '09:30', endTime: '10:20' },
  { label: '4ª Aula', startTime: '10:20', endTime: '11:10' },
  { label: '5ª Aula', startTime: '11:10', endTime: '12:00' },
  { label: '6ª Aula (Tarde)', startTime: '13:30', endTime: '14:20' },
  { label: '7ª Aula (Tarde)', startTime: '14:20', endTime: '15:10' },
  { label: '8ª Aula (Tarde)', startTime: '15:30', endTime: '16:20' },
];

export const DEFAULT_ROOMS: readonly string[] = [
  'Sala 101',
  'Sala 102',
  'Sala 103',
  'Lab. Informática',
  'LIED',
  'Sala Maker',
  'Lab. Ciências',
  'Auditório',
];

export const CLASS_LABEL_COLORS = [
  { bg: 'bg-indigo-500', soft: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300', hex: '#4f46e5' },
  { bg: 'bg-emerald-500', soft: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300', hex: '#10b981' },
  { bg: 'bg-amber-500', soft: 'bg-amber-500/12 text-amber-700 dark:text-amber-300', hex: '#f59e0b' },
  { bg: 'bg-sky-500', soft: 'bg-sky-500/12 text-sky-700 dark:text-sky-300', hex: '#0ea5e9' },
  { bg: 'bg-rose-500', soft: 'bg-rose-500/12 text-rose-700 dark:text-rose-300', hex: '#f43f5e' },
  { bg: 'bg-violet-500', soft: 'bg-violet-500/12 text-violet-700 dark:text-violet-300', hex: '#8b5cf6' },
] as const;

export function getClassLabelColor(classId: string, classes: ClassData[]) {
  const index = classes.findIndex((c) => c.id === classId);
  const safeIdx = index >= 0 ? index % CLASS_LABEL_COLORS.length : 0;
  return CLASS_LABEL_COLORS[safeIdx];
}

/**
 * Resolves a human-friendly Brazilian school period label (e.g. "1ª aula", "2ª aula")
 * based on startTime.
 */
export function getPeriodLabel(startTime: string): string {
  const exact = DEFAULT_TIME_SLOTS.find((s) => s.startTime === startTime);
  if (exact) return exact.label.replace(' (Tarde)', '').toLowerCase();

  const mins = timeToMinutes(startTime);
  if (mins === null) return 'Aula';
  if (mins < 8 * 60 + 10) return '1ª aula';
  if (mins < 9 * 60 + 10) return '2ª aula';
  if (mins < 10 * 60 + 15) return '3ª aula';
  if (mins < 11 * 60 + 5) return '4ª aula';
  if (mins < 12 * 60 + 30) return '5ª aula';
  if (mins < 14 * 60 + 15) return '6ª aula';
  if (mins < 15 * 60 + 15) return '7ª aula';
  return '8ª aula';
}

/**
 * Picks the next non-conflicting default time slot for a teacher on a given day.
 */
export function suggestNextSlotForTeacher(
  dayLessons: TimetableLesson[],
  teacherId: string
): { startTime: string; endTime: string } {
  const teacherLessons = dayLessons.filter((l) => l.teacherId === teacherId);
  for (const slot of DEFAULT_TIME_SLOTS) {
    const busy = teacherLessons.some((l) =>
      timesOverlap(l.startTime, l.endTime, slot.startTime, slot.endTime)
    );
    if (!busy) {
      return { startTime: slot.startTime, endTime: slot.endTime };
    }
  }
  return { startTime: '07:30', endTime: '08:20' };
}

export function getDayLabel(day: DayOfWeek): string {
  return DAYS_OF_WEEK.find((d) => d.key === day)?.label ?? day;
}

/**
 * Converts HH:mm string to total minutes since midnight. Returns null if invalid.
 */
export function timeToMinutes(hhmm: string): number | null {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

/**
 * Checks whether two time intervals [startA, endA) and [startB, endB) strictly overlap.
 * Adjacent intervals (e.g. 08:00-09:00 and 09:00-10:00) do NOT overlap.
 */
export function timesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);
  if (sA === null || eA === null || sB === null || eB === null) return false;
  if (eA <= sA || eB <= sB) return false;
  return sA < eB && sB < eA;
}

export function sortLessonsChronologically(
  lessons: TimetableLesson[]
): TimetableLesson[] {
  return [...lessons].sort((a, b) => {
    const startA = timeToMinutes(a.startTime) ?? Number.MAX_SAFE_INTEGER;
    const startB = timeToMinutes(b.startTime) ?? Number.MAX_SAFE_INTEGER;
    if (startA !== startB) return startA - startB;
    const endA = timeToMinutes(a.endTime) ?? Number.MAX_SAFE_INTEGER;
    const endB = timeToMinutes(b.endTime) ?? Number.MAX_SAFE_INTEGER;
    if (endA !== endB) return endA - endB;
    return a.order - b.order;
  });
}

/**
 * Validates the complete timetable across all 4 school scheduling rules:
 * 1. Teacher double-booked in two classes at the same time
 * 2. Class assigned two teachers simultaneously
 * 3. Room occupied by more than one class simultaneously
 * 4. Incomplete or time-inconsistent lesson entries
 */
export function validateTimetable(
  lessons: TimetableLesson[],
  teachers: User[],
  classes: ClassData[]
): TimetableConflict[] {
  const conflicts: TimetableConflict[] = [];
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  // Rule 4: Incomplete or inconsistent slots
  for (const lesson of lessons) {
    const missingFields: string[] = [];
    if (!lesson.teacherId?.trim()) missingFields.push('professor');
    if (!lesson.classId?.trim()) missingFields.push('turma');
    if (!lesson.subject?.trim()) missingFields.push('disciplina');
    if (!lesson.room?.trim()) missingFields.push('sala');
    if (!lesson.startTime?.trim() || !lesson.endTime?.trim()) {
      missingFields.push('horário');
    }

    if (missingFields.length > 0) {
      conflicts.push({
        id: `incomplete-${lesson.id}`,
        type: 'incomplete_slot',
        severity: 'warning',
        day: lesson.day,
        lessonIds: [lesson.id],
        message: `${getDayLabel(lesson.day)}: aula incompleta (faltando ${missingFields.join(', ')}).`,
      });
      continue;
    }

    const startMin = timeToMinutes(lesson.startTime);
    const endMin = timeToMinutes(lesson.endTime);
    if (startMin === null || endMin === null || endMin <= startMin) {
      const teacherName = teacherMap.get(lesson.teacherId) || 'Professor';
      conflicts.push({
        id: `invalid-time-${lesson.id}`,
        type: 'invalid_time',
        severity: 'error',
        day: lesson.day,
        lessonIds: [lesson.id],
        message: `${getDayLabel(lesson.day)}: horário inválido para ${teacherName} (${lesson.startTime}–${lesson.endTime}). O término deve ser posterior ao início.`,
      });
    }
  }

  // Pairwise comparisons grouped by day for Rules 1, 2, 3
  const byDay = new Map<DayOfWeek, TimetableLesson[]>();
  for (const lesson of lessons) {
    const list = byDay.get(lesson.day) || [];
    list.push(lesson);
    byDay.set(lesson.day, list);
  }

  for (const [day, dayLessons] of byDay.entries()) {
    const dayLabel = getDayLabel(day);
    for (let i = 0; i < dayLessons.length; i++) {
      for (let j = i + 1; j < dayLessons.length; j++) {
        const a = dayLessons[i];
        const b = dayLessons[j];

        if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) {
          continue;
        }

        // Rule 1: Same teacher in two classes/lessons at the same time
        if (a.teacherId && b.teacherId && a.teacherId === b.teacherId) {
          const teacherName = teacherMap.get(a.teacherId) || 'Professor';
          const classA = classMap.get(a.classId) || 'Turma';
          const classB = classMap.get(b.classId) || 'Turma';
          conflicts.push({
            id: `teacher-${a.id}-${b.id}`,
            type: 'teacher_double_booked',
            severity: 'error',
            day,
            lessonIds: [a.id, b.id],
            message: `${dayLabel} (${a.startTime}–${a.endTime}): ${teacherName} está alocado simultaneamente em ${classA} e ${classB}.`,
          });
        }

        // Rule 2: Same class with two different teachers simultaneously
        if (
          a.classId &&
          b.classId &&
          a.classId === b.classId &&
          a.teacherId !== b.teacherId
        ) {
          const className = classMap.get(a.classId) || 'Turma';
          const teacherA = teacherMap.get(a.teacherId) || 'Professor A';
          const teacherB = teacherMap.get(b.teacherId) || 'Professor B';
          conflicts.push({
            id: `class-${a.id}-${b.id}`,
            type: 'class_double_booked',
            severity: 'error',
            day,
            lessonIds: [a.id, b.id],
            message: `${dayLabel} (${a.startTime}–${a.endTime}): a turma ${className} está com dois professores ao mesmo tempo (${teacherA} e ${teacherB}).`,
          });
        }

        // Rule 3: Same room occupied by more than one class/lesson simultaneously
        const roomA = a.room?.trim().toLowerCase();
        const roomB = b.room?.trim().toLowerCase();
        if (roomA && roomB && roomA === roomB) {
          const classA = classMap.get(a.classId) || 'Turma A';
          const classB = classMap.get(b.classId) || 'Turma B';
          conflicts.push({
            id: `room-${a.id}-${b.id}`,
            type: 'room_conflict',
            severity: 'error',
            day,
            lessonIds: [a.id, b.id],
            message: `${dayLabel} (${a.startTime}–${a.endTime}): a sala "${a.room}" está ocupada simultaneamente por ${classA} e ${classB}.`,
          });
        }
      }
    }
  }

  return conflicts;
}

export interface TeacherBoardColumn {
  teacher: User;
  lessons: TimetableLesson[];
}

/**
 * Organizes a single day's lessons into Trello-style columns grouped by teacher,
 * sorted chronologically from earliest lesson to latest lesson.
 */
export function organizeDayIntoTeacherBoards(
  lessons: TimetableLesson[],
  day: DayOfWeek,
  teachers: User[],
  activeTeacherIds?: string[]
): TeacherBoardColumn[] {
  const dayLessons = lessons.filter((l) => l.day === day);
  const teacherIdsInDay = new Set(dayLessons.map((l) => l.teacherId));

  const includedTeachers = teachers.filter((teacher) => {
    if (activeTeacherIds && activeTeacherIds.includes(teacher.id)) return true;
    return teacherIdsInDay.has(teacher.id);
  });

  return includedTeachers.map((teacher) => {
    const teacherLessons = sortLessonsChronologically(
      dayLessons.filter((l) => l.teacherId === teacher.id)
    ).map((lesson, idx) => ({
      ...lesson,
      order: idx,
    }));

    return {
      teacher,
      lessons: teacherLessons,
    };
  });
}

/**
 * Moves a lesson card to a target teacher (or reorders within the same teacher's day list).
 */
export function reorderOrMoveLesson(
  lessons: TimetableLesson[],
  lessonId: string,
  targetTeacherId: string,
  targetIndex?: number
): TimetableLesson[] {
  const moving = lessons.find((l) => l.id === lessonId);
  if (!moving) return lessons;

  const remaining = lessons.filter((l) => l.id !== lessonId);
  const updatedMoving: TimetableLesson = {
    ...moving,
    teacherId: targetTeacherId,
  };

  const targetSiblingLessons = remaining
    .filter((l) => l.day === moving.day && l.teacherId === targetTeacherId)
    .sort((a, b) => a.order - b.order);

  const insertAt =
    typeof targetIndex === 'number'
      ? Math.max(0, Math.min(targetIndex, targetSiblingLessons.length))
      : targetSiblingLessons.length;

  targetSiblingLessons.splice(insertAt, 0, updatedMoving);

  const reindexedMap = new Map<string, TimetableLesson>();
  targetSiblingLessons.forEach((item, index) => {
    reindexedMap.set(item.id, { ...item, order: index });
  });

  // Also reindex source teacher if moved across teachers
  if (moving.teacherId !== targetTeacherId) {
    const sourceSiblings = remaining
      .filter((l) => l.day === moving.day && l.teacherId === moving.teacherId)
      .sort((a, b) => a.order - b.order);
    sourceSiblings.forEach((item, index) => {
      reindexedMap.set(item.id, { ...item, order: index });
    });
  }

  const unchanged = remaining.filter((l) => !reindexedMap.has(l.id));
  return [...unchanged, ...Array.from(reindexedMap.values())];
}

export function groupLessonsByDay(
  lessons: TimetableLesson[]
): Record<DayOfWeek, TimetableLesson[]> {
  const result: Record<DayOfWeek, TimetableLesson[]> = {
    segunda: [],
    terca: [],
    quarta: [],
    quinta: [],
    sexta: [],
    sabado: [],
  };

  for (const lesson of lessons) {
    if (result[lesson.day]) {
      result[lesson.day].push(lesson);
    }
  }

  for (const day of DAYS_OF_WEEK) {
    result[day.key] = sortLessonsChronologically(result[day.key]);
  }

  return result;
}

export function groupLessonsByTeacher(
  lessons: TimetableLesson[],
  teachers: User[]
): Array<{ teacher: User; lessons: TimetableLesson[] }> {
  return teachers.map((teacher) => ({
    teacher,
    lessons: lessons
      .filter((l) => l.teacherId === teacher.id)
      .sort((a, b) => {
        const dayA =
          DAYS_OF_WEEK.find((d) => d.key === a.day)?.dayOffsetFromMonday ?? 0;
        const dayB =
          DAYS_OF_WEEK.find((d) => d.key === b.day)?.dayOffsetFromMonday ?? 0;
        if (dayA !== dayB) return dayA - dayB;
        return (timeToMinutes(a.startTime) ?? 0) - (timeToMinutes(b.startTime) ?? 0);
      }),
  }));
}

export function groupLessonsByClass(
  lessons: TimetableLesson[],
  classes: ClassData[]
): Array<{ classItem: ClassData; lessons: TimetableLesson[] }> {
  return classes.map((classItem) => ({
    classItem,
    lessons: lessons
      .filter((l) => l.classId === classItem.id)
      .sort((a, b) => {
        const dayA =
          DAYS_OF_WEEK.find((d) => d.key === a.day)?.dayOffsetFromMonday ?? 0;
        const dayB =
          DAYS_OF_WEEK.find((d) => d.key === b.day)?.dayOffsetFromMonday ?? 0;
        if (dayA !== dayB) return dayA - dayB;
        return (timeToMinutes(a.startTime) ?? 0) - (timeToMinutes(b.startTime) ?? 0);
      }),
  }));
}

export interface ExportLessonRow {
  day: string;
  timeRange: string;
  teacher: string;
  className: string;
  subject: string;
  room: string;
}

export function buildTimetableExportRows(
  lessons: TimetableLesson[],
  teachers: User[],
  classes: ClassData[]
): ExportLessonRow[] {
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  const sorted = [...lessons].sort((a, b) => {
    const dayA =
      DAYS_OF_WEEK.find((d) => d.key === a.day)?.dayOffsetFromMonday ?? 0;
    const dayB =
      DAYS_OF_WEEK.find((d) => d.key === b.day)?.dayOffsetFromMonday ?? 0;
    if (dayA !== dayB) return dayA - dayB;
    return (timeToMinutes(a.startTime) ?? 0) - (timeToMinutes(b.startTime) ?? 0);
  });

  return sorted.map((l) => ({
    day: getDayLabel(l.day),
    timeRange: `${l.startTime} - ${l.endTime}`,
    teacher: teacherMap.get(l.teacherId) || 'Não definido',
    className: classMap.get(l.classId) || 'Não definida',
    subject: l.subject || 'Sem disciplina',
    room: l.room || 'Sem sala',
  }));
}

export function buildTimetableDocsText(
  lessons: TimetableLesson[],
  teachers: User[],
  classes: ClassData[],
  schoolName: string
): string {
  const rows = buildTimetableExportRows(lessons, teachers, classes);
  const lines: string[] = [
    `GRADE DE HORÁRIOS ESCOLARES — ${schoolName.toUpperCase()}`,
    `Gerado pelo Codebody em ${new Date().toLocaleDateString('pt-BR')}`,
    '',
  ];

  for (const dayMeta of DAYS_OF_WEEK) {
    const dayRows = rows.filter((r) => r.day === dayMeta.label);
    if (dayRows.length === 0) continue;
    lines.push(`=== ${dayMeta.label.toUpperCase()} ===`);
    for (const row of dayRows) {
      lines.push(
        `• ${row.timeRange} | ${row.teacher} | ${row.className} | ${row.subject} | Sala: ${row.room}`
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}
