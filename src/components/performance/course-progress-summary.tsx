'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import type { ClassContent } from '@/lib/types';
import { Repeat, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Label } from '../ui/label';
import { Button } from '../ui/button';

type CourseProgressSummaryProps = {
  progress: number;
  makeupLessons: ClassContent[];
  onRescheduleRequest: (lesson: ClassContent) => void;
};

export function CourseProgressSummary({
  progress,
  makeupLessons,
  onRescheduleRequest,
}: CourseProgressSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumo do Progresso do Curso</CardTitle>
        <CardDescription>
          Progresso geral de conclusão e aulas recomendadas para reposição.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label className="text-sm font-medium text-muted-foreground">
            Taxa de Conclusão (Baseado em Presença)
          </Label>
          <div className="mt-2 flex items-center gap-4">
            <Progress value={progress} className="h-3 flex-1" />
            <span className="text-lg font-bold text-primary">{progress}%</span>
          </div>
        </div>

        <div>
          <h4 className="mb-3 flex items-center text-base font-semibold">
            <Repeat className="mr-2 h-5 w-5 text-primary" />
            Aulas para Reposição
          </h4>
          {makeupLessons.length > 0 ? (
            <ul className="space-y-3 rounded-lg border p-4">
              {makeupLessons.map((lesson) => (
                <li
                  key={lesson.id}
                  className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center"
                >
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {lesson.title}
                    </p>
                    <Badge
                      variant="outline"
                      className="mt-1 flex items-center gap-2"
                    >
                      <CalendarDays className="h-3 w-3" />
                      {format(new Date(lesson.start), 'P', {
                        locale: ptBR,
                      })}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRescheduleRequest(lesson)}
                    className="border-accent text-accent hover:bg-accent/10"
                  >
                    <Repeat className="mr-2 h-4 w-4" />
                    Repor Aula
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center justify-center rounded-lg border-2 border-dashed bg-card p-8 text-center text-muted-foreground">
              <p>Parabéns! Nenhuma aula para repor.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
