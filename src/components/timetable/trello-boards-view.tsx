'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileDown,
  FileSpreadsheet,
  GripVertical,
  MapPin,
  Pencil,
  Plus,
  Table2,
  Trash2,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import type {
  ClassData,
  DayOfWeek,
  TimetableConflict,
  TimetableLesson,
  User,
} from '@/lib/types';
import {
  getClassLabelColor,
  getDayLabel,
  getPeriodLabel,
  organizeDayIntoTeacherBoards,
} from '@/lib/timetable-engine';
import { cn } from '@/lib/utils';

interface TrelloBoardsViewProps {
  selectedDay: DayOfWeek;
  lessons: TimetableLesson[];
  teachers: User[];
  activeTeacherIds: string[];
  classes: ClassData[];
  conflicts: TimetableConflict[];
  canEdit: boolean;
  onAddLesson: (teacherId: string) => void;
  onEditLesson: (lesson: TimetableLesson) => void;
  onDeleteLesson: (lessonId: string) => void;
  onMoveLesson: (
    lessonId: string,
    targetTeacherId: string,
    targetIndex?: number
  ) => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
  onExportGoogleSheets?: () => void;
  sheetsEnabled?: boolean;
}

export function TrelloBoardsView({
  selectedDay,
  lessons,
  teachers,
  activeTeacherIds,
  classes,
  conflicts,
  canEdit,
  onAddLesson,
  onEditLesson,
  onDeleteLesson,
  onMoveLesson,
  onExportPdf,
  onExportExcel,
  onExportGoogleSheets,
  sheetsEnabled = false,
}: TrelloBoardsViewProps) {
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [overTeacherId, setOverTeacherId] = React.useState<string | null>(null);

  const boards = React.useMemo(
    () =>
      organizeDayIntoTeacherBoards(
        lessons,
        selectedDay,
        teachers,
        activeTeacherIds
      ),
    [lessons, selectedDay, teachers, activeTeacherIds]
  );

  const classMap = React.useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  const conflictMap = React.useMemo(() => {
    const map = new Map<string, TimetableConflict[]>();
    for (const c of conflicts) {
      for (const id of c.lessonIds) {
        const list = map.get(id) || [];
        list.push(c);
        map.set(id, list);
      }
    }
    return map;
  }, [conflicts]);

  return (
    <div className="space-y-4 min-w-0">
      {/* Trello Board Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-base font-bold text-foreground uppercase tracking-tight">
              {getDayLabel(selectedDay)}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              Organizado
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Arraste os cartões entre professores para ajustar a grade sem refazer
            o planejamento. Ao finalizar os quadros, clique em Criar em PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={onExportPdf}
            className="h-9 bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 text-xs font-semibold shadow-sm"
          >
            <FileDown className="h-4 w-4" />
            <span>Criar em PDF</span>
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
        </div>
      </div>

      {/* Trello Board Surface — Clean subtle slate board with scrollable columns */}
      {boards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">
            Nenhum quadro docente montado para {getDayLabel(selectedDay)}
          </p>
          <p className="text-xs text-muted-foreground">
            Volte ao Mapa Mental para adicionar professores e aulas neste dia.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-muted/40 p-4 overflow-x-auto">
          {/* Class Color Legend */}
          <div className="flex flex-wrap items-center gap-3 pb-3 mb-3 border-b border-border/70 text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground">
              Etiquetas por turma:
            </span>
            {classes.map((cls) => {
              const color = getClassLabelColor(cls.id, classes);
              return (
                <span key={cls.id} className="inline-flex items-center gap-1.5">
                  <span className={cn('h-2 w-6 rounded-sm', color.bg)} />
                  <span>{cls.name}</span>
                </span>
              );
            })}
          </div>

          <div className="flex gap-4 items-start min-w-max pb-1">
            {boards.map(({ teacher, lessons: teacherLessons }) => {
              const isOver = overTeacherId === teacher.id;

              return (
                <section
                  key={teacher.id}
                  aria-label={`Quadro de ${teacher.name}`}
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    setOverTeacherId(teacher.id);
                  }}
                  onDragLeave={() => {
                    if (overTeacherId === teacher.id) setOverTeacherId(null);
                  }}
                  onDrop={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain') || draggedId;
                    if (id) {
                      onMoveLesson(id, teacher.id);
                    }
                    setDraggedId(null);
                    setOverTeacherId(null);
                  }}
                  className={cn(
                    'w-[304px] shrink-0 rounded-xl border bg-background/85 p-3 transition-colors flex flex-col gap-2.5 shadow-2xs',
                    isOver ? 'border-accent ring-2 ring-accent/20' : 'border-border'
                  )}
                >
                  {/* Trello List Header */}
                  <div className="flex items-center justify-between gap-2 px-1 py-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="h-8 w-8 border border-border shrink-0">
                        <AvatarImage src={teacher.avatar} alt={teacher.name} />
                        <AvatarFallback className="text-xs font-semibold">
                          {teacher.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-foreground truncate">
                          {teacher.name}
                        </h3>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {teacherLessons.length}{' '}
                          {teacherLessons.length === 1
                            ? 'aula organizada'
                            : 'aulas organizadas'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Trello Cards Stack */}
                  <div className="space-y-2.5">
                    {teacherLessons.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-border bg-card/70 px-3 py-6 text-center text-xs text-muted-foreground">
                        Sem aulas neste dia. Arraste um cartão para cá.
                      </div>
                    ) : (
                      teacherLessons.map((lesson, idx) => {
                        const itemConflicts = conflictMap.get(lesson.id) || [];
                        const hasError = itemConflicts.some(
                          (c) => c.severity === 'error'
                        );
                        const hasWarning =
                          !hasError && itemConflicts.length > 0;
                        const classNameLabel =
                          classMap.get(lesson.classId) || 'Turma pendente';
                        const labelColor = getClassLabelColor(
                          lesson.classId,
                          classes
                        );
                        const qty = lesson.lessonCount || 1;

                        return (
                          <article
                            key={lesson.id}
                            draggable={canEdit}
                            onClick={() => {
                              if (canEdit) onEditLesson(lesson);
                            }}
                            onDragStart={(e) => {
                              if (!canEdit) return;
                              setDraggedId(lesson.id);
                              e.dataTransfer.setData('text/plain', lesson.id);
                            }}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setOverTeacherId(null);
                            }}
                            onDragOver={(e) => {
                              if (!canEdit) return;
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onDrop={(e) => {
                              if (!canEdit) return;
                              e.preventDefault();
                              e.stopPropagation();
                              const id =
                                e.dataTransfer.getData('text/plain') ||
                                draggedId;
                              if (id && id !== lesson.id) {
                                onMoveLesson(id, teacher.id, idx);
                              }
                              setDraggedId(null);
                              setOverTeacherId(null);
                            }}
                            className={cn(
                              'rounded-lg border bg-card p-3 shadow-sm space-y-2 transition-all',
                              canEdit &&
                                'cursor-pointer hover:shadow-md active:cursor-grabbing',
                              hasError
                                ? 'border-destructive bg-destructive/5'
                                : hasWarning
                                ? 'border-amber-500/70 bg-amber-500/5'
                                : 'border-border hover:border-accent/60',
                              draggedId === lesson.id && 'opacity-50'
                            )}
                          >
                            {/* Trello-Style Color Label Bar + Actions */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                {canEdit && (
                                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                )}
                                <span
                                  className={cn(
                                    'h-2 w-10 rounded-sm inline-block',
                                    labelColor.bg
                                  )}
                                  title={classNameLabel}
                                />
                                {qty > 1 && (
                                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground tabular-nums">
                                    {qty} aulas
                                  </span>
                                )}
                              </div>

                              {canEdit && (
                                <div className="flex items-center gap-0.5">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onEditLesson(lesson);
                                    }}
                                    aria-label={`Editar ${lesson.subject}`}
                                    className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteLesson(lesson.id);
                                    }}
                                    aria-label={`Excluir ${lesson.subject}`}
                                    className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                            </div>

                            {/* Trello Card Headline matching: "07:30 — 1ª aula | 9º Ano A" */}
                            <div>
                              <p className="text-xs font-bold text-foreground tabular-nums leading-snug">
                                {lesson.startTime} —{' '}
                                {getPeriodLabel(lesson.startTime)} |{' '}
                                <span className="text-accent">
                                  {classNameLabel}
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {lesson.subject || 'Disciplina não informada'}
                              </p>
                            </div>

                            {/* Card Footer Metadata (Room + Time End + Conflict Badge) */}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="inline-flex items-center gap-1 truncate">
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  <span className="truncate">
                                    {lesson.room || 'Sem sala'}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                                  <Clock className="h-3 w-3" />
                                  {lesson.endTime}
                                </span>
                              </div>

                              {itemConflicts.length > 0 && (
                                <span
                                  title={itemConflicts
                                    .map((c) => c.message)
                                    .join(' | ')}
                                  className={cn(
                                    'inline-flex items-center gap-1 font-semibold shrink-0',
                                    hasError
                                      ? 'text-destructive'
                                      : 'text-amber-600 dark:text-amber-400'
                                  )}
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  {hasError ? 'Conflito' : 'Aviso'}
                                </span>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>

                  {/* Trello-Style Bottom "+ Adicionar outro cartão" button */}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onAddLesson(teacher.id)}
                      className="mt-0.5 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Adicionar outro cartão</span>
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
