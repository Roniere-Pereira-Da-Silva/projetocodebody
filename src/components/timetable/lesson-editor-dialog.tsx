'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  DEFAULT_ROOMS,
  DEFAULT_TIME_SLOTS,
} from '@/lib/timetable-engine';

interface LessonEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teachers: User[];
  classes: ClassData[];
  defaultDay: DayOfWeek;
  defaultTeacherId?: string;
  editingLesson: TimetableLesson | null;
  onSave: (lesson: Omit<TimetableLesson, 'id' | 'order'>, existingId?: string) => void;
}

export function LessonEditorDialog({
  open,
  onOpenChange,
  teachers,
  classes,
  defaultDay,
  defaultTeacherId,
  editingLesson,
  onSave,
}: LessonEditorDialogProps) {
  const [day, setDay] = React.useState<DayOfWeek>(defaultDay);
  const [teacherId, setTeacherId] = React.useState<string>('');
  const [classId, setClassId] = React.useState<string>('');
  const [subject, setSubject] = React.useState<string>('');
  const [room, setRoom] = React.useState<string>('Sala 101');
  const [startTime, setStartTime] = React.useState<string>('07:30');
  const [endTime, setEndTime] = React.useState<string>('08:20');
  const [lessonCount, setLessonCount] = React.useState<number>(1);
  const [notes, setNotes] = React.useState<string>('');

  const addMinutes = (hhmm: string, delta: number) => {
    const [h, m] = hhmm.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
    const total = Math.min(h * 60 + m + delta, 23 * 60 + 55);
    const nh = String(Math.floor(total / 60)).padStart(2, '0');
    const nm = String(total % 60).padStart(2, '0');
    return `${nh}:${nm}`;
  };

  React.useEffect(() => {
    if (!open) return;
    if (editingLesson) {
      setDay(editingLesson.day);
      setTeacherId(editingLesson.teacherId);
      setClassId(editingLesson.classId);
      setSubject(editingLesson.subject);
      setRoom(editingLesson.room);
      setStartTime(editingLesson.startTime);
      setEndTime(editingLesson.endTime);
      setLessonCount(editingLesson.lessonCount || 1);
      setNotes(editingLesson.notes || '');
    } else {
      const initialTeacher = defaultTeacherId || teachers[0]?.id || '';
      const initialClass = classes[0]?.id || '';
      const initialSubject = classes[0]?.subjects[0] || '';
      setDay(defaultDay);
      setTeacherId(initialTeacher);
      setClassId(initialClass);
      setSubject(initialSubject);
      setRoom('Sala 101');
      setStartTime('07:30');
      setEndTime('08:20');
      setLessonCount(1);
      setNotes('');
    }
  }, [open, editingLesson, defaultDay, defaultTeacherId, teachers, classes]);

  const selectedClass = React.useMemo(
    () => classes.find((c) => c.id === classId),
    [classes, classId]
  );

  const availableSubjects = React.useMemo(() => {
    const set = new Set<string>();
    if (selectedClass?.subjects) {
      selectedClass.subjects.forEach((s) => set.add(s));
    }
    if (subject) set.add(subject);
    return Array.from(set);
  }, [selectedClass, subject]);

  const handleClassChange = (newClassId: string) => {
    setClassId(newClassId);
    const cls = classes.find((c) => c.id === newClassId);
    if (cls && cls.subjects.length > 0 && !cls.subjects.includes(subject)) {
      setSubject(cls.subjects[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        day,
        teacherId,
        classId,
        subject: subject.trim(),
        room: room.trim(),
        startTime,
        endTime,
        lessonCount,
        notes: notes.trim() || undefined,
      },
      editingLesson?.id
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-xl border-border bg-card">
        <DialogHeader>
          <DialogTitle className="font-headline text-lg font-bold text-foreground">
            {editingLesson ? 'Editar aula na grade' : 'Adicionar aula ao horário'}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Selecione o professor, turma, disciplina, sala, quantidade de aulas e horário.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="lesson-day">Dia da semana</Label>
              <Select value={day} onValueChange={(v) => setDay(v as DayOfWeek)}>
                <SelectTrigger id="lesson-day" className="bg-background">
                  <SelectValue placeholder="Selecione o dia" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS_OF_WEEK.map((d) => (
                    <SelectItem key={d.key} value={d.key}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-teacher">Professor</Label>
              <Select value={teacherId} onValueChange={setTeacherId}>
                <SelectTrigger id="lesson-teacher" className="bg-background">
                  <SelectValue placeholder="Selecione o professor" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="lesson-class">Turma</Label>
              <Select value={classId} onValueChange={handleClassChange}>
                <SelectTrigger id="lesson-class" className="bg-background">
                  <SelectValue placeholder="Selecione a turma" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-room">Sala / Laboratório</Label>
              <Input
                id="lesson-room"
                list="timetable-room-presets"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Ex.: Sala 101 ou Lab. Informática"
                className="bg-background"
              />
              <datalist id="timetable-room-presets">
                {DEFAULT_ROOMS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="lesson-subject">Disciplina</Label>
              <Input
                id="lesson-subject"
                list="timetable-subject-presets"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Selecione ou digite a disciplina"
                className="bg-background"
              />
              <datalist id="timetable-subject-presets">
                {availableSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-count">Qtd. de aulas</Label>
              <Select
                value={String(lessonCount)}
                onValueChange={(v) => {
                  const count = Number(v);
                  setLessonCount(count);
                  setEndTime(addMinutes(startTime, count * 50));
                }}
              >
                <SelectTrigger id="lesson-count" className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 aula (50m)</SelectItem>
                  <SelectItem value="2">2 aulas (gem.)</SelectItem>
                  <SelectItem value="3">3 aulas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Faixa de horário</Label>
              <span className="text-[11px] text-muted-foreground">
                Atalhos rápidos
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_TIME_SLOTS.slice(0, 5).map((slot) => {
                const active =
                  startTime === slot.startTime && endTime === slot.endTime;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    onClick={() => {
                      setStartTime(slot.startTime);
                      setEndTime(
                        lessonCount > 1
                          ? addMinutes(slot.startTime, lessonCount * 50)
                          : slot.endTime
                      );
                    }}
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                      active
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {slot.label} · {slot.startTime}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <Label htmlFor="lesson-start" className="text-xs text-muted-foreground">
                  Início
                </Label>
                <Input
                  id="lesson-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="bg-background tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="lesson-end" className="text-xs text-muted-foreground">
                  Término
                </Label>
                <Input
                  id="lesson-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="bg-background tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lesson-notes">Observações (opcional)</Label>
            <Input
              id="lesson-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Levar Chromebooks ou aula prática em dupla"
              className="bg-background"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {editingLesson ? 'Salvar alterações' : 'Adicionar aula'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
