'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowLeft, BookOpen, Layers, Pencil, FolderX } from 'lucide-react';
import { ClassView } from '@/components/classes/class-view';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { TransferStudentDialog } from '@/components/classes/transfer-student-dialog';
import { EditClassDialog } from '@/components/dashboard/edit-class-dialog';
import { cn } from '@/lib/utils';
import {
  awardStudentActivityCompletion,
  findClassById,
  getClassSubjects,
  mergeStudentSubjectGrades,
  saveStudentSkillsInClass,
  transferStudentBetweenClasses,
  updateClassById,
} from '@/lib/class-management';
import type {
  ClassData,
  Student,
  ClassContent,
  AttendanceRecord,
  User,
  Attendance,
  StudentSkills,
} from '@/lib/types';

export default function ClassPage() {
  const params = useParams<{ id: string }>();
  const [allClasses, setAllClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [hydrated, setHydrated] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [studentToTransfer, setStudentToTransfer] = useState<Student | null>(
    null
  );
  const [isEditClassOpen, setIsEditClassOpen] = useState(false);
  const { toast } = useToast();

  // Wait until useLocalStorage has hydrated client-side data before evaluating missing class IDs
  useEffect(() => {
    setHydrated(true);
  }, []);

  const classData = useMemo(
    () => findClassById(allClasses, params?.id),
    [allClasses, params?.id]
  );

  const effectiveSubjects = useMemo(
    () => (classData ? getClassSubjects(classData) : []),
    [classData]
  );

  useEffect(() => {
    if (!classData || effectiveSubjects.length === 0) return;
    if (!selectedSubject || !effectiveSubjects.includes(selectedSubject)) {
      setSelectedSubject(effectiveSubjects[0]);
    }
  }, [classData, effectiveSubjects, selectedSubject]);

  const activeSubject = selectedSubject || effectiveSubjects[0] || 'Disciplina Geral';
  const currentClassId = classData?.id || '';

  const handleUpdateClass = (updatedClass: ClassData) => {
    setAllClasses((prev) =>
      updateClassById(prev, updatedClass.id, () => updatedClass)
    );
    toast({
      title: 'Turma atualizada',
      description: `As informações de "${updatedClass.name}" foram salvas.`,
    });
  };

  const handleAddStudent = (student: { name: string; avatar: string }) => {
    if (!currentClassId) return;
    const newStudent: Student = {
      id: `s-${Date.now()}`,
      name: student.name.trim(),
      avatar: student.avatar,
      skills: {},
      points: 0,
      subjectPoints: {},
      grades: {},
    };
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => ({
        ...cls,
        students: [...(cls.students || []), newStudent],
      }))
    );
    toast({
      title: 'Aluno adicionado',
      description: `${newStudent.name} foi matriculado na turma.`,
    });
  };

  const handleEditStudent = (updatedStudent: Student) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => ({
        ...cls,
        students: (cls.students || []).map((s) =>
          s.id === updatedStudent.id ? updatedStudent : s
        ),
      }))
    );
    toast({ title: 'Sucesso!', description: 'O aluno foi atualizado.' });
  };

  const handleDeleteStudent = (studentId: string) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => {
        const newAttendance = (cls.attendance || []).reduce((acc, day) => {
          const updatedRecords = (day.records || []).filter(
            (r) => r.studentId !== studentId
          );
          if (updatedRecords.length > 0) {
            acc.push({ ...day, records: updatedRecords });
          }
          return acc;
        }, [] as Attendance[]);

        return {
          ...cls,
          students: (cls.students || []).filter((s) => s.id !== studentId),
          attendance: newAttendance,
        };
      })
    );
    toast({ title: 'Aluno removido', variant: 'destructive' });
  };

  const handleConfirmTransferStudent = (destinationClassId: string) => {
    if (!studentToTransfer || !currentClassId) return;
    const targetClass = allClasses.find((c) => c.id === destinationClassId);
    setAllClasses((prev) => {
      const { classes: nextClasses } = transferStudentBetweenClasses(
        prev,
        studentToTransfer.id,
        currentClassId,
        destinationClassId
      );
      return nextClasses;
    });
    toast({
      title: 'Aluno transferido',
      description: `${studentToTransfer.name} foi movido para ${targetClass?.name || 'a nova turma'}.`,
    });
    setStudentToTransfer(null);
  };

  const handleAddContent = (content: Omit<ClassContent, 'id'>) => {
    if (!currentClassId) return;
    const newContent: ClassContent = {
      ...content,
      id: `c-${Date.now()}`,
      subject: content.subject || activeSubject,
    };
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => ({
        ...cls,
        contents: [...(cls.contents || []), newContent],
      }))
    );
    toast({
      title: 'Plano salvo',
      description: `"${newContent.title}" foi adicionado à agenda da turma.`,
    });
  };

  const handleEditContent = (updatedContent: ClassContent) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => ({
        ...cls,
        contents: (cls.contents || []).map((c) =>
          c.id === updatedContent.id ? updatedContent : c
        ),
      }))
    );
    toast({
      title: 'Plano atualizado',
      description: `"${updatedContent.title}" foi salvo.`,
    });
  };

  const handleDeleteContent = (contentId: string) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => ({
        ...cls,
        contents: (cls.contents || []).filter((c) => c.id !== contentId),
      }))
    );
    toast({ title: 'Plano excluído', variant: 'destructive' });
  };

  const handleSaveAttendance = (date: string, records: AttendanceRecord[]) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => {
        const currentAttendance = cls.attendance || [];
        const attendanceIndex = currentAttendance.findIndex(
          (a) => a.date === date
        );
        const updatedAttendance = [...currentAttendance];
        if (attendanceIndex > -1) {
          updatedAttendance[attendanceIndex] = { date, records };
        } else {
          updatedAttendance.push({ date, records });
        }
        return { ...cls, attendance: updatedAttendance };
      })
    );
    toast({ title: 'Sucesso!', description: 'A frequência foi salva.' });
  };

  const handleSaveStudentSkills = (studentId: string, skills: StudentSkills) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      saveStudentSkillsInClass(prev, currentClassId, studentId, skills)
    );
    toast({ title: 'Habilidades salvas!' });
  };

  const handleSaveStudentPoints = (studentId: string, pointsToAdd: number) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      updateClassById(prev, currentClassId, (cls) => ({
        ...cls,
        students: (cls.students || []).map((student) => {
          if (student.id !== studentId) return student;
          const subjectPoints = student.subjectPoints || {};
          const currentPoints = subjectPoints[activeSubject] || 0;
          return {
            ...student,
            subjectPoints: {
              ...subjectPoints,
              [activeSubject]: currentPoints + pointsToAdd,
            },
            points: (student.points || 0) + pointsToAdd,
          };
        }),
      }))
    );
  };

  const handleCompleteActivity = (
    studentId: string,
    activityId: string,
    pointsToAdd: number
  ) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      awardStudentActivityCompletion(
        prev,
        currentClassId,
        studentId,
        activityId,
        activeSubject,
        pointsToAdd
      )
    );
    toast({
      title: 'Atividade concluída',
      description: `+${pointsToAdd} pontos registrados para o aluno.`,
    });
  };

  const handleSaveStudentGrades = (
    studentId: string,
    grades: { [key: string]: number }
  ) => {
    if (!currentClassId) return;
    setAllClasses((prev) =>
      mergeStudentSubjectGrades(
        prev,
        currentClassId,
        studentId,
        activeSubject,
        grades
      )
    );
  };

  const formatSafeDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    const parsed = new Date(dateStr.replace(/-/g, '/'));
    if (Number.isNaN(parsed.getTime())) return '—';
    return format(parsed, 'dd/MM/yyyy');
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl p-6 sm:p-8 space-y-6">
        <Skeleton className="h-8 w-36 rounded-lg" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-[460px] w-full rounded-xl" />
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/50 text-muted-foreground">
          <FolderX className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-headline text-2xl font-bold text-foreground">
            Turma não encontrada
          </h1>
          <p className="text-sm text-muted-foreground">
            Esta turma pode ter sido removida ou ainda não foi sincronizada neste
            navegador.
          </p>
        </div>
        <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar ao painel principal
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 text-muted-foreground hover:text-foreground"
        >
          <Link href="/dashboard">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Voltar ao painel
          </Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsEditClassOpen(true)}
          className="gap-1.5 h-9 text-xs font-medium"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>Editar turma</span>
        </Button>
      </div>

      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            {classData.schoolName || 'Ambiente Privado'} ·{' '}
            {(classData.students || []).length}{' '}
            {(classData.students || []).length === 1 ? 'aluno' : 'alunos'}
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {classData.name}
          </h1>
        </div>

        <div
          role="group"
          aria-label="Disciplinas da turma"
          className="inline-flex flex-wrap gap-1 p-1 bg-muted/70 rounded-lg border border-border w-fit"
        >
          {effectiveSubjects.map((subject) => (
            <button
              key={subject}
              type="button"
              onClick={() => setSelectedSubject(subject)}
              className={cn(
                'px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap',
                activeSubject === subject
                  ? 'bg-card text-foreground shadow-sm border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>{subject}</span>
            </button>
          ))}
        </div>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Layers className="h-4 w-4 text-accent shrink-0" />
            <span>
              Disciplina ativa:{' '}
              <strong className="font-semibold text-foreground">
                {activeSubject}
              </strong>
            </span>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            Período letivo: {formatSafeDate(classData.startDate)} a{' '}
            {formatSafeDate(classData.endDate)}
          </span>
        </div>

        <ClassView
          classData={classData}
          selectedSubject={activeSubject}
          onAddStudent={handleAddStudent}
          onEditStudent={handleEditStudent}
          onDeleteStudent={handleDeleteStudent}
          onAddContent={handleAddContent}
          onEditContent={handleEditContent}
          onDeleteContent={handleDeleteContent}
          onSaveAttendance={handleSaveAttendance}
          onSaveStudentSkills={handleSaveStudentSkills}
          onTransferStudent={setStudentToTransfer}
          onSaveStudentPoints={handleSaveStudentPoints}
          onCompleteActivity={handleCompleteActivity}
          onSaveStudentGrades={handleSaveStudentGrades}
        />
      </section>

      <TransferStudentDialog
        isOpen={!!studentToTransfer}
        onOpenChange={(isOpen) => !isOpen && setStudentToTransfer(null)}
        student={studentToTransfer}
        classes={allClasses}
        users={users}
        currentClassId={classData.id}
        onSave={handleConfirmTransferStudent}
      />

      <EditClassDialog
        isOpen={isEditClassOpen}
        onOpenChange={setIsEditClassOpen}
        classData={classData}
        onSave={handleUpdateClass}
      />
    </div>
  );
}
