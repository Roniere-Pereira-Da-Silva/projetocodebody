'use client';

import * as React from 'react';
import {
  CalendarDays,
  Clock,
  FileDown,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  MapPin,
  Table2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ClassData, DayOfWeek, TimetableLesson, User } from '@/lib/types';
import {
  DAYS_OF_WEEK,
  getDayLabel,
  groupLessonsByClass,
  groupLessonsByDay,
  groupLessonsByTeacher,
} from '@/lib/timetable-engine';

interface ScheduleViewsPanelProps {
  lessons: TimetableLesson[];
  teachers: User[];
  classes: ClassData[];
  onExportPdf: (
    mode: 'week' | 'day' | 'teacher' | 'class',
    selectedDay?: DayOfWeek,
    filterId?: string
  ) => void;
  onExportExcel: () => void;
  onExportGoogleSheets?: () => void;
  onExportGoogleDocs?: () => void;
  sheetsEnabled?: boolean;
  docsEnabled?: boolean;
}

type ViewFilterMode = 'week' | 'day' | 'teacher' | 'class';

export function ScheduleViewsPanel({
  lessons,
  teachers,
  classes,
  onExportPdf,
  onExportExcel,
  onExportGoogleSheets,
  onExportGoogleDocs,
  sheetsEnabled = false,
  docsEnabled = false,
}: ScheduleViewsPanelProps) {
  const [viewMode, setViewMode] = React.useState<ViewFilterMode>('week');
  const [selectedDay, setSelectedDay] = React.useState<DayOfWeek>('segunda');
  const [selectedTeacherId, setSelectedTeacherId] = React.useState<string>('all');
  const [selectedClassId, setSelectedClassId] = React.useState<string>('all');

  const teacherMap = React.useMemo(
    () => new Map(teachers.map((t) => [t.id, t.name])),
    [teachers]
  );
  const classMap = React.useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  const byDay = React.useMemo(() => groupLessonsByDay(lessons), [lessons]);
  const byTeacher = React.useMemo(
    () => groupLessonsByTeacher(lessons, teachers),
    [lessons, teachers]
  );
  const byClass = React.useMemo(
    () => groupLessonsByClass(lessons, classes),
    [lessons, classes]
  );

  const handleCurrentPdf = () => {
    if (viewMode === 'day') {
      onExportPdf('day', selectedDay);
    } else if (viewMode === 'teacher' && selectedTeacherId !== 'all') {
      onExportPdf('teacher', undefined, selectedTeacherId);
    } else if (viewMode === 'class' && selectedClassId !== 'all') {
      onExportPdf('class', undefined, selectedClassId);
    } else {
      onExportPdf('week');
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: View Switcher + Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div
          role="tablist"
          aria-label="Modo de visualização de horários"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1"
        >
          {[
            { id: 'week', label: 'Semana Completa', icon: CalendarDays },
            { id: 'day', label: 'Por Dia', icon: Clock },
            { id: 'teacher', label: 'Por Professor', icon: Users },
            { id: 'class', label: 'Por Turma', icon: GraduationCap },
          ].map((tab) => {
            const active = viewMode === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setViewMode(tab.id as ViewFilterMode)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={handleCurrentPdf}
            className="h-9 bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 text-xs font-semibold"
          >
            <FileDown className="h-4 w-4" />
            <span>Exportar PDF</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onExportExcel}
            className="h-9 gap-1.5 text-xs"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Exportar Excel</span>
          </Button>
          {sheetsEnabled && onExportGoogleSheets && (
            <Button
              type="button"
              variant="outline"
              onClick={onExportGoogleSheets}
              className="h-9 gap-1.5 text-xs"
            >
              <Table2 className="h-4 w-4" />
              <span>Google Planilhas</span>
            </Button>
          )}
          {docsEnabled && onExportGoogleDocs && (
            <Button
              type="button"
              variant="outline"
              onClick={onExportGoogleDocs}
              className="h-9 gap-1.5 text-xs"
            >
              <FileText className="h-4 w-4" />
              <span>Google Docs</span>
            </Button>
          )}
        </div>
      </div>

      {/* VIEW 1: Semana Completa */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {DAYS_OF_WEEK.map((dayMeta) => {
            const items = byDay[dayMeta.key] || [];
            return (
              <div
                key={dayMeta.key}
                className="rounded-xl border border-border bg-card overflow-hidden flex flex-col"
              >
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
                  <h3 className="font-headline text-sm font-bold text-foreground">
                    {dayMeta.label}
                  </h3>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {items.length} {items.length === 1 ? 'aula' : 'aulas'}
                  </span>
                </div>
                <div className="divide-y divide-border flex-1">
                  {items.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-muted-foreground text-center">
                      Nenhuma aula agendada.
                    </p>
                  ) : (
                    items.map((l) => (
                      <div key={l.id} className="px-4 py-3 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-accent tabular-nums">
                            {l.startTime} – {l.endTime}
                          </span>
                          <span className="text-muted-foreground inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {l.room || 'Sem sala'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-foreground">
                          {l.subject}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {teacherMap.get(l.teacherId) || 'Professor'} ·{' '}
                          {classMap.get(l.classId) || 'Turma'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: Por Dia da Semana */}
      {viewMode === 'day' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {DAYS_OF_WEEK.map((d) => (
              <Button
                key={d.key}
                type="button"
                variant={selectedDay === d.key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedDay(d.key)}
                className={
                  selectedDay === d.key
                    ? 'bg-accent text-accent-foreground hover:bg-accent/90'
                    : ''
                }
              >
                {d.label}
              </Button>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Horário</th>
                  <th className="px-4 py-3 font-semibold">Professor</th>
                  <th className="px-4 py-3 font-semibold">Turma</th>
                  <th className="px-4 py-3 font-semibold">Disciplina</th>
                  <th className="px-4 py-3 font-semibold">Sala</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(byDay[selectedDay] || []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-xs text-muted-foreground"
                    >
                      Nenhuma aula cadastrada para {getDayLabel(selectedDay)}.
                    </td>
                  </tr>
                ) : (
                  (byDay[selectedDay] || []).map((l) => (
                    <tr key={l.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium text-accent tabular-nums whitespace-nowrap">
                        {l.startTime} – {l.endTime}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {teacherMap.get(l.teacherId) || 'Não definido'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {classMap.get(l.classId) || 'Não definida'}
                      </td>
                      <td className="px-4 py-3 text-foreground">{l.subject}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {l.room || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: Por Professor */}
      {viewMode === 'teacher' && (
        <div className="space-y-4">
          <div className="max-w-xs">
            <Select
              value={selectedTeacherId}
              onValueChange={setSelectedTeacherId}
            >
              <SelectTrigger
                aria-label="Filtrar por professor"
                className="bg-card"
              >
                <SelectValue placeholder="Todos os professores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os professores</SelectItem>
                {teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {byTeacher
              .filter(
                (entry) =>
                  selectedTeacherId === 'all' ||
                  entry.teacher.id === selectedTeacherId
              )
              .map(({ teacher, lessons: tLessons }) => (
                <div
                  key={teacher.id}
                  className="rounded-xl border border-border bg-card overflow-hidden"
                >
                  <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
                    <div>
                      <h3 className="font-headline text-sm font-bold text-foreground">
                        {teacher.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {teacher.discipline || 'Docente'}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {tLessons.length} aulas/semana
                    </span>
                  </div>
                  <div className="divide-y divide-border">
                    {tLessons.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-muted-foreground text-center">
                        Sem aulas alocadas na semana.
                      </p>
                    ) : (
                      tLessons.map((l) => (
                        <div
                          key={l.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {l.subject} · {classMap.get(l.classId) || 'Turma'}
                            </p>
                            <p className="text-muted-foreground mt-0.5">
                              {getDayLabel(l.day)} · Sala {l.room || '—'}
                            </p>
                          </div>
                          <span className="font-semibold text-accent tabular-nums shrink-0">
                            {l.startTime}–{l.endTime}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* VIEW 4: Por Turma */}
      {viewMode === 'class' && (
        <div className="space-y-4">
          <div className="max-w-xs">
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger aria-label="Filtrar por turma" className="bg-card">
                <SelectValue placeholder="Todas as turmas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as turmas</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {byClass
              .filter(
                (entry) =>
                  selectedClassId === 'all' ||
                  entry.classItem.id === selectedClassId
              )
              .map(({ classItem, lessons: cLessons }) => (
                <div
                  key={classItem.id}
                  className="rounded-xl border border-border bg-card overflow-hidden"
                >
                  <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
                    <div>
                      <h3 className="font-headline text-sm font-bold text-foreground">
                        {classItem.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {classItem.students.length} alunos matriculados
                      </p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {cLessons.length} aulas/semana
                    </span>
                  </div>
                  <div className="divide-y divide-border">
                    {cLessons.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-muted-foreground text-center">
                        Nenhuma aula vinculada a esta turma.
                      </p>
                    ) : (
                      cLessons.map((l) => (
                        <div
                          key={l.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {l.subject}
                            </p>
                            <p className="text-muted-foreground mt-0.5">
                              {getDayLabel(l.day)} ·{' '}
                              {teacherMap.get(l.teacherId) || 'Professor'} · Sala{' '}
                              {l.room || '—'}
                            </p>
                          </div>
                          <span className="font-semibold text-accent tabular-nums shrink-0">
                            {l.startTime}–{l.endTime}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
