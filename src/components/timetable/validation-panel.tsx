'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type {
  ClassData,
  DayOfWeek,
  TimetableConflict,
  TimetableLesson,
  User,
} from '@/lib/types';
import { getDayLabel } from '@/lib/timetable-engine';

interface GeminiTimetableAdvice {
  summary: string;
  recommendations: Array<{
    title: string;
    action: string;
    priority: string;
  }>;
}

interface ValidationPanelProps {
  conflicts: TimetableConflict[];
  lessons: TimetableLesson[];
  teachers: User[];
  classes: ClassData[];
  selectedDay: DayOfWeek;
}

const CONFLICT_TYPE_LABELS: Record<TimetableConflict['type'], string> = {
  teacher_double_booked: 'Choque de Professor',
  class_double_booked: 'Choque de Turma',
  room_conflict: 'Conflito de Sala',
  incomplete_slot: 'Horário Incompleto',
  invalid_time: 'Horário Inconsistente',
};

export function ValidationPanel({
  conflicts,
  lessons,
  teachers,
  classes,
  selectedDay,
}: ValidationPanelProps) {
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [advice, setAdvice] = React.useState<GeminiTimetableAdvice | null>(null);

  const errorCount = conflicts.filter((c) => c.severity === 'error').length;
  const warningCount = conflicts.filter((c) => c.severity === 'warning').length;

  const handleAskGemini = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));
      const classMap = new Map(classes.map((c) => [c.id, c.name]));

      const res = await fetch('/api/gemini/timetable/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dayLabel: getDayLabel(selectedDay),
          lessons: lessons.map((l) => ({
            id: l.id,
            day: getDayLabel(l.day),
            teacherName: teacherMap.get(l.teacherId) || 'Professor',
            className: classMap.get(l.classId) || 'Turma',
            subject: l.subject,
            room: l.room,
            startTime: l.startTime,
            endTime: l.endTime,
          })),
          conflicts: conflicts.map((c) => ({
            type: CONFLICT_TYPE_LABELS[c.type],
            day: getDayLabel(c.day),
            message: c.message,
          })),
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Falha ao consultar o Gemini AI.');
      }
      setAdvice(payload as GeminiTimetableAdvice);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Não foi possível gerar sugestões.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-border">
        <div className="flex items-center gap-2.5">
          {conflicts.length === 0 ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          )}
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Validação Automática da Grade
            </h2>
            <p className="text-xs text-muted-foreground">
              {conflicts.length === 0
                ? 'Nenhum choque de professor, turma, sala ou horário incompleto detectado.'
                : `${errorCount} conflito(s) crítico(s) e ${warningCount} aviso(s) encontrado(s).`}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={aiLoading || lessons.length === 0}
          onClick={handleAskGemini}
          className="h-8 gap-1.5 text-xs"
        >
          {aiLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-accent" />
          )}
          <span>
            {aiLoading
              ? 'Analisando com Gemini...'
              : 'Sugerir ajustes com Gemini AI'}
          </span>
        </Button>
      </div>

      {conflicts.length > 0 && (
        <ul className="divide-y divide-border max-h-60 overflow-y-auto">
          {conflicts.map((conflict) => (
            <li
              key={conflict.id}
              className="flex items-start gap-2.5 px-4 py-2.5 text-xs"
            >
              {conflict.severity === 'error' ? (
                <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <span className="font-semibold text-foreground">
                  {CONFLICT_TYPE_LABELS[conflict.type]}:
                </span>{' '}
                <span className="text-muted-foreground">{conflict.message}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {aiError && (
        <div className="border-t border-border bg-destructive/5 px-4 py-3 text-xs text-destructive">
          {aiError}
        </div>
      )}

      {advice && (
        <div className="border-t border-border bg-accent/5 px-4 py-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Recomendações do Gemini AI</span>
          </div>
          <p className="text-xs text-foreground leading-relaxed">
            {advice.summary}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {advice.recommendations.map((rec, index) => (
              <div
                key={index}
                className="rounded-lg border border-border bg-card p-2.5 text-xs space-y-1"
              >
                <p className="font-semibold text-foreground">{rec.title}</p>
                <p className="text-muted-foreground leading-relaxed">
                  {rec.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
