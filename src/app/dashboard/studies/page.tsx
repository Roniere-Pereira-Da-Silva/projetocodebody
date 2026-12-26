
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  startOfWeek,
  endOfWeek,
  format,
  isToday,
  isYesterday,
  eachDayOfInterval,
  isSameDay,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Plus, Check, CalendarPlus, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import type { User, Goal, ClassData, ClassContent } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { mockClasses } from '@/lib/data';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const initialGoals: Goal[] = [];

const frequencyOptions = [
  { value: 1, label: '1x na semana', emoji: '😊' },
  { value: 2, label: '2x na semana', emoji: '😀' },
  { value: 3, label: '3x na semana', emoji: '😃' },
  { value: 4, label: '4x na semana', emoji: '😄' },
  { value: 5, label: '5x na semana', emoji: '😁' },
  { value: 6, label: '6x na semana', emoji: '🤩' },
  { value: 7, label: 'Todos dias da semana', emoji: '🔥' },
];

export default function StudiesPage() {
  const [currentUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    const userJson = localStorage.getItem('currentUser');
    return userJson ? JSON.parse(userJson) : null;
  });

  const [allGoals, setAllGoals] = useLocalStorage<Goal[]>(
    'weekly-goals',
    initialGoals
  );
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const { toast } = useToast();
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);


  const userGoals = useMemo(
    () => allGoals.filter((g) => g.userId === currentUser?.id),
    [allGoals, currentUser]
  );
  
  const userClasses = useMemo(
    () => classes.filter((c) => c.teacherId === currentUser?.id),
    [classes, currentUser]
  );

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  const weekInterval = { start: weekStart, end: weekEnd };

  const { weeklyCompletions, totalWeeklyGoals } = useMemo(() => {
    let completions = 0;
    let totalGoals = 0;
    userGoals.forEach((goal) => {
      totalGoals += goal.frequency;
      goal.completions.forEach((completion) => {
        const compDate = new Date(completion.date);
        if (compDate >= weekStart && compDate <= weekEnd) {
          completions++;
        }
      });
    });
    return { weeklyCompletions: completions, totalWeeklyGoals: totalGoals };
  }, [userGoals, weekStart, weekEnd]);

  const progressPercentage =
    totalWeeklyGoals > 0 ? (weeklyCompletions / totalWeeklyGoals) * 100 : 0;

  const handleGoalDialog = (goal: Goal | null) => {
    setEditingGoal(goal);
    setIsGoalDialogOpen(true);
  };
  
  const handleDeleteDialog = (goal: Goal) => {
    setEditingGoal(goal);
    setIsDeleteDialogOpen(true);
  };

  const handleSaveGoal = (
    title: string,
    frequency: number,
    targetClassId?: string
  ) => {
    if (!currentUser) return;

    if (editingGoal) {
      // Update existing goal
      const updatedGoal = { ...editingGoal, title, frequency };
      setAllGoals(prev => prev.map(g => g.id === editingGoal.id ? updatedGoal : g));
      toast({ title: 'Meta atualizada!', description: `"${title}" foi salva.` });
    } else {
      // Add new goal
      const newGoal: Goal = {
        id: `goal-${Date.now()}`,
        userId: currentUser.id,
        title,
        frequency,
        completions: [],
      };
      setAllGoals((prev) => [...prev, newGoal]);
      toast({ title: 'Meta cadastrada!', description: `"${title}" foi adicionada.` });
      
      // Add to class calendar if a class is selected
      if (targetClassId && targetClassId !== 'none') {
        const targetClass = classes.find(c => c.id === targetClassId);
        if (targetClass) {
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(10, 0, 0, 0); // Default to 10 AM tomorrow
          const endOfEvent = new Date(tomorrow.getTime() + 60 * 60 * 1000); // 1 hour duration
          
          const newContent: ClassContent = {
            id: `content-goal-${Date.now()}`,
            title: `Meta: ${title}`,
            type: 'Meta de Estudo',
            description: JSON.stringify({ description: `Meta de estudo do planejamento semanal.`, frequency: frequency }),
            start: tomorrow.toISOString(),
            end: endOfEvent.toISOString(),
            color: '#8b5cf6' // violet-500
          };

          const updatedClasses = classes.map(c => 
              c.id === targetClassId
                  ? { ...c, contents: [...c.contents, newContent] }
                  : c
          );
          setClasses(updatedClasses);
          toast({
              title: 'Meta Adicionada ao Calendário!',
              description: `Um evento para "${title}" foi criado na turma ${targetClass.name}.`
          });
        }
      }
    }
    
    setIsGoalDialogOpen(false);
    setEditingGoal(null);
  };

  const handleDeleteGoal = () => {
    if (!editingGoal) return;
    setAllGoals(prev => prev.filter(g => g.id !== editingGoal.id));
    toast({
        title: 'Meta Excluída',
        description: `A meta "${editingGoal.title}" foi removida.`,
        variant: 'destructive',
    });
    setIsDeleteDialogOpen(false);
    setEditingGoal(null);
  }

  const handleCompleteGoal = (goalId: string) => {
    setAllGoals((prev) =>
      prev.map((goal) => {
        if (goal.id === goalId) {
          const todayCompletion = goal.completions.find((c) =>
            isSameDay(new Date(c.date), today)
          );
          const completionsThisWeek = goal.completions.filter((c) => {
            const compDate = new Date(c.date);
            return compDate >= weekStart && compDate <= weekEnd;
          }).length;

          if (completionsThisWeek >= goal.frequency) {
            toast({
              title: 'Meta já batida!',
              description: 'Você já completou essa meta para a semana.',
              variant: 'default',
            });
            return goal;
          }

          if (todayCompletion) {
            toast({
              title: 'Já concluído hoje!',
              description: 'Você já marcou esta meta como concluída hoje.',
              variant: 'default',
            });
            return goal;
          }

          return {
            ...goal,
            completions: [
              ...goal.completions,
              { date: new Date().toISOString() },
            ],
          };
        }
        return goal;
      })
    );
    const goal = userGoals.find((g) => g.id === goalId);
    toast({
      title: `Parabéns!`,
      description: `Meta "${goal?.title}" concluída hoje.`,
    });
  };

  const groupedCompletions = useMemo(() => {
    const groups: Record<string, { date: string; title: string; time: string }[]> =
      {};
    const daysToDisplay = eachDayOfInterval({
      start: endOfWeek(today, { weekStartsOn: -6 }),
      end: today,
    }).reverse();

    daysToDisplay.forEach((day) => {
      const dateKey = format(day, 'yyyy-MM-dd');
      groups[dateKey] = [];
    });

    userGoals.forEach((goal) => {
      goal.completions.forEach((comp) => {
        const compDate = new Date(comp.date);
        const dateKey = format(compDate, 'yyyy-MM-dd');
        if (groups[dateKey]) {
          groups[dateKey].push({
            date: dateKey,
            title: goal.title,
            time: format(compDate, 'HH:mm'),
          });
        }
      });
    });

    return Object.entries(groups)
      .filter(([, comps]) => comps.length > 0)
      .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime());
  }, [userGoals, today]);

  const getDayLabel = (dateStr: string) => {
    const date = new Date(dateStr.replace(/-/g, '/'));
    if (isToday(date)) return 'Hoje';
    if (isYesterday(date)) return 'Ontem';
    return format(date, "eeee, dd 'de' MMMM", { locale: ptBR });
  };

  return (
    <>
      <div className="container mx-auto p-4 sm:p-6 md:p-8">
        <div className="mb-6">
          <h1 className="font-headline text-3xl font-bold text-primary">
            Planejamento de Estudos
          </h1>
          <p className="mt-1 text-muted-foreground">
            Defina e acompanhe suas metas de estudo semanais para manter o foco e a disciplina.
          </p>
        </div>
        {userGoals.length === 0 ? (
          <div className="flex h-[60vh] flex-col items-center justify-center text-center">
            <div className="mb-4 inline-block">
              <Logo className="h-24 w-24 opacity-50" />
            </div>
            <h2 className="text-2xl font-semibold text-foreground">
              Comece a sua jornada!
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              Você ainda não cadastrou nenhuma meta. Que tal cadastrar uma agora
              mesmo?
            </p>
            <Button className="mt-6" onClick={() => handleGoalDialog(null)}>
              <Plus className="mr-2 h-4 w-4" /> Cadastrar Meta
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>
                    {format(weekStart, 'dd')} a{' '}
                    {format(weekEnd, "dd 'de' MMMM", { locale: ptBR })}
                  </CardTitle>
                  <CardDescription>
                    Você completou {weeklyCompletions} de {totalWeeklyGoals}{' '}
                    metas nessa semana.
                  </CardDescription>
                </div>
                <Button onClick={() => handleGoalDialog(null)}>
                  <Plus className="mr-2 h-4 w-4" /> Cadastrar Meta
                </Button>
              </CardHeader>
              <CardContent>
                <Progress value={progressPercentage} className="h-3" />
                <div className="mt-4 flex flex-wrap gap-2">
                  {userGoals.map((goal) => (
                     <div key={goal.id} className="flex items-center rounded-md border bg-background">
                      <Button
                        variant="ghost"
                        className="rounded-r-none border-r"
                        onClick={() => handleCompleteGoal(goal.id)}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        {goal.title}
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                           <Button variant="ghost" size="icon" className="h-full w-8 rounded-l-none">
                              <MoreVertical className="h-4 w-4" />
                           </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                           <DropdownMenuItem onSelect={() => handleGoalDialog(goal)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Editar
                           </DropdownMenuItem>
                           <DropdownMenuItem onSelect={() => handleDeleteDialog(goal)} className="text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Excluir
                           </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sua semana</CardTitle>
                <CardDescription>
                  Um resumo das metas que você completou.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {groupedCompletions.length > 0 ? (
                  <div className="space-y-4">
                    {groupedCompletions.map(([date, completions]) => (
                      <div key={date}>
                        <h3 className="font-semibold text-foreground">
                          {getDayLabel(date)}
                        </h3>
                        <ul className="mt-2 space-y-2 border-l-2 border-border pl-4">
                          {completions.map((comp, index) => (
                            <li
                              key={index}
                              className="flex items-center gap-3 text-sm"
                            >
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-white">
                                <Check className="h-3 w-3" />
                              </div>
                              <span>
                                Você completou{' '}
                                <span className="font-semibold text-primary">
                                  "{comp.title}"
                                </span>{' '}
                                às {comp.time}h
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted-foreground">
                    <p>Nenhuma meta concluída ainda esta semana.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <AddGoalDialog
        isOpen={isGoalDialogOpen}
        onOpenChange={setIsGoalDialogOpen}
        onSaveGoal={handleSaveGoal}
        classes={userClasses}
        goal={editingGoal}
      />
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
               Isso excluirá permanentemente a meta "{editingGoal?.title}". Esta ação
              não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteGoal}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir Meta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// --- AddGoalDialog Component ---
function AddGoalDialog({
  isOpen,
  onOpenChange,
  onSaveGoal,
  classes,
  goal
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveGoal: (
    title: string,
    frequency: number,
    targetClassId?: string
  ) => void;
  classes: ClassData[];
  goal: Goal | null;
}) {
  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<number | null>(null);
  const [targetClassId, setTargetClassId] = useState<string>('none');
  const { toast } = useToast();
  
  useEffect(() => {
    if (isOpen) {
      if (goal) {
        setTitle(goal.title);
        setFrequency(goal.frequency);
        setTargetClassId('none'); // Don't allow changing class association on edit for simplicity
      } else {
        setTitle('');
        setFrequency(null);
        setTargetClassId('none');
      }
    }
  }, [isOpen, goal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || frequency === null) {
      toast({
        title: 'Campos incompletos',
        description: 'Por favor, defina a atividade e a frequência.',
        variant: 'destructive',
      });
      return;
    }
    onSaveGoal(title, frequency, targetClassId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{goal ? 'Editar Meta' : 'Cadastrar Meta'}</DialogTitle>
            <DialogDescription>
              {goal 
                ? 'Atualize os detalhes da sua meta.' 
                : 'Adicione atividades que te fazem bem e que você quer praticar toda semana.'
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="goal-title">Qual a atividade?</Label>
              <Input
                id="goal-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Praticar exercícios, meditar, etc..."
              />
            </div>
            <div className="space-y-2">
              <Label>Quantas vezes na semana?</Label>
              <RadioGroup
                value={frequency?.toString()}
                onValueChange={(value) => setFrequency(Number(value))}
                className="space-y-1"
              >
                {frequencyOptions.map((opt) => (
                  <Label
                    key={opt.value}
                    className={cn(
                      'flex items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground',
                      frequency === opt.value && 'border-primary'
                    )}
                  >
                    <span>{opt.label}</span>
                    <div className="flex items-center gap-2">
                      <span>{opt.emoji}</span>
                      <RadioGroupItem
                        value={opt.value.toString()}
                        id={`freq-${opt.value}`}
                      />
                    </div>
                  </Label>
                ))}
              </RadioGroup>
            </div>
             <div className="space-y-2">
              <Label htmlFor="target-class">
                <div className="flex items-center gap-2">
                    <CalendarPlus className="h-4 w-4 text-muted-foreground" />
                    <span>Adicionar ao Calendário da Turma (Opcional)</span>
                </div>
              </Label>
              <Select value={targetClassId} onValueChange={setTargetClassId} disabled={!!goal}>
                <SelectTrigger id="target-class">
                  <SelectValue placeholder="Nenhuma turma selecionada" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhuma</SelectItem>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Fechar
            </Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
