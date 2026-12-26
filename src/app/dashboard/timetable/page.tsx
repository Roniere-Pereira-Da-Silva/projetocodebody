'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Columns3,
  GitBranch,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MindMapBuilder } from '@/components/timetable/mind-map-builder';
import { TrelloBoardsView } from '@/components/timetable/trello-boards-view';
import { ScheduleViewsPanel } from '@/components/timetable/schedule-views-panel';
import { LessonEditorDialog } from '@/components/timetable/lesson-editor-dialog';
import { WeeklyProjectionDialog } from '@/components/timetable/weekly-projection-dialog';
import { ValidationPanel } from '@/components/timetable/validation-panel';
import {
  WorkspaceConfirmDialog,
  type WorkspaceConfirmAction,
} from '@/components/google/google-signin-button';
import useLocalStorage from '@/hooks/use-local-storage';
import useDatabase from '@/hooks/use-database';
import { useToast } from '@/hooks/use-toast';
import {
  DEFAULT_ENABLED_INTEGRATIONS,
  mockClasses,
  mockTimetableLessons,
  mockUsers,
} from '@/lib/data';
import type {
  ClassData,
  DayOfWeek,
  EnabledGoogleIntegrations,
  TimetableLesson,
  User,
} from '@/lib/types';
import {
  buildTimetableDocsText,
  buildTimetableExportRows,
  DAYS_OF_WEEK,
  getDayLabel,
  reorderOrMoveLesson,
  sortLessonsChronologically,
  suggestNextSlotForTeacher,
  validateTimetable,
} from '@/lib/timetable-engine';
import {
  exportTimetableToExcel,
  exportTimetableToPdf,
} from '@/lib/timetable-export';
import {
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
} from '@/lib/google-workspace';
import {
  exportRowsToGoogleSheets,
  exportSummaryToGoogleDocs,
} from '@/lib/google-drive-db';
import { cn } from '@/lib/utils';

type WorkspaceTab = 'mindmap' | 'trello' | 'views';

export default function TimetableCentralPage() {
  const [currentUser] = useLocalStorage<User | null>('currentUser', null);
  const [users, setUsers] = useLocalStorage<User[]>('users', mockUsers);
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [lessons, setLessons] = useDatabase<TimetableLesson[]>(
    'timetableLessons',
    mockTimetableLessons
  );
  const [enabledIntegrations] = useDatabase<EnabledGoogleIntegrations>(
    'enabledGoogleIntegrations',
    DEFAULT_ENABLED_INTEGRATIONS
  );

  const { toast } = useToast();

  const [selectedDay, setSelectedDay] = React.useState<DayOfWeek>('segunda');
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>('mindmap');
  const [manualBranchesByDay, setManualBranchesByDay] = React.useState<
    Partial<Record<DayOfWeek, string[]>>
  >({});

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingLesson, setEditingLesson] = React.useState<TimetableLesson | null>(
    null
  );
  const [defaultTeacherId, setDefaultTeacherId] = React.useState<
    string | undefined
  >(undefined);
  const [editorDay, setEditorDay] = React.useState<DayOfWeek>('segunda');
  const [weeklyProjectionOpen, setWeeklyProjectionOpen] = React.useState(false);

  const [confirmAction, setConfirmAction] =
    React.useState<WorkspaceConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = React.useState(false);
  const [aiGeneratingDay, setAiGeneratingDay] = React.useState(false);

  // Scoped school teachers & classes (never duplicate existing records)
  const scopedTeachers = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.accountType === 'individual') {
      return [currentUser];
    }
    return users.filter(
      (u) =>
        u.role === 'teacher' &&
        (!currentUser.schoolId || u.schoolId === currentUser.schoolId)
    );
  }, [users, currentUser]);

  const scopedClasses = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.accountType === 'individual') {
      return classes.filter((c) => c.teacherId === currentUser.id);
    }
    return classes.filter(
      (c) => !currentUser.schoolId || c.schoolId === currentUser.schoolId
    );
  }, [classes, currentUser]);

  const scopedLessons = React.useMemo(() => {
    if (!currentUser) return [];
    return lessons.filter((l) => {
      if (currentUser.accountType === 'individual') {
        return l.teacherId === currentUser.id;
      }
      return !l.schoolId || l.schoolId === currentUser.schoolId;
    });
  }, [lessons, currentUser]);

  const dayLessons = React.useMemo(
    () => scopedLessons.filter((l) => l.day === selectedDay),
    [scopedLessons, selectedDay]
  );

  const allConflicts = React.useMemo(
    () => validateTimetable(scopedLessons, scopedTeachers, scopedClasses),
    [scopedLessons, scopedTeachers, scopedClasses]
  );

  const dayConflicts = React.useMemo(
    () => allConflicts.filter((c) => c.day === selectedDay),
    [allConflicts, selectedDay]
  );

  const activeTeacherIdsForDay = React.useMemo(() => {
    const set = new Set<string>(manualBranchesByDay[selectedDay] || []);
    dayLessons.forEach((l) => set.add(l.teacherId));
    return Array.from(set);
  }, [manualBranchesByDay, selectedDay, dayLessons]);

  const canEdit = Boolean(currentUser && currentUser.role !== 'student');

  const schoolName = currentUser?.schoolName || 'Minha Unidade Escolar';

  if (currentUser?.role === 'student') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="font-headline text-2xl font-bold text-foreground">
          Acesso restrito à coordenação escolar
        </h1>
        <p className="text-sm text-muted-foreground">
          A Central de Horários é destinada a coordenadores e professores para
          organizar a grade semanal da escola.
        </p>
        <Button asChild variant="outline">
          <Link href="/dashboard">Voltar ao início</Link>
        </Button>
      </div>
    );
  }

  const handleAddTeacherBranch = (teacherId: string, dayOverride?: DayOfWeek) => {
    const targetDay = dayOverride || selectedDay;
    setManualBranchesByDay((prev) => {
      const current = prev[targetDay] || [];
      if (current.includes(teacherId)) return prev;
      return {
        ...prev,
        [targetDay]: [...current, teacherId],
      };
    });
  };

  const handleRemoveTeacherBranch = (teacherId: string) => {
    setManualBranchesByDay((prev) => ({
      ...prev,
      [selectedDay]: (prev[selectedDay] || []).filter((id) => id !== teacherId),
    }));
  };

  const handleOpenAddLesson = (teacherId?: string, dayOverride?: DayOfWeek) => {
    setEditingLesson(null);
    setDefaultTeacherId(teacherId);
    setEditorDay(dayOverride || selectedDay);
    setEditorOpen(true);
  };

  const handleOpenEditLesson = (lesson: TimetableLesson) => {
    setEditingLesson(lesson);
    setDefaultTeacherId(lesson.teacherId);
    setEditorDay(lesson.day);
    setEditorOpen(true);
  };

  const handleSaveLesson = (
    payload: Omit<TimetableLesson, 'id' | 'order'>,
    existingId?: string
  ) => {
    if (existingId) {
      setLessons((prev) =>
        prev.map((l) => (l.id === existingId ? { ...l, ...payload } : l))
      );
      toast({
        title: 'Aula atualizada',
        description: `${payload.subject} (${payload.startTime}–${payload.endTime}) salva na grade.`,
      });
      return;
    }

    const existingTeacherDayCount = lessons.filter(
      (l) => l.day === payload.day && l.teacherId === payload.teacherId
    ).length;

    const newLesson: TimetableLesson = {
      ...payload,
      id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      order: existingTeacherDayCount,
      schoolId: currentUser?.schoolId,
    };

    setLessons((prev) => [...prev, newLesson]);
    handleAddTeacherBranch(payload.teacherId);
    toast({
      title: 'Aula adicionada ao mapa',
      description: `${payload.subject} alocada em ${getDayLabel(payload.day)}.`,
    });
  };

  const handleDeleteLesson = (lessonId: string) => {
    setLessons((prev) => prev.filter((l) => l.id !== lessonId));
    toast({
      title: 'Aula removida',
      description: 'O horário foi atualizado automaticamente.',
    });
  };

  const handleMoveLesson = (
    lessonId: string,
    targetTeacherId: string,
    targetIndex?: number,
    targetDay?: DayOfWeek
  ) => {
    setLessons((prev) => {
      const moving = prev.find((l) => l.id === lessonId);
      if (!moving) return prev;
      const prepared =
        targetDay && targetDay !== moving.day
          ? prev.map((l) => (l.id === lessonId ? { ...l, day: targetDay } : l))
          : prev;
      return reorderOrMoveLesson(prepared, lessonId, targetTeacherId, targetIndex);
    });
  };

  const handleDuplicateLesson = (lesson: TimetableLesson) => {
    const sameDayLessons = scopedLessons.filter((l) => l.day === lesson.day);
    const nextSlot = suggestNextSlotForTeacher(sameDayLessons, lesson.teacherId);
    const existingCount = lessons.filter(
      (l) => l.day === lesson.day && l.teacherId === lesson.teacherId
    ).length;
    const copy: TimetableLesson = {
      ...lesson,
      id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      startTime: nextSlot.startTime,
      endTime: nextSlot.endTime,
      order: existingCount,
    };
    setLessons((prev) => [...prev, copy]);
    toast({
      title: 'Aula duplicada',
      description: `${lesson.subject} alocada em ${nextSlot.startTime}–${nextSlot.endTime}.`,
    });
  };

  const handleDropPaletteOnTeacher = (
    teacherId: string,
    payload:
      | { kind: 'class'; classId: string }
      | { kind: 'subject'; subject: string; classId?: string },
    targetDayOverride?: DayOfWeek
  ) => {
    const targetDay = targetDayOverride || selectedDay;
    const targetClass =
      payload.kind === 'class'
        ? scopedClasses.find((c) => c.id === payload.classId)
        : scopedClasses.find((c) => c.id === payload.classId) ||
          scopedClasses[0];

    const subjectName =
      payload.kind === 'subject'
        ? payload.subject
        : targetClass?.subjects[0] || 'Aula Geral';

    const targetDayLessons = scopedLessons.filter((l) => l.day === targetDay);
    const nextSlot = suggestNextSlotForTeacher(targetDayLessons, teacherId);
    const existingCount = lessons.filter(
      (l) => l.day === targetDay && l.teacherId === teacherId
    ).length;

    const newLesson: TimetableLesson = {
      id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      day: targetDay,
      teacherId,
      classId: targetClass?.id || '',
      subject: subjectName,
      room: 'Sala 101',
      startTime: nextSlot.startTime,
      endTime: nextSlot.endTime,
      lessonCount: 1,
      order: existingCount,
      schoolId: currentUser?.schoolId,
    };

    setLessons((prev) => [...prev, newLesson]);
    handleAddTeacherBranch(teacherId, targetDay);
    toast({
      title: 'Aula criada por arrastar e soltar',
      description: `${subjectName} (${nextSlot.startTime}–${nextSlot.endTime}) adicionada em ${getDayLabel(targetDay)}.`,
    });
  };

  const handleApplyWeeklyProjection = (
    nextScopedLessons: TimetableLesson[],
    addedCount: number,
    targetDays: DayOfWeek[]
  ) => {
    setLessons((prev) => {
      const outsideScope = prev.filter((l) => {
        if (currentUser?.accountType === 'individual') {
          return l.teacherId !== currentUser.id;
        }
        return Boolean(l.schoolId && currentUser?.schoolId && l.schoolId !== currentUser.schoolId);
      });
      return [...outsideScope, ...nextScopedLessons];
    });
    toast({
      title: 'Horários semanais projetados',
      description: `${addedCount} nova(s) aula(s) distribuída(s) sem conflitos em ${targetDays
        .map((d) => getDayLabel(d).split('-')[0])
        .join(', ')}.`,
    });
  };

  const handleCreateTeacher = (name: string, discipline: string) => {
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '');
    const newTeacher: User = {
      id: `teacher-${Date.now()}`,
      name,
      email: `${slug || 'docente'}.${Date.now().toString().slice(-3)}@codebody.com`,
      password: '123',
      accountType: currentUser?.accountType || 'organization',
      role: 'teacher',
      avatar: '/images/avatar-teacher.jpg',
      discipline,
      schoolId: currentUser?.schoolId || 'org-1',
      schoolName: currentUser?.schoolName || schoolName,
    };
    setUsers((prev) => [...prev, newTeacher]);
    handleAddTeacherBranch(newTeacher.id);
    toast({
      title: 'Professor cadastrado',
      description: `${name} adicionado à equipe e conectado em ${getDayLabel(selectedDay)}.`,
    });
  };

  const handleUpdateTeacher = (
    teacherId: string,
    name: string,
    discipline: string
  ) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === teacherId ? { ...u, name, discipline } : u))
    );
    toast({
      title: 'Professor atualizado',
      description: `Dados de ${name} salvos na escola.`,
    });
  };

  const handleCreateClass = (name: string, subject: string) => {
    const newClass: ClassData = {
      id: `class-${Date.now()}`,
      name,
      subjects: [subject],
      schoolName: currentUser?.schoolName || schoolName,
      schoolId: currentUser?.schoolId || 'org-1',
      startDate: '2026-02-02',
      endDate: '2026-12-18',
      teacherId: scopedTeachers[0]?.id || currentUser?.id || 'teacher-1',
      students: [],
      contents: [],
      attendance: [],
    };
    setClasses((prev) => [...prev, newClass]);
    toast({
      title: 'Turma cadastrada',
      description: `${name} já está disponível para arrastar no mapa mental.`,
    });
  };

  const handleUpdateClass = (classId: string, name: string) => {
    setClasses((prev) =>
      prev.map((c) => (c.id === classId ? { ...c, name } : c))
    );
    toast({
      title: 'Turma atualizada',
      description: `Nome alterado para ${name}.`,
    });
  };

  const handleAddSubject = (classId: string, subject: string) => {
    setClasses((prev) =>
      prev.map((c) => {
        if (c.id !== classId) return c;
        const exists = c.subjects.some(
          (s) => s.toLowerCase() === subject.toLowerCase()
        );
        return exists ? c : { ...c, subjects: [...c.subjects, subject] };
      })
    );
    toast({
      title: 'Disciplina adicionada',
      description: `${subject} pronta para arrastar ou clicar no mapa.`,
    });
  };

  const handleGenerateDayWithGemini = async () => {
    if (scopedTeachers.length === 0 || scopedClasses.length === 0) {
      toast({
        title: 'Cadastre professores e turmas primeiro',
        description:
          'Adicione ao menos um professor e uma turma na barra lateral para o Gemini montar a grade.',
        variant: 'destructive',
      });
      return;
    }

    setAiGeneratingDay(true);
    try {
      const response = await fetch('/api/gemini/timetable/generate/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: selectedDay,
          dayLabel: getDayLabel(selectedDay),
          teachers: scopedTeachers.map((t) => ({
            id: t.id,
            name: t.name,
            discipline: t.discipline,
          })),
          classes: scopedClasses.map((c) => ({
            id: c.id,
            name: c.name,
            subjects: c.subjects,
          })),
          existingLessons: dayLessons.map((l) => ({
            teacherId: l.teacherId,
            classId: l.classId,
            subject: l.subject,
            room: l.room,
            startTime: l.startTime,
            endTime: l.endTime,
          })),
        }),
      });

      const payload = (await response.json()) as {
        summary?: string;
        lessons?: Array<Omit<TimetableLesson, 'id'>>;
        error?: string;
      };

      if (!response.ok || !payload.lessons) {
        throw new Error(
          payload.error || 'Não foi possível gerar a grade com o Gemini AI.'
        );
      }

      const generatedLessons: TimetableLesson[] = payload.lessons.map(
        (item, idx) => ({
          ...item,
          id: `tt-ai-${Date.now()}-${idx}`,
          schoolId: currentUser?.schoolId,
        })
      );

      setLessons((prev) => [
        ...prev.filter((l) => l.day !== selectedDay),
        ...generatedLessons,
      ]);

      toast({
        title: 'Grade montada pelo Gemini AI',
        description:
          payload.summary ||
          `${generatedLessons.length} aula(s) organizadas sem conflitos para ${getDayLabel(selectedDay)}.`,
      });
    } catch (err: unknown) {
      toast({
        title: 'Não foi possível montar com o Gemini',
        description:
          err instanceof Error ? err.message : 'Verifique a conexão do Gemini AI.',
        variant: 'destructive',
      });
    } finally {
      setAiGeneratingDay(false);
    }
  };

  const handleOrganizeSchedules = () => {
    // Chronologically sort the selected day's lessons per teacher and open Trello Boards view
    setLessons((prev) => {
      const otherDays = prev.filter((l) => l.day !== selectedDay);
      const currentDay = prev.filter((l) => l.day === selectedDay);

      const byTeacher = new Map<string, TimetableLesson[]>();
      for (const item of currentDay) {
        const list = byTeacher.get(item.teacherId) || [];
        list.push(item);
        byTeacher.set(item.teacherId, list);
      }

      const organized: TimetableLesson[] = [];
      for (const [, list] of byTeacher.entries()) {
        const sorted = sortLessonsChronologically(list);
        sorted.forEach((item, index) => {
          organized.push({ ...item, order: index });
        });
      }

      return [...otherDays, ...organized];
    });

    setActiveTab('trello');
    toast({
      title: 'Horários organizados em quadros',
      description: `As aulas de ${getDayLabel(selectedDay)} foram ordenadas por professor. Você já pode finalizar e criar em PDF.`,
    });
  };

  const handleExportPdf = (
    mode: 'boards' | 'week' | 'day' | 'teacher' | 'class',
    dayOverride?: DayOfWeek,
    filterId?: string
  ) => {
    exportTimetableToPdf({
      lessons: scopedLessons,
      teachers: scopedTeachers,
      classes: scopedClasses,
      schoolName,
      selectedDay: dayOverride || selectedDay,
      mode,
      filterId,
    });
    toast({
      title: 'PDF gerado com sucesso',
      description: 'O arquivo de horários foi baixado no seu dispositivo.',
    });
  };

  const handleExportExcel = async () => {
    try {
      await exportTimetableToExcel({
        lessons: scopedLessons,
        teachers: scopedTeachers,
        classes: scopedClasses,
        schoolName,
      });
      toast({
        title: 'Planilha Excel exportada',
        description:
          'Arquivo .xlsx criado com abas por semana, professor, turma e validação.',
      });
    } catch (error: unknown) {
      toast({
        title: 'Erro ao exportar Excel',
        description:
          error instanceof Error ? error.message : 'Tente novamente.',
        variant: 'destructive',
      });
    }
  };

  const ensureGoogleToken = async (): Promise<string | null> => {
    let token = await getWorkspaceAccessToken();
    if (!token) {
      const signInResult = await signInWithGoogleWorkspace();
      token = signInResult.accessToken;
    }
    return token;
  };

  const requestGoogleSheetsExport = () => {
    setConfirmAction({
      title: 'Exportar horários para o Google Planilhas?',
      description:
        'Uma nova planilha será criada na sua conta do Google Drive contendo toda a grade semanal organizada.',
      affectedSummary: `${scopedLessons.length} aula(s) de ${schoolName} serão gravadas em uma nova planilha.`,
      confirmLabel: 'Criar Google Planilha',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const token = await ensureGoogleToken();
          if (!token) return;
          const rows = buildTimetableExportRows(
            scopedLessons,
            scopedTeachers,
            scopedClasses
          );
          const matrix: string[][] = [
            ['Dia', 'Horário', 'Professor', 'Turma', 'Disciplina', 'Sala'],
            ...rows.map((r) => [
              r.day,
              r.timeRange,
              r.teacher,
              r.className,
              r.subject,
              r.room,
            ]),
          ];
          const res = await exportRowsToGoogleSheets(
            token,
            `Codebody - Grade de Horários (${schoolName})`,
            'Grade Semanal',
            matrix
          );
          toast({
            title: 'Exportado para o Google Planilhas',
            description: `Planilha criada com sucesso (${res.spreadsheetId.slice(0, 10)}...).`,
          });
          setConfirmAction(null);
        } catch (err: unknown) {
          toast({
            title: 'Falha ao exportar para Google Planilhas',
            description:
              err instanceof Error ? err.message : 'Verifique sua conexão Google.',
            variant: 'destructive',
          });
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const requestGoogleDocsExport = () => {
    setConfirmAction({
      title: 'Gerar documento de horários no Google Docs?',
      description:
        'Um novo documento formatado será criado na sua conta do Google Documentos com a grade completa da semana.',
      affectedSummary: `Documento: "Grade de Horários — ${schoolName}" (${scopedLessons.length} aulas).`,
      confirmLabel: 'Criar Google Doc',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const token = await ensureGoogleToken();
          if (!token) return;
          const textContent = buildTimetableDocsText(
            scopedLessons,
            scopedTeachers,
            scopedClasses,
            schoolName
          );
          await exportSummaryToGoogleDocs(
            token,
            `Grade de Horários — ${schoolName}`,
            textContent
          );
          toast({
            title: 'Documento criado no Google Docs',
            description: 'A grade semanal foi salva no seu Google Drive.',
          });
          setConfirmAction(null);
        } catch (err: unknown) {
          toast({
            title: 'Falha ao criar Google Doc',
            description:
              err instanceof Error ? err.message : 'Verifique sua conexão Google.',
            variant: 'destructive',
          });
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Gestão Escolar · Coordenação Pedagógica
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Central de Horários
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Monte os horários visualmente como um mapa mental, valide conflitos
            automaticamente, organize em quadros por professor e exporte em PDF ou
            Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canEdit && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={aiGeneratingDay}
                onClick={() => void handleGenerateDayWithGemini()}
                className="h-10 gap-1.5 text-sm border-accent/40 text-accent hover:bg-accent/10 hover:text-accent"
              >
                {aiGeneratingDay ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {aiGeneratingDay ? 'Montando com Gemini...' : 'Montar dia com Gemini'}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenAddLesson()}
                className="h-10 gap-1.5 text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Nova aula</span>
              </Button>
              <Button
                type="button"
                onClick={handleOrganizeSchedules}
                className="h-10 bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-sm font-semibold shadow-sm"
              >
                <Wand2 className="h-4 w-4" />
                <span>Organizar horários</span>
              </Button>
            </>
          )}
        </div>
      </header>

      {!canEdit && (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
          Modo visualização docente — você pode consultar toda a grade semanal e
          exportar em PDF ou Excel. Edições estruturais são gerenciadas pela
          coordenação.
        </div>
      )}

      {/* Compact Summary Strip (4-col hairline grid) */}
      <section
        aria-label="Resumo da grade escolar"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl border border-border overflow-hidden"
      >
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Aulas na semana</p>
          <p className="mt-1 font-headline text-2xl font-bold text-foreground tabular-nums">
            {scopedLessons.length}
          </p>
        </div>
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Professores cadastrados</p>
          <p className="mt-1 font-headline text-2xl font-bold text-foreground tabular-nums">
            {scopedTeachers.length}
          </p>
        </div>
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Turmas ativas</p>
          <p className="mt-1 font-headline text-2xl font-bold text-foreground tabular-nums">
            {scopedClasses.length}
          </p>
        </div>
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Status da validação</p>
          <p
            className={cn(
              'mt-1 font-headline text-2xl font-bold tabular-nums flex items-center gap-1.5',
              allConflicts.length === 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-destructive'
            )}
          >
            {allConflicts.length === 0 ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                <span>Sem conflitos</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5" />
                <span>{allConflicts.length} alerta(s)</span>
              </>
            )}
          </p>
        </div>
      </section>

      {/* Primary Workspace Mode Switcher + Day Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Etapas da Central de Horários"
          className="inline-flex rounded-xl border border-border bg-muted/60 p-1 self-start"
        >
          {[
            { id: 'mindmap', label: '1. Mapa Mental', icon: GitBranch },
            { id: 'trello', label: '2. Quadros (Trello)', icon: Columns3 },
            { id: 'views', label: '3. Visualizações & Semana', icon: CalendarRange },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id as WorkspaceTab)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-card text-accent shadow-sm ring-1 ring-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Day Selector (active for Mind Map and Trello Boards) */}
        {activeTab !== 'views' && (
          <div
            role="group"
            aria-label="Selecionar dia da semana"
            className="flex flex-wrap items-center gap-1.5"
          >
            {DAYS_OF_WEEK.map((dayMeta) => {
              const count = scopedLessons.filter(
                (l) => l.day === dayMeta.key
              ).length;
              const dayHasConflict = allConflicts.some(
                (c) => c.day === dayMeta.key
              );
              const isSelected = selectedDay === dayMeta.key;

              return (
                <button
                  key={dayMeta.key}
                  type="button"
                  onClick={() => setSelectedDay(dayMeta.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    isSelected
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  )}
                >
                  <span>{dayMeta.shortLabel}</span>
                  <span
                    className={cn(
                      'font-mono text-[10px] tabular-nums',
                      isSelected ? 'text-accent-foreground/80' : 'text-muted-foreground'
                    )}
                  >
                    {count}
                  </span>
                  {dayHasConflict && (
                    <span
                      aria-label="Dia com conflito"
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        isSelected ? 'bg-amber-300' : 'bg-destructive'
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Real-time Validation + Gemini AI Advisor */}
      <ValidationPanel
        conflicts={activeTab === 'views' ? allConflicts : dayConflicts}
        lessons={activeTab === 'views' ? scopedLessons : dayLessons}
        teachers={scopedTeachers}
        classes={scopedClasses}
        selectedDay={selectedDay}
      />

      {/* Main Content Surface */}
      {activeTab === 'mindmap' && (
        <MindMapBuilder
          schoolName={schoolName}
          selectedDay={selectedDay}
          teachers={scopedTeachers}
          activeTeacherIds={activeTeacherIdsForDay}
          classes={scopedClasses}
          dayLessons={dayLessons}
          allLessons={scopedLessons}
          conflicts={dayConflicts}
          allConflicts={allConflicts}
          canEdit={canEdit}
          onSelectDay={(d) => setSelectedDay(d)}
          onOpenWeeklyProjection={() => setWeeklyProjectionOpen(true)}
          onAddTeacherBranch={handleAddTeacherBranch}
          onRemoveTeacherBranch={handleRemoveTeacherBranch}
          onAddLesson={(tId, d) => handleOpenAddLesson(tId, d)}
          onEditLesson={handleOpenEditLesson}
          onDuplicateLesson={handleDuplicateLesson}
          onDeleteLesson={handleDeleteLesson}
          onMoveLesson={handleMoveLesson}
          onDropPaletteOnTeacher={handleDropPaletteOnTeacher}
          onCreateTeacher={handleCreateTeacher}
          onUpdateTeacher={handleUpdateTeacher}
          onCreateClass={handleCreateClass}
          onUpdateClass={handleUpdateClass}
          onAddSubject={handleAddSubject}
        />
      )}

      {activeTab === 'trello' && (
        <TrelloBoardsView
          selectedDay={selectedDay}
          lessons={scopedLessons}
          teachers={scopedTeachers}
          activeTeacherIds={activeTeacherIdsForDay}
          classes={scopedClasses}
          conflicts={dayConflicts}
          canEdit={canEdit}
          onAddLesson={(tId) => handleOpenAddLesson(tId)}
          onEditLesson={handleOpenEditLesson}
          onDeleteLesson={handleDeleteLesson}
          onMoveLesson={handleMoveLesson}
          onExportPdf={() => handleExportPdf('boards', selectedDay)}
          onExportExcel={handleExportExcel}
          onExportGoogleSheets={requestGoogleSheetsExport}
          sheetsEnabled={enabledIntegrations.sheets}
        />
      )}

      {activeTab === 'views' && (
        <ScheduleViewsPanel
          lessons={scopedLessons}
          teachers={scopedTeachers}
          classes={scopedClasses}
          onExportPdf={(mode, d, fId) => handleExportPdf(mode, d, fId)}
          onExportExcel={handleExportExcel}
          onExportGoogleSheets={requestGoogleSheetsExport}
          onExportGoogleDocs={requestGoogleDocsExport}
          sheetsEnabled={enabledIntegrations.sheets}
          docsEnabled={enabledIntegrations.docs}
        />
      )}

      {/* Lesson Editor Modal */}
      <LessonEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        teachers={scopedTeachers}
        classes={scopedClasses}
        defaultDay={editorDay}
        defaultTeacherId={defaultTeacherId}
        editingLesson={editingLesson}
        onSave={handleSaveLesson}
      />

      {/* Weekly Timetable Projection Wizard */}
      <WeeklyProjectionDialog
        open={weeklyProjectionOpen}
        onOpenChange={setWeeklyProjectionOpen}
        defaultSourceDay={selectedDay}
        existingLessons={scopedLessons}
        teachers={scopedTeachers}
        classes={scopedClasses}
        schoolId={currentUser?.schoolId}
        onApplyProjection={handleApplyWeeklyProjection}
      />

      {/* Mandatory Explicit Confirmation Modal for Google Workspace Actions */}
      <WorkspaceConfirmDialog
        action={confirmAction}
        onClose={() => setConfirmAction(null)}
        busy={confirmBusy}
      />
    </div>
  );
}
