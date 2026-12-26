
'use client';

import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Student,
  ClassData,
  ClassContent
} from '@/lib/types';
import { Award, User, TrendingUp, Hand, CheckSquare, CheckCircle2, Brain, Plus, Users, RotateCcw, ChevronRight, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '../ui/scroll-area';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';

type PointsTabProps = {
  classId?: string;
  contents?: ClassContent[];
  students: Student[];
  selectedSubject: string;
  onSaveStudentPoints: (studentId: string, pointsToAdd: number) => void;
  onCompleteActivity?: (studentId: string, activityId: string, pointsToAdd: number) => void;
};

// Ações ajustadas para escala decimal (para não inflar a nota de 10 para 20)
const pointActions = [
  { label: 'Participação ativa', points: 2, icon: Hand, color: 'bg-blue-50 text-blue-700 border-blue-100' },
  { label: 'Bom comportamento', points: 1, icon: CheckSquare, color: 'bg-green-50 text-green-700 border-green-100' },
  { label: 'Auxílio a colegas', points: 2, icon: Users, color: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
  { label: 'Intervenção relevante', points: 3, icon: MessageCircle, color: 'bg-purple-50 text-purple-700 border-purple-100' },
];

export function PointsTab({
  classId,
  contents,
  students,
  selectedSubject,
  onSaveStudentPoints,
  onCompleteActivity,
}: PointsTabProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [isActivityDialogOpen, setIsActivityDialogOpen] = useState(false);
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);

  const selectedStudent = useMemo(() =>
    students.find((s) => s.id === selectedStudentId)
  , [students, selectedStudentId]);

  const currentClass = useMemo(() => {
    if (classId) {
      return classes.find((c) => c.id === classId);
    }
    return classes.find((c) => c.students.some((s) => s.id === selectedStudentId));
  }, [classes, classId, selectedStudentId]);

  const availableActivities = useMemo(() => {
    const sourceContents = contents || currentClass?.contents || [];
    return sourceContents.filter(
      (c) =>
        (c.type === 'Atividade' || c.type === 'Atividade de Programação') &&
        (c.subject === selectedSubject || !c.subject)
    );
  }, [contents, currentClass, selectedSubject]);

  const handleAddPoints = (points: number) => {
    if (selectedStudentId) {
      onSaveStudentPoints(selectedStudentId, points);
    }
  };

  const handleCompleteActivity = (activityId: string, points: number) => {
    if (!selectedStudentId) return;

    if (onCompleteActivity) {
      onCompleteActivity(selectedStudentId, activityId, points);
      setIsActivityDialogOpen(false);
      return;
    }

    if (!currentClass) return;

    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id === currentClass.id) {
          const updatedContents = (cls.contents || []).map((content) => {
            if (content.id === activityId) {
              return {
                ...content,
                deliveredBy: [...(content.deliveredBy || []), selectedStudentId],
              };
            }
            return content;
          });
          return { ...cls, contents: updatedContents };
        }
        return cls;
      })
    );

    onSaveStudentPoints(selectedStudentId, points);
    setIsActivityDialogOpen(false);
  };

  const handleResetPoints = () => {
    if (selectedStudentId && selectedStudent) {
      const currentPoints = selectedStudent.subjectPoints?.[selectedSubject] || 0;
      onSaveStudentPoints(selectedStudentId, -currentPoints);
    }
  };
  
  const getInitials = (name: string | undefined) => {
    if (!name) return '';
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <Card className="rounded-3xl border-none shadow-xl ring-1 ring-border">
      <CardHeader className="pb-8">
        <CardTitle className="text-2xl font-black text-primary uppercase tracking-tighter">Pontos de Desenvolvimento</CardTitle>
        <CardDescription>
          Gamificação e reforço positivo para {selectedSubject}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-8 max-w-sm">
          <Label htmlFor="student-points-selector" className="text-[10px] font-black uppercase text-muted-foreground mb-2 block">Selecione o Aluno</Label>
          <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
            <SelectTrigger id="student-points-selector" className="h-12 rounded-xl bg-slate-50 border-none font-bold">
              <SelectValue placeholder="Selecione um aluno..." />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                        <AvatarImage src={student.avatar} data-ai-hint="person face" />
                        <AvatarFallback>{getInitials(student.name)}</AvatarFallback>
                    </Avatar>
                    <span>{student.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedStudentId ? (
          <div className="space-y-8">
            <div className="relative flex flex-col items-center justify-center rounded-[2.5rem] border-2 border-dashed bg-slate-50/50 p-8 text-center transition-all hover:border-primary/20">
                <div className="absolute right-6 top-6">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="text-[10px] font-black uppercase text-muted-foreground hover:text-destructive">
                        <RotateCcw className="mr-1 h-3.5 w-3.5" /> Zerar Pontos
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-3xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black">Zerar pontos de {selectedStudent?.name}?</AlertDialogTitle>
                        <AlertDialogDescription>Esta ação afetará apenas a pontuação extra de {selectedSubject}.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl font-bold">Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleResetPoints} className="bg-destructive hover:bg-destructive/90 rounded-xl font-bold">Confirmar</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>

                 <Avatar className="h-24 w-24 mb-4 ring-4 ring-white shadow-xl">
                    <AvatarImage src={selectedStudent?.avatar} data-ai-hint="person face" />
                    <AvatarFallback className="text-3xl font-black">{getInitials(selectedStudent?.name)}</AvatarFallback>
                </Avatar>
              <h3 className="text-xl font-black text-slate-800">{selectedStudent?.name}</h3>
              <div className="flex items-baseline gap-3 mt-2">
                 <p className="text-6xl font-black text-primary tracking-tighter">
                    {selectedStudent?.subjectPoints?.[selectedSubject] || 0}
                 </p>
                 <span className="text-xs font-black uppercase text-muted-foreground tracking-widest">pontos acumulados</span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-[10px] font-black uppercase text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  <TrendingUp className="h-3 w-3" />
                  Impacto no Boletim: +{((selectedStudent?.subjectPoints?.[selectedSubject] || 0) / 50).toFixed(1)} pt
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Button
                  variant="outline"
                  className="h-24 w-full justify-start p-6 text-left hover:scale-[1.02] transition-transform bg-amber-50 text-amber-800 border-amber-100 rounded-2xl shadow-sm"
                  onClick={() => setIsActivityDialogOpen(true)}
              >
                  <div className="flex w-full items-center justify-between">
                      <div className="flex items-center gap-4">
                          <div className="p-3 bg-white rounded-xl shadow-sm"><CheckSquare className="h-6 w-6" /></div>
                          <div className="flex flex-col leading-tight">
                              <span className="font-black text-xs uppercase tracking-tight">Atividade</span>
                              <span className="text-[10px] font-bold opacity-80">Conclusão de tarefa</span>
                          </div>
                      </div>
                      <Plus className="h-4 w-4" />
                  </div>
              </Button>

              {pointActions.map((action) => (
                <Button
                  key={action.label}
                  variant="outline"
                  className={cn("h-24 w-full justify-start p-6 text-left hover:scale-[1.02] transition-transform rounded-2xl shadow-sm border", action.color)}
                  onClick={() => handleAddPoints(action.points)}
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white rounded-xl shadow-sm"><action.icon className="h-6 w-6" /></div>
                        <div className="flex flex-col leading-tight">
                            <span className="font-black text-xs uppercase tracking-tight">{action.label}</span>
                            <span className="text-[10px] font-bold opacity-80">Reforço positivo</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 font-black text-lg">
                        <Plus className="h-4 w-4" />
                        <span>{action.points}</span>
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-64 flex-col items-center justify-center rounded-[2rem] border-2 border-dashed bg-slate-50/30 text-center">
            <User className="h-12 w-12 text-muted-foreground/30" />
            <h3 className="mt-4 text-xl font-black text-muted-foreground uppercase tracking-tight">Aguardando Seleção</h3>
            <p className="mt-1 text-xs text-muted-foreground font-medium">Escolha um aluno para iniciar a gamificação.</p>
          </div>
        )}
      </CardContent>

      <Dialog open={isActivityDialogOpen} onOpenChange={setIsActivityDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-[2rem] p-8">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase tracking-tight">Tarefas de {selectedSubject}</DialogTitle>
                <DialogDescription className="font-medium">Selecione a tarefa concluída para atribuir os pontos.</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[350px] mt-6 -mx-2 px-2">
                <div className="space-y-3">
                    {availableActivities.length > 0 ? availableActivities.map(activity => {
                        const isDone = activity.deliveredBy?.includes(selectedStudentId);
                        return (
                            <button
                                key={activity.id}
                                disabled={isDone}
                                onClick={() => handleCompleteActivity(activity.id, activity.maxPoints || 5)}
                                className={cn(
                                    "w-full flex items-center justify-between p-4 rounded-2xl border-2 text-left transition-all",
                                    isDone ? "bg-muted/50 opacity-40 cursor-not-allowed border-transparent" : "hover:bg-slate-50 hover:border-primary/20 border-slate-100"
                                )}
                            >
                                <div className="space-y-1">
                                    <p className="font-black text-sm uppercase tracking-tight">{activity.title}</p>
                                    <div className="flex items-center gap-2">
                                        <Badge variant="secondary" className="text-[9px] font-bold px-1.5">{activity.maxPoints || 5} PTS</Badge>
                                        <span className="text-[10px] text-muted-foreground font-medium italic">Disponível</span>
                                    </div>
                                </div>
                                {isDone ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <ChevronRight className="h-5 w-5 text-slate-300" />}
                            </button>
                        );
                    }) : (
                        <div className="py-12 text-center space-y-3">
                            <CheckSquare className="h-10 w-10 mx-auto text-muted-foreground/20" />
                            <p className="text-xs text-muted-foreground font-medium">Sem atividades registradas nesta matéria.</p>
                        </div>
                    )}
                </div>
            </ScrollArea>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

