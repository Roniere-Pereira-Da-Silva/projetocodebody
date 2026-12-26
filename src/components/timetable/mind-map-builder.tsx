'use client';

import * as React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Expand,
  GitBranch,
  GraduationCap,
  GripVertical,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  MoreVertical,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
} from '@/lib/timetable-engine';
import {
  buildDayMindMapLayout,
  buildWeeklyMindMapLayout,
  type MindMapOrientation,
  type MindMapPositionedNode,
  type MindMapScope,
} from '@/lib/whimsical-mindmap';
import { cn } from '@/lib/utils';

export type PaletteDragPayload =
  | { kind: 'lesson'; lessonId: string }
  | { kind: 'class'; classId: string }
  | { kind: 'subject'; subject: string; classId?: string }
  | { kind: 'teacher'; teacherId: string };

interface MindMapBuilderProps {
  schoolName: string;
  selectedDay: DayOfWeek;
  teachers: User[];
  activeTeacherIds: string[];
  classes: ClassData[];
  dayLessons: TimetableLesson[];
  allLessons: TimetableLesson[];
  conflicts: TimetableConflict[];
  allConflicts: TimetableConflict[];
  canEdit: boolean;
  onSelectDay?: (day: DayOfWeek) => void;
  onOpenWeeklyProjection?: () => void;
  onAddTeacherBranch: (teacherId: string, day?: DayOfWeek) => void;
  onRemoveTeacherBranch: (teacherId: string) => void;
  onAddLesson: (teacherId?: string, day?: DayOfWeek) => void;
  onEditLesson: (lesson: TimetableLesson) => void;
  onDuplicateLesson: (lesson: TimetableLesson) => void;
  onDeleteLesson: (lessonId: string) => void;
  onMoveLesson: (
    lessonId: string,
    targetTeacherId: string,
    targetIndex?: number,
    targetDay?: DayOfWeek
  ) => void;
  onDropPaletteOnTeacher: (
    teacherId: string,
    payload:
      | { kind: 'class'; classId: string }
      | { kind: 'subject'; subject: string; classId?: string },
    targetDay?: DayOfWeek
  ) => void;
  onCreateTeacher?: (name: string, discipline: string) => void;
  onUpdateTeacher?: (teacherId: string, name: string, discipline: string) => void;
  onCreateClass?: (name: string, subject: string) => void;
  onUpdateClass?: (classId: string, name: string) => void;
  onAddSubject?: (classId: string, subject: string) => void;
}

const MIME_PAYLOAD = 'application/x-codebody-timetable';

export function MindMapBuilder({
  schoolName,
  selectedDay,
  teachers,
  activeTeacherIds,
  classes,
  dayLessons,
  allLessons,
  conflicts,
  allConflicts,
  canEdit,
  onSelectDay,
  onOpenWeeklyProjection,
  onAddTeacherBranch,
  onRemoveTeacherBranch,
  onAddLesson,
  onEditLesson,
  onDuplicateLesson,
  onDeleteLesson,
  onMoveLesson,
  onDropPaletteOnTeacher,
  onCreateTeacher,
  onUpdateTeacher,
  onCreateClass,
  onUpdateClass,
  onAddSubject,
}: MindMapBuilderProps) {
  const [outlinerOpen, setOutlinerOpen] = React.useState(true);
  const [scope, setScope] = React.useState<MindMapScope>('day');
  const [orientation, setOrientation] =
    React.useState<MindMapOrientation>('radial');
  const [collapsedIds, setCollapsedIds] = React.useState<Set<string>>(
    () => new Set()
  );

  // Whimsical interactive canvas viewport (zoom + drag-to-pan)
  const viewportRef = React.useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = React.useState<number>(0.92);
  const [pan, setPan] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = React.useState(false);
  const panOriginRef = React.useRef<{
    startX: number;
    startY: number;
    panX: number;
    panY: number;
  } | null>(null);

  // Drag-and-drop highlight states
  const [draggedLessonId, setDraggedLessonId] = React.useState<string | null>(
    null
  );
  const [dropNodeId, setDropNodeId] = React.useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(
    null
  );

  // Inline quick-create & inline edit states in Outliner
  const [addingTeacher, setAddingTeacher] = React.useState(false);
  const [newTeacherName, setNewTeacherName] = React.useState('');
  const [newTeacherDiscipline, setNewTeacherDiscipline] = React.useState('');
  const [editingTeacherId, setEditingTeacherId] = React.useState<string | null>(
    null
  );
  const [editTeacherName, setEditTeacherName] = React.useState('');
  const [editTeacherDiscipline, setEditTeacherDiscipline] = React.useState('');

  const [addingClass, setAddingClass] = React.useState(false);
  const [newClassName, setNewClassName] = React.useState('');
  const [newClassSubject, setNewClassSubject] = React.useState('');
  const [editingClassId, setEditingClassId] = React.useState<string | null>(
    null
  );
  const [editClassName, setEditClassName] = React.useState('');

  const [addingSubject, setAddingSubject] = React.useState(false);
  const [newSubjectName, setNewSubjectName] = React.useState('');
  const [newSubjectClassId, setNewSubjectClassId] = React.useState('');

  const uniqueSubjects = React.useMemo(() => {
    const entries: Array<{ subject: string; classId: string }> = [];
    const seen = new Set<string>();
    for (const cls of classes) {
      for (const subj of cls.subjects) {
        const key = subj.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          entries.push({ subject: subj, classId: cls.id });
        }
      }
    }
    return entries;
  }, [classes]);

  const activeTeachers = React.useMemo(() => {
    const ids = new Set(activeTeacherIds);
    dayLessons.forEach((l) => ids.add(l.teacherId));
    return teachers.filter((t) => ids.has(t.id));
  }, [teachers, activeTeacherIds, dayLessons]);

  // Compute deterministic Whimsical Mind Map tree geometry
  const layout = React.useMemo(() => {
    if (scope === 'week') {
      return buildWeeklyMindMapLayout({
        schoolName,
        teachers,
        allLessons,
        classes,
        conflicts: allConflicts,
        orientation,
        collapsedIds,
      });
    }
    return buildDayMindMapLayout({
      day: selectedDay,
      teachers,
      activeTeacherIds,
      dayLessons,
      classes,
      conflicts,
      orientation,
      collapsedIds,
    });
  }, [
    scope,
    schoolName,
    selectedDay,
    teachers,
    activeTeacherIds,
    dayLessons,
    allLessons,
    classes,
    conflicts,
    allConflicts,
    orientation,
    collapsedIds,
  ]);

  // Auto-fit canvas cleanly whenever scope, day, orientation, outliner, or node count changes
  const fitToViewport = React.useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const padX = 32;
    const padY = 82; // room for floating top toolbar
    const scaleX = (rect.width - padX) / layout.width;
    const scaleY = (rect.height - padY) / layout.height;
    const nextZoom = Math.max(0.32, Math.min(1.05, Math.min(scaleX, scaleY)));
    const scaledW = layout.width * nextZoom;
    const scaledH = layout.height * nextZoom;

    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round((rect.width - scaledW) / 2),
      y: Math.round(Math.max(58, (rect.height - scaledH) / 2 + 10)),
    });
  }, [layout.width, layout.height]);

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      fitToViewport();
    });
    return () => window.cancelAnimationFrame(id);
  }, [
    fitToViewport,
    scope,
    selectedDay,
    orientation,
    outlinerOpen,
    layout.nodes.length,
  ]);

  const toggleCollapseNode = (nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const handleToggleAllBranches = () => {
    const collapsibleIds = layout.nodes
      .filter((n) => (scope === 'week' ? n.kind === 'day' : n.kind === 'teacher'))
      .map((n) => n.id);
    const anyExpanded = collapsibleIds.some((id) => !collapsedIds.has(id));
    if (anyExpanded) {
      setCollapsedIds(new Set(collapsibleIds));
    } else {
      setCollapsedIds(new Set());
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-mindmap-node="true"], button, input, a')) {
      return;
    }
    setSelectedNodeId(null);
    setIsPanning(true);
    panOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panOriginRef.current) return;
    const dx = e.clientX - panOriginRef.current.startX;
    const dy = e.clientY - panOriginRef.current.startY;
    setPan({
      x: panOriginRef.current.panX + dx,
      y: panOriginRef.current.panY + dy,
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setIsPanning(false);
    panOriginRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom((z) => Number(Math.max(0.3, Math.min(1.5, z + delta)).toFixed(2)));
    }
  };

  const parseDropPayload = (e: React.DragEvent): PaletteDragPayload | null => {
    const raw = e.dataTransfer.getData(MIME_PAYLOAD);
    if (raw) {
      try {
        return JSON.parse(raw) as PaletteDragPayload;
      } catch {
        // fallback below
      }
    }
    const text = e.dataTransfer.getData('text/plain') || draggedLessonId;
    if (text) return { kind: 'lesson', lessonId: text };
    return null;
  };

  const startDragPayload = (
    e: React.DragEvent,
    payload: PaletteDragPayload
  ) => {
    e.dataTransfer.setData(MIME_PAYLOAD, JSON.stringify(payload));
    if (payload.kind === 'lesson') {
      e.dataTransfer.setData('text/plain', payload.lessonId);
      setDraggedLessonId(payload.lessonId);
    }
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleNodeDrop = (
    e: React.DragEvent,
    node: MindMapPositionedNode
  ) => {
    if (!canEdit) return;
    e.preventDefault();
    e.stopPropagation();
    const payload = parseDropPayload(e);
    setDraggedLessonId(null);
    setDropNodeId(null);
    if (!payload) return;

    const targetDay = node.day || selectedDay;

    if (node.kind === 'root') {
      if (payload.kind === 'teacher') {
        onAddTeacherBranch(payload.teacherId, targetDay);
      }
      return;
    }

    if (node.kind === 'day') {
      if (payload.kind === 'teacher') {
        onAddTeacherBranch(payload.teacherId, targetDay);
      } else if (payload.kind === 'lesson') {
        const moving = allLessons.find((l) => l.id === payload.lessonId);
        if (moving) {
          onMoveLesson(moving.id, moving.teacherId, undefined, targetDay);
        }
      }
      return;
    }

    if (node.kind === 'teacher' || node.kind === 'empty-slot') {
      const targetTeacherId = node.teacher?.id;
      if (!targetTeacherId) {
        if (payload.kind === 'teacher') {
          onAddTeacherBranch(payload.teacherId, targetDay);
        }
        return;
      }
      if (payload.kind === 'lesson') {
        onMoveLesson(payload.lessonId, targetTeacherId, undefined, targetDay);
      } else if (payload.kind === 'class' || payload.kind === 'subject') {
        onDropPaletteOnTeacher(targetTeacherId, payload, targetDay);
      }
      return;
    }

    if (node.kind === 'lesson' && node.lesson) {
      if (payload.kind === 'lesson' && payload.lessonId !== node.lesson.id) {
        onMoveLesson(
          payload.lessonId,
          node.lesson.teacherId,
          node.lesson.order,
          node.lesson.day
        );
      } else if (payload.kind === 'class' || payload.kind === 'subject') {
        onDropPaletteOnTeacher(node.lesson.teacherId, payload, node.lesson.day);
      }
    }
  };

  const nextUnaddedTeacher = React.useMemo(
    () => teachers.find((t) => !activeTeachers.some((a) => a.id === t.id)),
    [teachers, activeTeachers]
  );

  const handleRootQuickAdd = () => {
    if (!canEdit) return;
    if (scope === 'week') {
      onOpenWeeklyProjection?.();
      return;
    }
    if (nextUnaddedTeacher) {
      onAddTeacherBranch(nextUnaddedTeacher.id, selectedDay);
    } else {
      onAddLesson(undefined, selectedDay);
    }
  };

  const hasCollapsedBranches = collapsedIds.size > 0;

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[640px]">
      {/* LEFT OUTLINER SIDEBAR — Draggable school catalog */}
      {outlinerOpen && (
        <aside
          aria-label="Estrutura e itens arrastáveis"
          className="w-full lg:w-64 xl:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-col"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-accent" />
              <span className="text-xs font-bold text-foreground">
                Estrutura do Mapa
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setOutlinerOpen(false)}
              aria-label="Recolher estrutura lateral"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          </div>

          <div className="p-3.5 space-y-5 overflow-y-auto max-h-[620px]">
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Arraste <strong className="text-foreground">professores</strong>,{' '}
              <strong className="text-foreground">turmas</strong> ou{' '}
              <strong className="text-foreground">disciplinas</strong> para os
              ramos do mapa, ou clique nos botões{' '}
              <strong className="text-foreground">+</strong> nas bordas dos nós.
            </p>

            {/* Teachers Outliner Group */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Professores ({teachers.length})
                </span>
                {canEdit && onCreateTeacher && (
                  <button
                    type="button"
                    onClick={() => setAddingTeacher((v) => !v)}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-accent hover:bg-accent/10 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Novo</span>
                  </button>
                )}
              </div>

              {addingTeacher && canEdit && onCreateTeacher && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newTeacherName.trim()) return;
                    onCreateTeacher(
                      newTeacherName.trim(),
                      newTeacherDiscipline.trim() || 'Docente'
                    );
                    setNewTeacherName('');
                    setNewTeacherDiscipline('');
                    setAddingTeacher(false);
                  }}
                  className="rounded-lg border border-accent/40 bg-accent/5 p-2.5 space-y-2"
                >
                  <Input
                    value={newTeacherName}
                    onChange={(e) => setNewTeacherName(e.target.value)}
                    placeholder="Nome do professor"
                    aria-label="Nome do novo professor"
                    autoFocus
                    className="h-8 text-xs bg-background"
                  />
                  <Input
                    value={newTeacherDiscipline}
                    onChange={(e) => setNewTeacherDiscipline(e.target.value)}
                    placeholder="Disciplina principal"
                    aria-label="Disciplina do novo professor"
                    className="h-8 text-xs bg-background"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAddingTeacher(false)}
                      className="h-7 px-2 text-xs"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="h-7 px-2.5 text-xs bg-accent text-accent-foreground hover:bg-accent/90"
                    >
                      Salvar
                    </Button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {teachers.map((teacher) => {
                  const inDay = activeTeachers.some((t) => t.id === teacher.id);
                  const isEditingThis = editingTeacherId === teacher.id;

                  if (isEditingThis && canEdit && onUpdateTeacher) {
                    return (
                      <form
                        key={teacher.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!editTeacherName.trim()) return;
                          onUpdateTeacher(
                            teacher.id,
                            editTeacherName.trim(),
                            editTeacherDiscipline.trim() || 'Docente'
                          );
                          setEditingTeacherId(null);
                        }}
                        className="rounded-lg border border-accent bg-background p-2 space-y-1.5"
                      >
                        <Input
                          value={editTeacherName}
                          onChange={(e) => setEditTeacherName(e.target.value)}
                          aria-label="Editar nome do professor"
                          autoFocus
                          className="h-7 text-xs"
                        />
                        <Input
                          value={editTeacherDiscipline}
                          onChange={(e) =>
                            setEditTeacherDiscipline(e.target.value)
                          }
                          placeholder="Disciplina"
                          aria-label="Editar disciplina do professor"
                          className="h-7 text-xs"
                        />
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingTeacherId(null)}
                            aria-label="Cancelar edição"
                            className="h-6 w-6"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="submit"
                            size="icon"
                            aria-label="Salvar professor"
                            className="h-6 w-6 bg-accent text-accent-foreground hover:bg-accent/90"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={teacher.id}
                      draggable={canEdit}
                      onDragStart={(e) =>
                        startDragPayload(e, {
                          kind: 'teacher',
                          teacherId: teacher.id,
                        })
                      }
                      className={cn(
                        'flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                        inDay
                          ? 'border-accent/30 bg-accent/5 text-foreground'
                          : 'border-border bg-background hover:border-accent/40 text-foreground',
                        canEdit && 'cursor-grab active:cursor-grabbing'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar className="h-5 w-5 border border-border shrink-0">
                          <AvatarImage src={teacher.avatar} alt={teacher.name} />
                          <AvatarFallback className="text-[9px]">
                            {teacher.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium truncate">
                          {teacher.name}
                        </span>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          {onUpdateTeacher && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTeacherId(teacher.id);
                                setEditTeacherName(teacher.name);
                                setEditTeacherDiscipline(
                                  teacher.discipline || ''
                                );
                              }}
                              aria-label={`Editar professor ${teacher.name}`}
                              className="h-5 w-5 rounded hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                          {!inDay && (
                            <button
                              type="button"
                              onClick={() =>
                                onAddTeacherBranch(teacher.id, selectedDay)
                              }
                              aria-label={`Adicionar ${teacher.name} ao dia`}
                              className="h-5 w-5 rounded hover:bg-accent/15 text-accent inline-flex items-center justify-center"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Draggable Classes Group */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Turmas ({classes.length})
                </span>
                {canEdit && onCreateClass && (
                  <button
                    type="button"
                    onClick={() => setAddingClass((v) => !v)}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-accent hover:bg-accent/10 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Nova</span>
                  </button>
                )}
              </div>

              {addingClass && canEdit && onCreateClass && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newClassName.trim()) return;
                    onCreateClass(
                      newClassName.trim(),
                      newClassSubject.trim() || 'Disciplina Geral'
                    );
                    setNewClassName('');
                    setNewClassSubject('');
                    setAddingClass(false);
                  }}
                  className="rounded-lg border border-accent/40 bg-accent/5 p-2.5 space-y-2"
                >
                  <Input
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="Ex.: 2º Ano A — Médio"
                    aria-label="Nome da nova turma"
                    autoFocus
                    className="h-8 text-xs bg-background"
                  />
                  <Input
                    value={newClassSubject}
                    onChange={(e) => setNewClassSubject(e.target.value)}
                    placeholder="Disciplina inicial"
                    aria-label="Disciplina inicial da nova turma"
                    className="h-8 text-xs bg-background"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAddingClass(false)}
                      className="h-7 px-2 text-xs"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="h-7 px-2.5 text-xs bg-accent text-accent-foreground hover:bg-accent/90"
                    >
                      Salvar
                    </Button>
                  </div>
                </form>
              )}

              <div className="space-y-1.5">
                {classes.map((cls) => {
                  const color = getClassLabelColor(cls.id, classes);
                  const isEditingThis = editingClassId === cls.id;

                  if (isEditingThis && canEdit && onUpdateClass) {
                    return (
                      <form
                        key={cls.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!editClassName.trim()) return;
                          onUpdateClass(cls.id, editClassName.trim());
                          setEditingClassId(null);
                        }}
                        className="flex items-center gap-1 rounded-lg border border-accent bg-background p-1.5"
                      >
                        <Input
                          value={editClassName}
                          onChange={(e) => setEditClassName(e.target.value)}
                          aria-label="Editar nome da turma"
                          autoFocus
                          className="h-7 text-xs flex-1"
                        />
                        <Button
                          type="submit"
                          size="icon"
                          aria-label="Salvar turma"
                          className="h-7 w-7 bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditingClassId(null)}
                          aria-label="Cancelar edição da turma"
                          className="h-7 w-7 shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={cls.id}
                      draggable={canEdit}
                      onDragStart={(e) =>
                        startDragPayload(e, { kind: 'class', classId: cls.id })
                      }
                      className={cn(
                        'flex items-center justify-between gap-1.5 rounded-lg border border-border bg-background px-2.5 py-2 text-xs transition-colors hover:border-accent/50',
                        canEdit && 'cursor-grab active:cursor-grabbing'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span
                          className={cn(
                            'h-2.5 w-2.5 rounded-full shrink-0',
                            color.bg
                          )}
                        />
                        <span className="font-medium text-foreground truncate">
                          {cls.name}
                        </span>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          {onUpdateClass && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClassId(cls.id);
                                setEditClassName(cls.name);
                              }}
                              aria-label={`Editar turma ${cls.name}`}
                              className="h-5 w-5 rounded hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                          {activeTeachers[0] && (
                            <button
                              type="button"
                              onClick={() =>
                                onDropPaletteOnTeacher(
                                  activeTeachers[0].id,
                                  {
                                    kind: 'class',
                                    classId: cls.id,
                                  },
                                  selectedDay
                                )
                              }
                              title={`Adicionar aula de ${cls.name} ao mapa`}
                              aria-label={`Adicionar aula de ${cls.name}`}
                              className="h-5 w-5 rounded hover:bg-accent/15 text-accent inline-flex items-center justify-center"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Draggable Subjects Group */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  Disciplinas ({uniqueSubjects.length})
                </span>
                {canEdit && onAddSubject && classes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingSubject((v) => !v);
                      if (!newSubjectClassId && classes[0]) {
                        setNewSubjectClassId(classes[0].id);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-accent hover:bg-accent/10 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Nova</span>
                  </button>
                )}
              </div>

              {addingSubject && canEdit && onAddSubject && classes.length > 0 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const targetCls = newSubjectClassId || classes[0]?.id;
                    if (!newSubjectName.trim() || !targetCls) return;
                    onAddSubject(targetCls, newSubjectName.trim());
                    setNewSubjectName('');
                    setAddingSubject(false);
                  }}
                  className="rounded-lg border border-accent/40 bg-accent/5 p-2.5 space-y-2"
                >
                  <Input
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Ex.: Matemática"
                    aria-label="Nome da nova disciplina"
                    autoFocus
                    className="h-8 text-xs bg-background"
                  />
                  <select
                    value={newSubjectClassId || classes[0]?.id || ''}
                    onChange={(e) => setNewSubjectClassId(e.target.value)}
                    aria-label="Turma da disciplina"
                    className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAddingSubject(false)}
                      className="h-7 px-2 text-xs"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="h-7 px-2.5 text-xs bg-accent text-accent-foreground hover:bg-accent/90"
                    >
                      Salvar
                    </Button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap gap-1.5">
                {uniqueSubjects.map((item) => (
                  <button
                    key={item.subject}
                    type="button"
                    draggable={canEdit}
                    onClick={() => {
                      if (canEdit && activeTeachers[0]) {
                        onDropPaletteOnTeacher(
                          activeTeachers[0].id,
                          {
                            kind: 'subject',
                            subject: item.subject,
                            classId: item.classId,
                          },
                          selectedDay
                        );
                      }
                    }}
                    onDragStart={(e) =>
                      startDragPayload(e, {
                        kind: 'subject',
                        subject: item.subject,
                        classId: item.classId,
                      })
                    }
                    title="Arraste para um professor ou clique para adicionar"
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-foreground hover:border-accent/50 hover:bg-accent/5 transition-colors text-left',
                      canEdit && 'cursor-pointer active:cursor-grabbing'
                    )}
                  >
                    <GripVertical className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span className="truncate max-w-[170px]">
                      {item.subject}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* WHIMSICAL INFINITE DOT-GRID MIND MAP CANVAS */}
      <div
        ref={viewportRef}
        data-testid="whimsical-mindmap-canvas"
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onWheel={handleCanvasWheel}
        className={cn(
          'relative flex-1 min-w-0 min-h-[600px] overflow-hidden select-none bg-[#fafbfc] dark:bg-slate-950/90',
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        )}
        style={{
          backgroundImage:
            'radial-gradient(hsl(var(--border)) 1.25px, transparent 1.25px)',
          backgroundSize: `${Math.round(24 * zoom)}px ${Math.round(24 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* TOP FLOATING WHIMSICAL CANVAS TOOLBAR */}
        <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
            {!outlinerOpen && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOutlinerOpen(true)}
                className="h-9 gap-1.5 rounded-xl bg-card/95 backdrop-blur-md shadow-sm text-xs border-border"
              >
                <PanelLeftOpen className="h-3.5 w-3.5" />
                <span>Estrutura</span>
              </Button>
            )}

            {/* Scope Toggle: Selected Day vs Full Week Mind Map */}
            <div
              role="group"
              aria-label="Escopo do mapa mental"
              className="inline-flex items-center rounded-xl border border-border bg-card/95 backdrop-blur-md p-1 shadow-sm"
            >
              <button
                type="button"
                onClick={() => {
                  setScope('day');
                  setOutlinerOpen(true);
                  setCollapsedIds(new Set());
                }}
                data-testid="mindmap-scope-day"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                  scope === 'day'
                    ? 'bg-accent text-accent-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Dia ({getDayLabel(selectedDay).split('-')[0]})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope('week');
                  setOutlinerOpen(false);
                  setCollapsedIds(new Set());
                }}
                data-testid="mindmap-scope-week"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                  scope === 'week'
                    ? 'bg-accent text-accent-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <CalendarRange className="h-3.5 w-3.5" />
                <span>Semana Completa</span>
              </button>
            </div>

            {/* Whimsical Layout Geometry Toggle: Radial vs Horizontal Flow */}
            <div
              role="group"
              aria-label="Disposição das ramificações"
              className="inline-flex items-center rounded-xl border border-border bg-card/95 backdrop-blur-md p-1 shadow-sm"
            >
              <button
                type="button"
                onClick={() => setOrientation('radial')}
                data-testid="mindmap-layout-radial"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
                  orientation === 'radial'
                    ? 'bg-muted text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Network className="h-3.5 w-3.5" />
                <span>Radial</span>
              </button>
              <button
                type="button"
                onClick={() => setOrientation('horizontal')}
                data-testid="mindmap-layout-horizontal"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
                  orientation === 'horizontal'
                    ? 'bg-muted text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ChevronRight className="h-3.5 w-3.5" />
                <span>Fluxo →</span>
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleToggleAllBranches}
              className="h-9 gap-1.5 rounded-xl bg-card/95 backdrop-blur-md shadow-sm text-xs border-border"
            >
              {hasCollapsedBranches ? (
                <>
                  <Expand className="h-3.5 w-3.5" />
                  <span>Expandir</span>
                </>
              ) : (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Recolher</span>
                </>
              )}
            </Button>
          </div>

          {/* Right Action: Project Weekly Schedule */}
          {canEdit && onOpenWeeklyProjection && (
            <div className="pointer-events-auto">
              <Button
                type="button"
                onClick={onOpenWeeklyProjection}
                data-testid="mindmap-project-week-btn"
                className="h-9 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-sm gap-2 text-xs font-semibold px-3.5 whitespace-nowrap"
              >
                <CalendarRange className="h-3.5 w-3.5" />
                <span>Projetar semana</span>
              </Button>
            </div>
          )}
        </div>

        {/* TRANSFORMABLE WHIMSICAL TREE PLANE */}
        <div
          className="absolute top-0 left-0 will-change-transform"
          style={{
            width: `${layout.width}px`,
            height: `${layout.height}px`,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {/* SVG CUBIC BEZIER CONNECTORS LAYER */}
          <svg
            aria-hidden="true"
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="absolute inset-0 pointer-events-none overflow-visible"
          >
            {layout.edges.map((edge) => (
              <path
                key={edge.id}
                d={edge.path}
                fill="none"
                stroke={edge.stroke}
                strokeWidth={edge.hasConflict ? 2.5 : 2.15}
                strokeLinecap="round"
                strokeDasharray={edge.dashed ? '6 5' : undefined}
                opacity={edge.dashed ? 0.55 : 0.78}
              />
            ))}
          </svg>

          {/* POSITIONED WHIMSICAL NODES */}
          {layout.nodes.map((node) => {
            const isDropHighlight = dropNodeId === node.id;
            const isSelected = selectedNodeId === node.id;
            const outerEdgeSide = node.side === 'left' ? 'left' : 'right';

            // 1. ROOT HUB NODE
            if (node.kind === 'root') {
              return (
                <div
                  key={node.id}
                  data-mindmap-node="true"
                  data-testid="mindmap-root-node"
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    setDropNodeId(node.id);
                  }}
                  onDragLeave={() => {
                    if (dropNodeId === node.id) setDropNodeId(null);
                  }}
                  onDrop={(e) => handleNodeDrop(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                  className={cn(
                    'group absolute rounded-2xl bg-slate-900 text-white dark:bg-indigo-600 px-3.5 py-2 shadow-lg flex flex-col items-center justify-center text-center transition-shadow',
                    isDropHighlight && 'ring-4 ring-indigo-400/50'
                  )}
                >
                  <p className="text-[9px] font-medium text-slate-300 dark:text-indigo-100 leading-none">
                    {scope === 'week'
                      ? 'Projeção Semanal'
                      : 'Mapa Mental do Dia'}
                  </p>
                  <h2 className="font-headline text-sm font-bold tracking-tight truncate max-w-full mt-0.5">
                    {node.label}
                  </h2>
                  {node.subtitle && (
                    <p className="text-[10px] text-slate-300 dark:text-indigo-100/90 tabular-nums truncate max-w-full">
                      {node.subtitle}
                    </p>
                  )}

                  {/* Whimsical circular + quick-add handle (bottom-center in radial so it never collides with left/right curves) */}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={handleRootQuickAdd}
                      title={
                        scope === 'week'
                          ? 'Projetar horários da semana'
                          : nextUnaddedTeacher
                          ? `Adicionar ${nextUnaddedTeacher.name}`
                          : 'Adicionar nova aula'
                      }
                      aria-label={
                        scope === 'week'
                          ? 'Projetar horários da semana'
                          : 'Adicionar ramo de professor'
                      }
                      className={cn(
                        'absolute h-6 w-6 rounded-full bg-indigo-500 text-white border-2 border-white dark:border-slate-950 shadow-sm flex items-center justify-center hover:scale-110 hover:bg-indigo-600 transition-transform',
                        orientation === 'radial'
                          ? '-bottom-3 left-1/2 -translate-x-1/2'
                          : '-right-3 top-1/2 -translate-y-1/2'
                      )}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            }

            // 2. DAY BRANCH NODE (Weekly Mind Map Level 1)
            if (node.kind === 'day' && node.day) {
              const dayKey = node.day;
              return (
                <div
                  key={node.id}
                  data-mindmap-node="true"
                  data-testid={`mindmap-day-node-${dayKey}`}
                  onClick={() => setSelectedNodeId(node.id)}
                  onDoubleClick={() => {
                    onSelectDay?.(dayKey);
                    setScope('day');
                  }}
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    setDropNodeId(node.id);
                  }}
                  onDragLeave={() => {
                    if (dropNodeId === node.id) setDropNodeId(null);
                  }}
                  onDrop={(e) => handleNodeDrop(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    borderColor: node.hasConflict
                      ? '#dc2626'
                      : node.color.borderHex,
                  }}
                  className={cn(
                    'group absolute rounded-xl border-2 bg-card px-2.5 py-1.5 shadow-sm flex items-center justify-between gap-1.5 transition-shadow cursor-pointer',
                    isDropHighlight && 'ring-4 ring-accent/25',
                    isSelected && 'shadow-md'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full shrink-0',
                          node.hasConflict ? 'bg-destructive' : node.color.dotBg
                        )}
                      />
                      <span className="text-[11px] font-bold text-foreground truncate">
                        {node.label}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground tabular-nums mt-0.5 truncate">
                      {node.subtitle}
                    </p>
                  </div>

                  {/* Quick focus into single day + add lesson */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddLesson(undefined, dayKey);
                        }}
                        title={`Nova aula em ${node.label}`}
                        aria-label={`Nova aula em ${node.label}`}
                        className="h-6 w-6 rounded-full hover:bg-muted text-muted-foreground hover:text-accent inline-flex items-center justify-center transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Whimsical Collapse / Expand Pill on Outer Edge */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCollapseNode(node.id);
                    }}
                    aria-label={
                      node.collapsed
                        ? `Expandir ${node.label}`
                        : `Recolher ${node.label}`
                    }
                    className={cn(
                      'absolute top-1/2 -translate-y-1/2 h-6 min-w-6 px-1 rounded-full border border-border bg-card text-[10px] font-semibold text-foreground shadow-sm flex items-center justify-center hover:border-accent hover:text-accent transition-colors',
                      outerEdgeSide === 'left' ? '-left-3.5' : '-right-3.5'
                    )}
                  >
                    {node.collapsed ? (
                      <span className="tabular-nums">+{node.childCount}</span>
                    ) : outerEdgeSide === 'left' ? (
                      <ChevronRight className="h-3 w-3" />
                    ) : (
                      <ChevronLeft className="h-3 w-3" />
                    )}
                  </button>
                </div>
              );
            }

            // 3. TEACHER BRANCH NODE
            if (node.kind === 'teacher' && node.teacher) {
              const teacher = node.teacher;
              const branchDay = node.day || selectedDay;
              return (
                <div
                  key={node.id}
                  data-mindmap-node="true"
                  data-testid={`mindmap-teacher-node-${teacher.id}`}
                  onClick={() => setSelectedNodeId(node.id)}
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    setDropNodeId(node.id);
                  }}
                  onDragLeave={() => {
                    if (dropNodeId === node.id) setDropNodeId(null);
                  }}
                  onDrop={(e) => handleNodeDrop(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    borderColor: node.hasConflict
                      ? '#dc2626'
                      : node.color.borderHex,
                  }}
                  className={cn(
                    'group absolute rounded-xl border-2 bg-card px-2.5 py-1.5 shadow-sm flex items-center justify-between gap-1.5 transition-shadow',
                    isDropHighlight && 'ring-4 ring-accent/25 bg-accent/5',
                    isSelected && 'shadow-md'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar className="h-7 w-7 border border-border shrink-0">
                      <AvatarImage src={teacher.avatar} alt={teacher.name} />
                      <AvatarFallback className="text-[9px] font-semibold">
                        {teacher.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h3 className="text-[11px] font-bold text-foreground truncate leading-tight">
                        {teacher.name}
                      </h3>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                        {scope === 'week' ? (
                          <span className="tabular-nums">{node.subtitle}</span>
                        ) : (
                          <>
                            {node.subtitle} ·{' '}
                            <span className="tabular-nums">
                              {node.childCount}{' '}
                              {node.childCount === 1 ? 'aula' : 'aulas'}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {canEdit && node.childCount === 0 && scope === 'day' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveTeacherBranch(teacher.id);
                      }}
                      aria-label={`Remover ${teacher.name} do dia`}
                      className="h-6 w-6 rounded hover:bg-muted text-muted-foreground hover:text-destructive inline-flex items-center justify-center shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {/* Whimsical Outer Edge Controls: Collapse + Quick Add Lesson */}
                  <div
                    className={cn(
                      'absolute top-1/2 -translate-y-1/2 flex items-center gap-1',
                      outerEdgeSide === 'left'
                        ? '-left-3.5 flex-row-reverse'
                        : '-right-3.5'
                    )}
                  >
                    {node.childCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCollapseNode(node.id);
                        }}
                        aria-label={
                          node.collapsed
                            ? `Expandir aulas de ${teacher.name}`
                            : `Recolher aulas de ${teacher.name}`
                        }
                        className="h-6 min-w-6 px-1 rounded-full border border-border bg-card text-[10px] font-semibold text-foreground shadow-sm flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
                      >
                        {node.collapsed ? (
                          <span className="tabular-nums">+{node.childCount}</span>
                        ) : outerEdgeSide === 'left' ? (
                          <ChevronRight className="h-3 w-3" />
                        ) : (
                          <ChevronLeft className="h-3 w-3" />
                        )}
                      </button>
                    )}

                    {canEdit && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddLesson(teacher.id, branchDay);
                        }}
                        title={`Nova aula para ${teacher.name}`}
                        aria-label={`Nova aula para ${teacher.name}`}
                        style={{ backgroundColor: node.color.stroke }}
                        className="h-6 w-6 rounded-full text-white border-2 border-white dark:border-slate-950 shadow-sm flex items-center justify-center hover:scale-110 transition-transform"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // 4. EMPTY DROP / QUICK-ADD LEAF NODE
            if (node.kind === 'empty-slot') {
              const targetDay = node.day || selectedDay;
              return (
                <button
                  key={node.id}
                  type="button"
                  data-mindmap-node="true"
                  onClick={() => {
                    if (!canEdit) return;
                    onAddLesson(node.teacher?.id, targetDay);
                  }}
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    setDropNodeId(node.id);
                  }}
                  onDragLeave={() => {
                    if (dropNodeId === node.id) setDropNodeId(null);
                  }}
                  onDrop={(e) => handleNodeDrop(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                  className={cn(
                    'absolute rounded-xl border border-dashed bg-card/85 px-3 text-xs text-muted-foreground flex items-center justify-center gap-1.5 transition-colors hover:border-accent hover:text-accent',
                    isDropHighlight
                      ? 'border-accent bg-accent/10 text-accent font-medium'
                      : 'border-border'
                  )}
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{node.label}</span>
                </button>
              );
            }

            // 5. LESSON LEAF NODE (Whimsical crisp horizontal card)
            if (node.kind === 'lesson' && node.lesson) {
              const lesson = node.lesson;
              const classColor = getClassLabelColor(lesson.classId, classes);
              return (
                <article
                  key={node.id}
                  data-mindmap-node="true"
                  draggable={canEdit}
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    if (canEdit) onEditLesson(lesson);
                  }}
                  onDragStart={(e) =>
                    startDragPayload(e, {
                      kind: 'lesson',
                      lessonId: lesson.id,
                    })
                  }
                  onDragEnd={() => {
                    setDraggedLessonId(null);
                    setDropNodeId(null);
                  }}
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    e.stopPropagation();
                    setDropNodeId(node.id);
                  }}
                  onDragLeave={() => {
                    if (dropNodeId === node.id) setDropNodeId(null);
                  }}
                  onDrop={(e) => handleNodeDrop(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                  className={cn(
                    'group absolute rounded-xl border bg-card px-2.5 py-1.5 shadow-sm flex flex-col justify-between transition-all',
                    canEdit && 'cursor-pointer hover:shadow-md active:cursor-grabbing',
                    node.hasConflict
                      ? 'border-destructive ring-2 ring-destructive/20'
                      : node.hasWarning
                      ? 'border-amber-500/80'
                      : isDropHighlight
                      ? 'border-accent ring-2 ring-accent/25'
                      : 'border-border hover:border-accent/60',
                    draggedLessonId === lesson.id && 'opacity-50'
                  )}
                >
                  {/* Top Row: Time + Period + Conflict / Menu */}
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 text-[10px] font-semibold tabular-nums whitespace-nowrap min-w-0">
                      <GripVertical className="h-3 w-3 text-muted-foreground shrink-0" />
                      <Clock
                        className="h-2.5 w-2.5 shrink-0"
                        style={{ color: node.color.stroke }}
                      />
                      <span className="text-foreground">
                        {lesson.startTime}–{lesson.endTime}
                      </span>
                      <span className="text-[9px] font-normal text-muted-foreground truncate">
                        · {getPeriodLabel(lesson.startTime)}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {node.hasConflict && (
                        <AlertTriangle
                          className="h-3 w-3 text-destructive shrink-0"
                          aria-label="Conflito de horário"
                        />
                      )}
                      {canEdit && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Ações para ${lesson.subject}`}
                              className="h-5 w-5 rounded hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center opacity-70 group-hover:opacity-100 transition-opacity"
                            >
                              <MoreVertical className="h-3 w-3" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem
                              onSelect={() => onEditLesson(lesson)}
                              className="gap-2 text-xs cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Editar aula</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => onDuplicateLesson(lesson)}
                              className="gap-2 text-xs cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Duplicar aula</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={() => onDeleteLesson(lesson.id)}
                              className="gap-2 text-xs text-destructive focus:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>

                  {/* Middle Row: Subject */}
                  <p className="text-[11px] font-bold text-foreground truncate leading-tight">
                    {node.label}
                  </p>

                  {/* Bottom Row: Class + Room unboxed metadata */}
                  <div className="flex items-center justify-between gap-1.5 text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate font-medium text-foreground/85">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full shrink-0',
                          classColor.bg
                        )}
                      />
                      <span className="truncate">{node.className}</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 shrink-0 truncate max-w-[82px]">
                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        {lesson.room || 'Sem sala'}
                      </span>
                    </span>
                  </div>
                </article>
              );
            }

            return null;
          })}
        </div>

        {/* BOTTOM-LEFT SUBTLE HINT */}
        <div className="pointer-events-none absolute bottom-3.5 left-3.5 z-10 hidden sm:flex items-center gap-2 rounded-lg border border-border/80 bg-card/90 backdrop-blur-sm px-2.5 py-1.5 text-[11px] text-muted-foreground shadow-2xs">
          <span>
            Arraste o fundo para mover · Clique em um nó para editar ·{' '}
            {scope === 'week'
              ? 'Duplo clique em um dia para focar'
              : 'Alterne para Semana Completa para ver toda a grade'}
          </span>
        </div>

        {/* BOTTOM-RIGHT WHIMSICAL FLOATING ZOOM & FIT CONTROLS */}
        <div className="absolute bottom-3.5 right-3.5 z-20 inline-flex items-center gap-1 rounded-xl border border-border bg-card/95 backdrop-blur-md p-1 shadow-sm">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() =>
              setZoom((z) => Number(Math.max(0.3, z - 0.1).toFixed(2)))
            }
            aria-label="Diminuir zoom do mapa mental"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="min-w-[44px] text-center font-mono text-[11px] font-medium text-foreground tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() =>
              setZoom((z) => Number(Math.min(1.5, z + 0.1).toFixed(2)))
            }
            aria-label="Aumentar zoom do mapa mental"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <div className="h-4 w-px bg-border mx-0.5" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={fitToViewport}
            title="Ajustar mapa à tela"
            aria-label="Ajustar mapa à tela"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
