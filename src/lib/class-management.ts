import type {
  Attendance,
  AttendanceRecord,
  ClassContent,
  ClassData,
  Student,
  StudentSkills,
} from './types';

/**
 * Resolves a class by route param ID safely (handles URI encoding & whitespace).
 */
export function findClassById(
  classes: ClassData[],
  rawId: string | string[] | undefined
): ClassData | undefined {
  if (!rawId || !Array.isArray(classes)) return undefined;
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!idStr) return undefined;
  let decoded = idStr.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // keep raw trimmed value
  }
  return classes.find((c) => c.id === decoded || c.id === idStr);
}

/**
 * Safely returns the effective subjects list for a class, guaranteeing at least one active subject.
 */
export function getClassSubjects(classData: ClassData): string[] {
  const valid = (classData.subjects || []).map((s) => s.trim()).filter(Boolean);
  return valid.length > 0 ? valid : ['Disciplina Geral'];
}

/**
 * Immutably updates a single class inside the classes array.
 */
export function updateClassById(
  classes: ClassData[],
  classId: string,
  updater: (cls: ClassData) => ClassData
): ClassData[] {
  return classes.map((cls) => (cls.id === classId ? updater(cls) : cls));
}

/**
 * Transfers a student and all of their attendance history from one class to another.
 */
export function transferStudentBetweenClasses(
  classes: ClassData[],
  studentId: string,
  fromClassId: string,
  toClassId: string
): { classes: ClassData[]; transferredStudent: Student | null } {
  if (!studentId || !fromClassId || !toClassId || fromClassId === toClassId) {
    return { classes, transferredStudent: null };
  }

  const sourceClass = classes.find((c) => c.id === fromClassId);
  const targetClass = classes.find((c) => c.id === toClassId);
  if (!sourceClass || !targetClass) {
    return { classes, transferredStudent: null };
  }

  const student = sourceClass.students.find((s) => s.id === studentId);
  if (!student) {
    return { classes, transferredStudent: null };
  }

  // Extract student's attendance entries by date from source class
  const studentAttendanceByDate = new Map<string, AttendanceRecord>();
  for (const day of sourceClass.attendance || []) {
    const rec = (day.records || []).find((r) => r.studentId === studentId);
    if (rec) {
      studentAttendanceByDate.set(day.date, { ...rec });
    }
  }

  const nextClasses = classes.map((cls) => {
    if (cls.id === fromClassId) {
      const nextAttendance = (cls.attendance || []).reduce<Attendance[]>(
        (acc, day) => {
          const remaining = (day.records || []).filter(
            (r) => r.studentId !== studentId
          );
          if (remaining.length > 0) {
            acc.push({ ...day, records: remaining });
          }
          return acc;
        },
        []
      );

      return {
        ...cls,
        students: cls.students.filter((s) => s.id !== studentId),
        attendance: nextAttendance,
      };
    }

    if (cls.id === toClassId) {
      const alreadyInTarget = cls.students.some((s) => s.id === studentId);
      const nextStudents = alreadyInTarget
        ? cls.students
        : [...cls.students, student];

      const mergedAttendance: Attendance[] = (cls.attendance || []).map(
        (day) => {
          const migrated = studentAttendanceByDate.get(day.date);
          if (!migrated) return day;
          studentAttendanceByDate.delete(day.date);
          const hasExisting = (day.records || []).some(
            (r) => r.studentId === studentId
          );
          return {
            ...day,
            records: hasExisting
              ? day.records.map((r) =>
                  r.studentId === studentId ? migrated : r
                )
              : [...(day.records || []), migrated],
          };
        }
      );

      for (const [date, record] of studentAttendanceByDate.entries()) {
        mergedAttendance.push({ date, records: [record] });
      }

      return {
        ...cls,
        students: nextStudents,
        attendance: mergedAttendance,
      };
    }

    return cls;
  });

  return { classes: nextClasses, transferredStudent: student };
}

/**
 * Merges a grade patch into a student's subject grades without clobbering other assessments.
 */
export function mergeStudentSubjectGrades(
  classes: ClassData[],
  classId: string,
  studentId: string,
  subject: string,
  gradePatch: Record<string, number>
): ClassData[] {
  const effectiveSubject = subject.trim() || 'Disciplina Geral';
  return updateClassById(classes, classId, (cls) => ({
    ...cls,
    students: cls.students.map((student) => {
      if (student.id !== studentId) return student;
      const allGrades = student.grades || {};
      const existingSubjectGrades = allGrades[effectiveSubject] || {};
      return {
        ...student,
        grades: {
          ...allGrades,
          [effectiveSubject]: {
            ...existingSubjectGrades,
            ...gradePatch,
          },
        },
      };
    }),
  }));
}

/**
 * Atomically marks an activity as delivered by a student AND awards points in a single state update.
 */
export function awardStudentActivityCompletion(
  classes: ClassData[],
  classId: string,
  studentId: string,
  activityId: string,
  subject: string,
  pointsToAdd: number
): ClassData[] {
  const effectiveSubject = subject.trim() || 'Disciplina Geral';
  return updateClassById(classes, classId, (cls) => {
    let alreadyDelivered = false;
    const nextContents: ClassContent[] = (cls.contents || []).map((content) => {
      if (content.id !== activityId) return content;
      const delivered = content.deliveredBy || [];
      if (delivered.includes(studentId)) {
        alreadyDelivered = true;
        return content;
      }
      return {
        ...content,
        deliveredBy: [...delivered, studentId],
      };
    });

    if (alreadyDelivered) {
      return cls;
    }

    const nextStudents = cls.students.map((student) => {
      if (student.id !== studentId) return student;
      const subjectPoints = student.subjectPoints || {};
      const currentSubj = subjectPoints[effectiveSubject] || 0;
      return {
        ...student,
        subjectPoints: {
          ...subjectPoints,
          [effectiveSubject]: currentSubj + pointsToAdd,
        },
        points: (student.points || 0) + pointsToAdd,
      };
    });

    return {
      ...cls,
      contents: nextContents,
      students: nextStudents,
    };
  });
}

/**
 * Updates a student's cognitive skills inside a class cleanly.
 */
export function saveStudentSkillsInClass(
  classes: ClassData[],
  classId: string,
  studentId: string,
  skills: StudentSkills
): ClassData[] {
  return updateClassById(classes, classId, (cls) => ({
    ...cls,
    students: cls.students.map((s) =>
      s.id === studentId ? { ...s, skills: { ...skills } } : s
    ),
  }));
}

/**
 * Computes Easter Sunday for a given Gregorian year (Anonymous Gregorian algorithm).
 */
function computeEasterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function addUtcDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function formatUtcIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Deterministic official Brazilian national holidays for a given year & month (1-12).
 * Used as a zero-error, instant calendar source (and fallback when Gemini API key is not configured).
 */
export function getBrazilianNationalHolidays(
  year: number,
  month: number
): Array<{ date: string; name: string }> {
  const padMonth = String(month).padStart(2, '0');
  const fixed: Array<{ month: number; day: string; name: string }> = [
    { month: 1, day: '01', name: 'Confraternização Universal' },
    { month: 4, day: '21', name: 'Tiradentes' },
    { month: 5, day: '01', name: 'Dia do Trabalho' },
    { month: 9, day: '07', name: 'Independência do Brasil' },
    { month: 10, day: '12', name: 'Nossa Senhora Aparecida' },
    { month: 11, day: '02', name: 'Finados' },
    { month: 11, day: '15', name: 'Proclamação da República' },
    { month: 11, day: '20', name: 'Dia da Consciência Negra' },
    { month: 12, day: '25', name: 'Natal' },
  ];

  const easter = computeEasterDate(year);
  const movable = [
    { date: addUtcDays(easter, -47), name: 'Carnaval' },
    { date: addUtcDays(easter, -2), name: 'Sexta-Feira Santa' },
    { date: easter, name: 'Páscoa' },
    { date: addUtcDays(easter, 60), name: 'Corpus Christi' },
  ];

  const results: Array<{ date: string; name: string }> = [];

  for (const item of fixed) {
    if (item.month === month) {
      results.push({ date: `${year}-${padMonth}-${item.day}`, name: item.name });
    }
  }

  for (const item of movable) {
    if (item.date.getUTCMonth() + 1 === month) {
      results.push({ date: formatUtcIsoDate(item.date), name: item.name });
    }
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}
