'use client';

import { useState, useEffect, useMemo } from 'react';
import { DateRange } from 'react-day-picker';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { PerformanceChart } from '@/components/performance/performance-chart';
import { AttendanceChart } from '@/components/performance/attendance-chart';
import { Skeleton } from '@/components/ui/skeleton';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User, ClassContent, AttendanceRecord } from '@/lib/types';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { BarChartHorizontal } from 'lucide-react';
import { LearningTimeChart } from '@/components/performance/learning-time-chart';
import { CourseProgressSummary } from '@/components/performance/course-progress-summary';
import { useToast } from '@/hooks/use-toast';
import { RescheduleDialog } from '@/components/performance/reschedule-dialog';

export default function PerformancePage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [date, setDate] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [isRescheduleDialogOpen, setIsRescheduleDialogOpen] = useState(false);
  const [lessonToReschedule, setLessonToReschedule] =
    useState<ClassContent | null>(null);

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
    setLoading(false);
  }, []);

  const availableClasses = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin' || currentUser.accountType === 'individual') {
      return classes;
    }
    if (currentUser.role === 'teacher') {
      return classes.filter((c) => c.teacherId === currentUser.id);
    }
    return [];
  }, [classes, currentUser]);

  const selectedClass = useMemo(() => {
    return availableClasses.find((c) => c.id === selectedClassId);
  }, [selectedClassId, availableClasses]);

  const selectedStudent = useMemo(() => {
    return selectedClass?.students.find((s) => s.id === selectedStudentId);
  }, [selectedClass, selectedStudentId]);

  const studentsInClass = useMemo(() => {
    return selectedClass?.students || [];
  }, [selectedClass]);

  // Reset student when class changes
  useEffect(() => {
    setSelectedStudentId('');
  }, [selectedClassId]);

  const {
    performanceData,
    attendanceData,
    learningTimeData,
    courseProgress,
    makeupLessons,
  } = useMemo(() => {
    if (!selectedClass || !selectedStudentId) {
      return {
        performanceData: [],
        attendanceData: { present: 0, absent: 0, late: 0 },
        learningTimeData: [],
        courseProgress: 0,
        makeupLessons: [],
      };
    }
    
    const validContents = selectedClass.contents.filter(
      (content) => content.start && !isNaN(new Date(content.start).getTime())
    );

    const dateFrom = date?.from ?? new Date('1970-01-01');
    const dateTo = date?.to ?? new Date();

    const attendanceInRange = selectedClass.attendance.filter((att) => {
      const attDate = new Date(att.date.replace(/-/g, '/'));
      return attDate >= dateFrom && attDate <= dateTo;
    });

    const presentOrLateDates = new Set(
      attendanceInRange
        .filter((att) =>
          att.records.some(
            (rec) =>
              rec.studentId === selectedStudentId &&
              (rec.status === 'present' || rec.status === 'late')
          )
        )
        .map((att) => att.date)
    );

    const sortedContents = [...validContents]
      .filter((content) => {
        const contentDate = new Date(content.start);
        return contentDate >= dateFrom && contentDate <= dateTo;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    let classLessonCount = 0;
    let studentLessonCount = 0;
    const performanceData = sortedContents.map((content) => {
      classLessonCount++;
      const contentDateStr = format(new Date(content.start), 'yyyy-MM-dd');
      if (presentOrLateDates.has(contentDateStr)) {
        studentLessonCount++;
      }
      return {
        date: new Date(content.start).toLocaleDateString('pt-BR', {
          month: 'short',
          day: 'numeric',
        }),
        'Progresso da Turma': classLessonCount,
        'Progresso do Aluno': studentLessonCount,
      };
    });

    const attendanceRecords = attendanceInRange
      .flatMap((att) => att.records)
      .filter((rec) => rec.studentId === selectedStudentId);

    const attendanceData = {
      present: attendanceRecords.filter((r) => r.status === 'present').length,
      absent: attendanceRecords.filter((r) => r.status === 'absent').length,
      late: attendanceRecords.filter((r) => r.status === 'late').length,
    };
    
    const learningTimeByType = attendanceInRange.reduce(
      (acc, attendanceDay) => {
        const studentRecord = attendanceDay.records.find(
          (r) => r.studentId === selectedStudentId
        );

        if (!studentRecord || studentRecord.status === 'absent') {
          return acc;
        }

        const lessonsOnDay = validContents.filter(
          (c) => format(new Date(c.start), 'yyyy-MM-dd') === attendanceDay.date
        );

        lessonsOnDay.forEach((lesson) => {
          const lessonStart = new Date(lesson.start);
          const lessonEnd = new Date(lesson.end);
          let durationMinutes = 0;
          let effectiveStartTime = lessonStart.getTime();

          if (studentRecord.status === 'late' && studentRecord.arrivalTime) {
              const arrivalDate = new Date(lessonStart);
              const [hours, minutes] = studentRecord.arrivalTime.split(':').map(Number);
              arrivalDate.setHours(hours, minutes, 0, 0);
              effectiveStartTime = Math.max(arrivalDate.getTime(), lessonStart.getTime());
          }
          
          if (effectiveStartTime < lessonEnd.getTime()) {
              durationMinutes = (lessonEnd.getTime() - effectiveStartTime) / (1000 * 60);
          }
          
          if (durationMinutes > 0) {
            if (!acc[lesson.type]) {
              acc[lesson.type] = 0;
            }
            acc[lesson.type] += durationMinutes;
          }
        });

        return acc;
      },
      {} as Record<ClassContent['type'], number>
    );

    const typeLabels: Record<ClassContent['type'], string> = {
      Event: 'Eventos',
      Text: 'Textos',
      Link: 'Links',
      Upload: 'Uploads',
    };

    const learningTimeData = Object.entries(learningTimeByType).map(
      ([type, minutes]) => ({
        name: typeLabels[type as ClassContent['type']] || type,
        'Tempo (horas)': parseFloat((minutes / 60).toFixed(2)),
      })
    );
    
    const allAttendanceRecordsForStudent = selectedClass.attendance.flatMap(
      (att) =>
        att.records.filter((rec) => rec.studentId === selectedStudentId)
    );

    const totalDaysWithScheduledContent = new Set(validContents.map(c => format(new Date(c.start), 'yyyy-MM-dd'))).size;

    const presentDays = allAttendanceRecordsForStudent.filter(
      (r) => r.status === 'present' || r.status === 'late'
    ).length;

    const courseProgress =
      totalDaysWithScheduledContent > 0
        ? Math.round((presentDays / totalDaysWithScheduledContent) * 100)
        : 0;

    const absentDates = selectedClass.attendance
      .filter((att) =>
        att.records.some(
          (rec) =>
            rec.studentId === selectedStudentId && rec.status === 'absent'
        )
      )
      .map((att) => att.date);

    const makeupLessons = validContents.filter((content) => {
      const contentDate = format(new Date(content.start), 'yyyy-MM-dd');
      return absentDates.includes(contentDate);
    });

    return {
      performanceData,
      attendanceData,
      learningTimeData,
      courseProgress,
      makeupLessons,
    };
  }, [selectedClass, selectedStudentId, date]);

  const handleRescheduleRequest = (lesson: ClassContent) => {
    setLessonToReschedule(lesson);
    setIsRescheduleDialogOpen(true);
  };

  const handleRescheduleConfirm = (lesson: ClassContent, newStart: Date) => {
    if (!selectedClass || !selectedStudent) return;

    const originalStart = new Date(lesson.start);
    const originalEnd = new Date(lesson.end);
    const duration = originalEnd.getTime() - originalStart.getTime();

    const newEnd = new Date(newStart.getTime() + duration);

    const newLesson: ClassContent = {
      id: `makeup-${Date.now()}`,
      title: `Reposição: ${lesson.title}`,
      type: 'Event',
      description: `Aula de reposição para ${
        selectedStudent.name
      }, referente ao conteúdo perdido em ${format(originalStart, 'P', {
        locale: ptBR,
      })}.`,
      start: newStart.toISOString(),
      end: newEnd.toISOString(),
      color: '#8b5cf6', // violet
    };

    const updatedClasses = classes.map((c) => {
      if (c.id === selectedClassId) {
        return {
          ...c,
          contents: [...c.contents, newLesson],
        };
      }
      return c;
    });

    setClasses(updatedClasses);

    toast({
      title: 'Aula de Reposição Agendada!',
      description: `A aula "${newLesson.title}" foi adicionada ao calendário para ${format(
        newStart,
        'P, HH:mm',
        { locale: ptBR }
      )}.`,
    });

    setIsRescheduleDialogOpen(false);
    setLessonToReschedule(null);
  };

  if (loading) {
    return (
      <div className="container mx-auto space-y-6 p-4 sm:p-6 md:p-8">
        <Skeleton className="h-10 w-72" />
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-10 w-80" />
        </div>
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <>
      <div className="container mx-auto p-4 sm:p-6 md:p-8">
        <div className="mb-6">
          <h1 className="font-headline text-3xl font-bold text-primary">
            Painel de Desempenho
          </h1>
          <p className="mt-1 text-muted-foreground">
            Analise o progresso e a frequência dos alunos.
          </p>
        </div>

        <div className="mb-8 flex flex-wrap items-end gap-4 rounded-lg border bg-card p-4">
          <div className="grid flex-grow gap-2 sm:flex-grow-0">
            <Label htmlFor="class-selector">Selecione a Turma</Label>
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger
                className="w-full sm:w-[220px]"
                id="class-selector"
              >
                <SelectValue placeholder="Selecione uma turma" />
              </SelectTrigger>
              <SelectContent>
                {availableClasses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid flex-grow gap-2 sm:flex-grow-0">
            <Label htmlFor="student-selector">Selecione o Aluno</Label>
            <Select
              value={selectedStudentId}
              onValueChange={setSelectedStudentId}
              disabled={!selectedClassId}
            >
              <SelectTrigger
                className="w-full sm:w-[220px]"
                id="student-selector"
              >
                <SelectValue placeholder="Selecione um aluno" />
              </SelectTrigger>
              <SelectContent>
                {studentsInClass.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid flex-grow gap-2 sm:flex-grow-0">
            <Label htmlFor="date-range-picker">Selecione o Período</Label>
            <DateRangePicker date={date} onDateChange={setDate} />
          </div>
        </div>

        {selectedClassId && selectedStudentId ? (
          <div className="space-y-6">
            <CourseProgressSummary
              progress={courseProgress}
              makeupLessons={makeupLessons}
              onRescheduleRequest={handleRescheduleRequest}
            />
            <PerformanceChart data={performanceData} />
            <LearningTimeChart data={learningTimeData} />
            <AttendanceChart data={attendanceData} />
          </div>
        ) : (
          <div className="flex h-96 flex-col items-center justify-center rounded-lg border-2 border-dashed bg-card text-center">
            <BarChartHorizontal className="h-16 w-16 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">
              Selecione uma Turma e um Aluno
            </h2>
            <p className="mt-1 text-muted-foreground">
              Escolha uma turma e um aluno para visualizar as análises de
              desempenho.
            </p>
          </div>
        )}
      </div>

      <RescheduleDialog
        isOpen={isRescheduleDialogOpen}
        onOpenChange={setIsRescheduleDialogOpen}
        lesson={lessonToReschedule}
        onConfirm={handleRescheduleConfirm}
      />
    </>
  );
}
