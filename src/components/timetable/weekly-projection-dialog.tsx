'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Copy,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type {
  ClassData,
  DayOfWeek,
  TimetableLesson,
  User,
} from '@/lib/types';
import {
  DAYS_OF_WEEK,
  getDayLabel,
  validateTimetable,
} from '@/lib/timetable-engine';
import {
  projectWeeklyTimetable,
  type WeeklyProjectionMode,
} from '@/lib/whimsical-mindmap';
import { cn } from '@/lib/utils';

interface WeeklyProjectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSourceDay: DayOfWeek;
  existingLessons: TimetableLesson[];
  teachers: User[];
  classes: ClassData[];
  schoolId?: string;
  onApplyProjection: (
    nextLessons: TimetableLesson[],
    addedCount: number,
    targetDays: DayOfWeek[]
  ) => void;
}

const MODE_OPTIONS: Array<{
  id: WeeklyProjectionMode;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'rotate',
    title: 'Rotacionar dia modelo',
    description:
      'Projeta a estrutura do dia escolhido para o restante da semana variando turmas e horários sem conflitos.',
    icon: RefreshCw,
  },
  {
    id: 'replicate',
    title: 'Replicar dia modelo',
    description:
      'Espelha os professores, disciplinas e horários do dia selecionado nos dias de destino marcados.',
    icon: Copy,
  },
  {
    id: 'auto-balance',
    title: 'Balancear semana automaticamente',
    description:
      'Distribui professores, turmas e salas cadastradas nos dias selecionados evitando qualquer choque.',
    icon: Sparkles,
  },
];

export function WeeklyProjectionDialog({
  open,
  onOpenChange,
  defaultSourceDay,
  existingLessons,
  teachers,
  classes,
  schoolId,
  onApplyProjection,
}: WeeklyProjectionDialogProps) {
  const [mode, setMode] = React.useState<WeeklyProjectionMode>('rotate');
  const [sourceDay, setSourceDay] = React.useState<DayOfWeek>(defaultSourceDay);
  const [targetDays, setTargetDays] = React.useState<DayOfWeek[]>([
    'terca',
    'quarta',
    'quinta',
    'sexta',
  ]);
  const [replaceTargetDays, setReplaceTargetDays] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setSourceDay(defaultSourceDay);
      const defaults = (
        ['segunda', 'terca', 'quarta', 'quinta', 'sexta'] as DayOfWeek[]
      ).filter((d) => d !== defaultSourceDay);
      setTargetDays(defaults);
    }
  }, [open, defaultSourceDay]);

  const toggleTargetDay = (day: DayOfWeek) => {
    setTargetDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const sourceLessonsCount = React.useMemo(
    () => existingLessons.filter((l) => l.day === sourceDay).length,
    [existingLessons, sourceDay]
  );

  const preview = React.useMemo(() => {
    const result = projectWeeklyTimetable({
      existingLessons,
      sourceDay,
      targetDays,
      teachers,
      classes,
      mode,
      replaceTargetDays,
      schoolId,
    });
    const conflicts = validateTimetable(result.nextLessons, teachers, classes);
    return {
      ...result,
      conflicts,
    };
  }, [
    existingLessons,
    sourceDay,
    targetDays,
    teachers,
    classes,
    mode,
    replaceTargetDays,
    schoolId,
  ]);

  const canApply = preview.addedLessons.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-xl rounded-2xl border-border p-0 gap-0 overflow-hidden"
        data-testid="weekly-projection-dialog"
      >
        <DialogHeader className="border-b border-border px-6 py-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent">
            <CalendarRange className="h-4 w-4" />
            <span>Projeção Semanal · Mapa Mental</span>
          </div>
          <DialogTitle className="font-headline text-xl font-bold text-foreground">
            Projetar horários para a semana inteira
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
            Use o dia montado no mapa mental como base ou distribua a grade
            automaticamente de segunda a sexta sem choques de professor, turma ou
            sala.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[62vh] overflow-y-auto px-6 py-5 space-y-5">
          {/* Strategy Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Estratégia de projeção
            </Label>
            <div className="grid grid-cols-1 gap-2">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                      active
                        ? 'border-accent bg-accent/10'
                        : 'border-border bg-card hover:bg-muted/50'
                    )}
                  >
                    <div
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        active
                          ? 'bg-accent text-accent-foreground'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        {opt.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source Day Selector (for replicate/rotate) */}
          {mode !== 'auto-balance' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground">
                  Dia modelo de origem
                </Label>
                <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                  {sourceLessonsCount}{' '}
                  {sourceLessonsCount === 1 ? 'aula base' : 'aulas base'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map((d) => {
                  const count = existingLessons.filter(
                    (l) => l.day === d.key
                  ).length;
                  const active = sourceDay === d.key;
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => {
                        setSourceDay(d.key);
                        setTargetDays((prev) =>
                          prev.filter((target) => target !== d.key)
                        );
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? 'border-accent bg-accent text-accent-foreground'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span>{d.shortLabel}</span>
                      <span className="font-mono text-[10px] opacity-80 tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
              {sourceLessonsCount === 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {getDayLabel(sourceDay)} ainda não possui aulas cadastradas.
                  Escolha outro dia modelo ou use &ldquo;Balancear semana
                  automaticamente&rdquo;.
                </p>
              )}
            </div>
          )}

          {/* Target Days Multi-Select */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Dias de destino na semana
            </Label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {DAYS_OF_WEEK.map((d) => {
                const disabled = mode !== 'auto-balance' && d.key === sourceDay;
                const checked = targetDays.includes(d.key) && !disabled;
                return (
                  <button
                    key={d.key}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleTargetDay(d.key)}
                    className={cn(
                      'rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
                      disabled
                        ? 'border-border/50 bg-muted/40 text-muted-foreground/50 cursor-not-allowed'
                        : checked
                        ? 'border-accent bg-accent/12 text-accent'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    )}
                  >
                    {d.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Replace existing toggle */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 px-3.5 py-3">
            <div className="space-y-0.5">
              <Label
                htmlFor="replace-target-days"
                className="text-xs font-semibold text-foreground cursor-pointer"
              >
                Substituir aulas existentes nos dias de destino
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Desativado: preserva aulas já montadas e preenche apenas horários
                livres.
              </p>
            </div>
            <Switch
              id="replace-target-days"
              checked={replaceTargetDays}
              onCheckedChange={setReplaceTargetDays}
            />
          </div>

        </div>

        {/* Live Validation & Projection Preview (pinned above footer for immediate visibility) */}
        <div className="border-t border-border bg-card px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-foreground tabular-nums">
              Prévia: +{preview.addedLessons.length} aula(s) projetada(s) ·{' '}
              {preview.nextLessons.length} total na semana
            </p>
            <p className="text-[11px] text-muted-foreground">
              {preview.skippedCount > 0
                ? `${preview.skippedCount} slot(s) ignorado(s) automaticamente para evitar sobreposição.`
                : 'Todos os horários encaixam perfeitamente nos dias escolhidos.'}
            </p>
          </div>
          <div
            className={cn(
              'inline-flex items-center gap-1.5 text-xs font-semibold shrink-0',
              preview.conflicts.length === 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-destructive'
            )}
          >
            {preview.conflicts.length === 0 ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>0 conflitos</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4" />
                <span>{preview.conflicts.length} alerta(s)</span>
              </>
            )}
          </div>
        </div>

        <DialogFooter className="border-t border-border bg-muted/25 px-6 py-3.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!canApply}
            onClick={() => {
              onApplyProjection(
                preview.nextLessons,
                preview.addedLessons.length,
                targetDays
              );
              onOpenChange(false);
            }}
            data-testid="confirm-weekly-projection-btn"
            className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-xs font-semibold"
          >
            <CalendarRange className="h-4 w-4" />
            <span>Aplicar projeção na semana</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
