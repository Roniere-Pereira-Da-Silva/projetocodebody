'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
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
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData, User, DailyActivity, Question, ClassContent } from '@/lib/types';
import { 
  Plus, 
  HelpCircle, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  MessageCircle, 
  Trash2, 
  Calendar,
  FileText,
  RefreshCw,
  Code2,
  Send,
  PlusCircle,
  Sparkles,
  Loader2,
  Pencil,
  Brain
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { generateQuestions } from '@/ai/flows/generate-questions-flow';
import { generateProgrammingActivity } from '@/ai/flows/generate-programming-activity-flow';

export default function DailyQuestionsPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [activities, setActivities] = useLocalStorage<DailyActivity[]>('daily-activities', []);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isAddQuestionDialogOpen, setIsAddQuestionDialogOpen] = useState(false);
  const [isAddTechChallengeDialogOpen, setIsAddTechChallengeDialogOpen] = useState(false);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    const user = JSON.parse(userJson);
    setCurrentUser(user);
    setLoading(false);

    if (user.role === 'student' && user.classId) {
        setSelectedClassId(user.classId);
    }
  }, [router]);

  const availableClasses = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin' || currentUser.accountType === 'individual') return classes;
    if (currentUser.role === 'teacher') return classes.filter(c => c.teacherId === currentUser.id);
    return classes.filter(c => c.id === currentUser.classId);
  }, [classes, currentUser]);

  const selectedClass = useMemo(() => 
    availableClasses.find(c => c.id === selectedClassId), 
    [availableClasses, selectedClassId]
  );

  const filteredActivities = useMemo(() => {
    if (!selectedClassId) return [];
    return activities.filter(a => 
      a.classId === selectedClassId && 
      (selectedSubject === 'all' || !selectedSubject || a.subject === selectedSubject)
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activities, selectedClassId, selectedSubject]);

  const activeActivity = useMemo(() => 
    activities.find(a => a.id === activeActivityId), 
    [activities, activeActivityId]
  );

  useEffect(() => {
    if (filteredActivities.length > 0 && !activeActivityId) {
        setActiveActivityId(filteredActivities[0].id);
    }
  }, [filteredActivities, activeActivityId]);

  const handleCreateActivity = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const subject = formData.get('subject') as string;

    const newActivity: DailyActivity = {
      id: `da-${Date.now()}`,
      classId: selectedClassId,
      subject,
      title,
      date: new Date().toISOString(),
      questions: [],
      showAnswers: false,
    };

    setActivities([newActivity, ...activities]);
    toast({ title: 'Atividade Criada', description: 'Agora adicione as perguntas ou use a IA.' });
    setIsCreateDialogOpen(false);
    setActiveActivityId(newActivity.id);
  };

  const handleAddQuestion = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeActivityId) return;

    const formData = new FormData(e.currentTarget);
    const text = formData.get('text') as string;
    const correctAnswer = formData.get('correctAnswer') as string;
    const comment = formData.get('comment') as string;

    if (editingQuestion) {
        setActivities(prev => prev.map(a => 
            a.id === activeActivityId 
                ? { ...a, questions: a.questions.map(q => q.id === editingQuestion.id ? { ...q, text, correctAnswer, comment } : q) } 
                : a
        ));
        toast({ title: 'Questão Atualizada' });
    } else {
        const newQuestion: Question = {
          id: `q-${Date.now()}`,
          text,
          correctAnswer,
          comment,
        };
        setActivities(prev => prev.map(a => 
          a.id === activeActivityId ? { ...a, questions: [...a.questions, newQuestion] } : a
        ));
        toast({ title: 'Pergunta Adicionada' });
    }

    setIsAddQuestionDialogOpen(false);
    setEditingQuestion(null);
  };

  const handleAddManualTechChallenge = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeActivityId) return;

    const formData = new FormData(e.currentTarget);
    const desc = formData.get('description') as string;
    const requirements = formData.get('requirements') as string;
    const solution = formData.get('solution') as string;
    const difficulty = formData.get('difficulty') as string;

    const newQuestion: Question = {
      id: `q-tech-${Date.now()}`,
      text: `[DESAFIO TÉCNICO] ${desc}\n\nRequisitos:\n${requirements}`,
      correctAnswer: solution,
      comment: `Nível de Dificuldade: ${difficulty}.`
    };

    setActivities(prev => prev.map(a => 
      a.id === activeActivityId ? { ...a, questions: [...a.questions, newQuestion] } : a
    ));

    toast({ title: 'Desafio Técnico Adicionado!' });
    setIsAddTechChallengeDialogOpen(false);
  };

  const handleAiGeneration = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeActivityId) return;

    const formData = new FormData(e.currentTarget);
    const topic = formData.get('topic') as string;
    const count = Number(formData.get('count'));
    const type = formData.get('type') as string;

    setIsAiLoading(true);
    try {
        if (type === 'questions') {
            const result = await generateQuestions({ topic, count });
            const newQuestions: Question[] = result.questions.map(q => ({
                id: `q-ai-${Date.now()}-${Math.random()}`,
                text: q.text,
                correctAnswer: q.correctAnswer,
                comment: q.comment
            }));
            setActivities(prev => prev.map(a => 
                a.id === activeActivityId ? { ...a, questions: [...a.questions, ...newQuestions] } : a
            ));
            toast({ title: 'Questões Geradas!', description: `${newQuestions.length} novas perguntas foram adicionadas.` });
        } else {
            const result = await generateProgrammingActivity({ topic });
            const newQuestion: Question = {
                id: `q-ai-tech-${Date.now()}`,
                text: `[DESAFIO TÉCNICO] ${result.description}\n\nRequisitos:\n${result.requirements.join('\n')}`,
                correctAnswer: result.starterCode,
                comment: `Dificuldade Estimada: ${result.difficulty}.`
            };
            setActivities(prev => prev.map(a => 
                a.id === activeActivityId ? { ...a, questions: [...a.questions, newQuestion] } : a
            ));
            toast({ title: 'Desafio de Programação Criado!' });
        }
        setIsAiDialogOpen(false);
    } catch (error) {
        toast({ title: 'Erro na IA', description: 'Não foi possível gerar o conteúdo.', variant: 'destructive' });
    } finally {
        setIsAiLoading(false);
    }
  };

  const handleSyncWithActivities = () => {
    if (!activeActivity || !selectedClass) return;

    const newContent: ClassContent = {
      id: `sync-${activeActivity.id}`,
      title: `[DIA] ${activeActivity.title}`,
      type: 'Atividade',
      description: `Atividade do Dia de ${activeActivity.subject}. Responda às questões propostas no painel de Atividade do Dia.`,
      start: activeActivity.date,
      end: new Date(new Date(activeActivity.date).getTime() + 24 * 60 * 60 * 1000).toISOString(),
      color: '#0ea5e9',
      subject: activeActivity.subject,
      maxPoints: activeActivity.questions.length * 2,
    };

    setClasses(prev => prev.map(cls => {
      if (cls.id === selectedClass.id) {
        const contents = cls.contents.filter(c => c.id !== newContent.id);
        return { ...cls, contents: [newContent, ...contents] };
      }
      return cls;
    }));

    toast({ title: 'Sincronizado!', description: 'A atividade agora aparece no painel geral da turma.' });
  };

  const toggleAnswers = (activityId: string, show: boolean) => {
    setActivities(prev => prev.map(a => 
      a.id === activityId ? { ...a, showAnswers: show } : a
    ));
  };

  const deleteActivity = (id: string) => {
    setActivities(activities.filter(a => a.id !== id));
    if (activeActivityId === id) setActiveActivityId(null);
    toast({ title: 'Atividade Excluída', variant: 'destructive' });
  };

  const deleteQuestion = (activityId: string, questionId: string) => {
    setActivities(prev => prev.map(a => 
        a.id === activityId ? { ...a, questions: a.questions.filter(q => q.id !== questionId) } : a
    ));
  };

  if (loading || !currentUser) return <div className="p-8 text-center">Carregando...</div>;

  const isTeacher = currentUser.role !== 'student';
  const isSynced = selectedClass?.contents.some(c => c.id === `sync-${activeActivityId}`);

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="sticky top-0 z-20 bg-background border-b shadow-sm p-4">
        <div className="container mx-auto flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-3 pr-4 border-r mr-2">
                <div className="bg-primary p-2 rounded-lg text-white">
                    <HelpCircle className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-black uppercase tracking-tight">Atividade do Dia</h1>
            </div>
            
            <div className="flex flex-1 items-center gap-3">
                <div className="w-[180px]">
                    <Select value={selectedClassId} onValueChange={(val) => { setSelectedClassId(val); setActiveActivityId(null); }} disabled={currentUser.role === 'student'}>
                        <SelectTrigger className="bg-background h-10 border-none font-bold shadow-sm">
                            <SelectValue placeholder="Turma" />
                        </SelectTrigger>
                        <SelectContent>
                            {availableClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>

                <div className="w-[180px]">
                    <Select value={activeActivityId || 'none'} onValueChange={setActiveActivityId} disabled={filteredActivities.length === 0}>
                        <SelectTrigger className="bg-background h-10 border-none font-bold shadow-sm">
                            <SelectValue placeholder="Selecione a Atividade" />
                        </SelectTrigger>
                        <SelectContent>
                            {filteredActivities.map(act => (
                                <SelectItem key={act.id} value={act.id}>{act.title}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {isTeacher && selectedClassId && (
                <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2 bg-primary rounded-xl h-10 font-bold px-6">
                    <Plus className="h-4 w-4" /> Nova Atividade
                </Button>
            )}
        </div>
      </div>

      <main className="container mx-auto py-8 px-4">
          {activeActivity ? (
              <div className="max-w-4xl mx-auto space-y-8">
                  <Card className="rounded-[2.5rem] border-none shadow-xl ring-1 ring-border overflow-hidden">
                    <CardHeader className="pb-8 bg-white border-b">
                        <div className="flex flex-col lg:flex-row justify-between items-start gap-6">
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                    <Calendar className="h-4 w-4" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">{format(new Date(activeActivity.date), 'PPP', { locale: ptBR })}</span>
                                </div>
                                <div className="flex items-center gap-4">
                                    <h2 className="text-4xl font-black text-primary tracking-tighter uppercase">{activeActivity.title}</h2>
                                    {isTeacher && (
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="rounded-3xl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="text-2xl font-black">Excluir Atividade?</AlertDialogTitle>
                                                    <AlertDialogDescription>Esta ação removerá esta atividade e todas as suas perguntas permanentemente.</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => deleteActivity(activeActivity.id)} className="bg-destructive text-white font-bold rounded-xl">Excluir</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    )}
                                </div>
                                <div className="flex items-center gap-2 mt-3">
                                    <Badge className="bg-primary/5 text-primary border-none font-black text-[9px] px-3">{activeActivity.subject}</Badge>
                                    <span className="text-xs font-bold text-muted-foreground">• {activeActivity.questions.length} questões</span>
                                    {isSynced && <Badge variant="outline" className="text-[9px] text-blue-600 border-blue-200 bg-blue-50 font-black"><RefreshCw className="mr-1 h-3 w-3" /> Sincronizada</Badge>}
                                </div>
                            </div>
                            
                            {isTeacher && (
                                <div className="flex flex-col gap-3 w-full lg:w-auto">
                                    <div className="flex gap-2">
                                        <Button 
                                            onClick={() => setIsAiDialogOpen(true)}
                                            className="flex-1 lg:flex-none gap-2 font-black uppercase tracking-tight h-12 rounded-2xl bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-200"
                                        >
                                            <Sparkles className="h-4 w-4" /> Gerar com IA
                                        </Button>
                                        <Button 
                                            onClick={() => toggleAnswers(activeActivity.id, !activeActivity.showAnswers)}
                                            variant={activeActivity.showAnswers ? "default" : "outline"}
                                            className={cn("flex-1 lg:flex-none gap-2 font-black uppercase tracking-tight h-12 rounded-2xl", activeActivity.showAnswers && "bg-emerald-600 hover:bg-emerald-700")}
                                        >
                                            {activeActivity.showAnswers ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                            Gabarito
                                        </Button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button variant="secondary" size="sm" onClick={() => { setEditingQuestion(null); setIsAddQuestionDialogOpen(true); }} className="gap-2 rounded-xl font-bold h-10">
                                            <Plus className="h-4 w-4" /> Questão Manual
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={handleSyncWithActivities} className="gap-2 rounded-xl font-bold h-10 border-blue-200 text-blue-600">
                                            <RefreshCw className="h-4 w-4" /> Sincronizar
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </CardHeader>
                  </Card>

                  <div className="space-y-6 pb-20">
                      {activeActivity.questions.length > 0 ? (
                          activeActivity.questions.map((q, idx) => (
                              <Card key={q.id} className="rounded-[2rem] border-none shadow-md ring-1 ring-border overflow-hidden group bg-white">
                                  <CardContent className="p-8">
                                      <div className="flex items-start gap-6">
                                          <div className="flex-none w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-lg">
                                              {idx + 1}
                                          </div>
                                          <div className="flex-1 space-y-6">
                                              <div className="space-y-2">
                                                  {q.text.startsWith('[DESAFIO TÉCNICO]') ? (
                                                       <div className="p-6 bg-amber-50 border border-amber-100 rounded-[1.5rem]">
                                                          <div className="flex items-center gap-2 text-amber-700 mb-3 font-black text-[10px] uppercase tracking-widest">
                                                              <Code2 className="h-4 w-4" /> Desafio Prático
                                                          </div>
                                                          <p className="text-xl font-bold leading-tight text-amber-900 whitespace-pre-wrap">
                                                              {q.text.replace('[DESAFIO TÉCNICO]', '').trim()}
                                                          </p>
                                                       </div>
                                                  ) : (
                                                      <p className="text-2xl font-bold leading-tight text-slate-800">
                                                          {q.text}
                                                      </p>
                                                  )}
                                              </div>
                                              
                                              {!isTeacher && (
                                                <div className="space-y-3 bg-slate-50 p-6 rounded-2xl">
                                                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Sua Resposta Digitada (Rascunho)</Label>
                                                    <Textarea 
                                                        placeholder="Digite aqui sua resposta para ajudar na organização..." 
                                                        className="min-h-[100px] bg-white rounded-xl border-none shadow-inner focus-visible:ring-primary"
                                                    />
                                                    <div className="flex justify-end">
                                                        <Button size="sm" className="rounded-xl gap-2 font-bold bg-primary text-white">
                                                            <Send className="h-3 w-3" /> Registrar Rascunho
                                                        </Button>
                                                    </div>
                                                </div>
                                              )}

                                              {activeActivity.showAnswers && (
                                                  <div className="animate-in fade-in slide-in-from-top-2">
                                                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-6 space-y-4">
                                                          <div className="flex items-center gap-2 text-emerald-700">
                                                              <CheckCircle2 className="h-5 w-5" />
                                                              <span className="text-[10px] font-black uppercase tracking-widest">Resposta Correta / Gabarito</span>
                                                          </div>
                                                          {q.correctAnswer.includes('function') || q.correctAnswer.includes('import') || q.correctAnswer.length > 50 ? (
                                                              <pre className="bg-slate-900 text-slate-100 p-5 rounded-xl text-xs overflow-x-auto font-mono ring-4 ring-slate-800">
                                                                  <code>{q.correctAnswer}</code>
                                                              </pre>
                                                          ) : (
                                                              <p className="text-xl font-black text-emerald-900">{q.correctAnswer}</p>
                                                          )}
                                                          {q.comment && (
                                                              <div className="pt-4 border-t border-emerald-100 mt-2">
                                                                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                                                      <MessageCircle className="h-3 w-3" />
                                                                      <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-600">Comentário Pedagógico</span>
                                                                  </div>
                                                                  <p className="text-sm text-emerald-800 italic font-medium leading-relaxed">{q.comment}</p>
                                                              </div>
                                                          )}
                                                      </div>
                                                  </div>
                                              )}
                                          </div>
                                          {isTeacher && (
                                              <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                  <Button 
                                                      variant="ghost" 
                                                      size="icon" 
                                                      className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-slate-100"
                                                      onClick={() => { setEditingQuestion(q); setIsAddQuestionDialogOpen(true); }}
                                                  >
                                                      <Pencil className="h-4 w-4" />
                                                  </Button>
                                                  <Button 
                                                      variant="ghost" 
                                                      size="icon" 
                                                      className="h-9 w-9 rounded-xl text-muted-foreground hover:text-destructive hover:bg-red-50"
                                                      onClick={() => deleteQuestion(activeActivity.id, q.id)}
                                                  >
                                                      <Trash2 className="h-4 w-4" />
                                                  </Button>
                                              </div>
                                          )}
                                      </div>
                                  </CardContent>
                              </Card>
                          ))
                      ) : (
                          <div className="py-24 text-center border-2 border-dashed rounded-[3rem] bg-white/50 space-y-6">
                              <div className="p-6 bg-white rounded-full w-24 h-24 mx-auto shadow-inner flex items-center justify-center">
                                  <Brain className="h-12 w-12 text-muted-foreground/20" />
                              </div>
                              <div className="space-y-2">
                                <h3 className="text-xl font-black uppercase text-muted-foreground tracking-tighter">Nenhuma questão registrada</h3>
                                <p className="text-sm text-muted-foreground/60 max-w-xs mx-auto font-medium">Use o Assistente de IA ou adicione perguntas manualmente para começar.</p>
                              </div>
                              {isTeacher && (
                                  <div className="flex flex-wrap gap-4 justify-center">
                                      <Button onClick={() => setIsAiDialogOpen(true)} className="gap-2 bg-violet-600 hover:bg-violet-700 rounded-xl h-11 px-8 font-bold shadow-lg shadow-violet-100">
                                          <Sparkles className="h-4 w-4" /> Usar Assistente de IA
                                      </Button>
                                      <Button variant="outline" onClick={() => setIsAddQuestionDialogOpen(true)} className="gap-2 rounded-xl h-11 px-8 font-bold">
                                          <Pencil className="h-4 w-4" /> Preencher Manualmente
                                      </Button>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
              </div>
          ) : (
              <div className="flex flex-col items-center justify-center py-40 text-center space-y-4">
                  <div className="h-20 w-20 bg-muted/20 rounded-[2rem] flex items-center justify-center text-muted-foreground/20">
                    <FileText className="h-10 w-10" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black uppercase tracking-tighter text-muted-foreground">Aguardando Seleção</h3>
                    <p className="text-muted-foreground mt-2 max-w-sm mx-auto font-medium">
                        Escolha uma turma e uma atividade no menu superior para visualizar o conteúdo.
                    </p>
                  </div>
              </div>
          )}
      </main>

      {/* DIALOGS */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] p-8">
            <form onSubmit={handleCreateActivity}>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tight">Nova Atividade</DialogTitle>
                    <DialogDescription>Inicie uma nova sequência de estudos para os alunos.</DialogDescription>
                </DialogHeader>
                <div className="space-y-5 py-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Título da Atividade</Label>
                        <Input name="title" placeholder="Ex: Revisão de Algoritmos" required className="h-12 rounded-2xl bg-slate-50 border-none font-bold shadow-sm" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Disciplina</Label>
                        <Select name="subject" required>
                            <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none font-bold shadow-sm"><SelectValue placeholder="Selecione a Matéria" /></SelectTrigger>
                            <SelectContent>
                                {selectedClass?.subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" className="w-full h-14 rounded-2xl bg-primary text-white font-black uppercase tracking-widest shadow-xl">Criar Card de Atividade</Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
        <DialogContent className="sm:max-w-xl rounded-[2.5rem] p-8">
            <form onSubmit={handleAiGeneration}>
                <DialogHeader>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-10 w-10 bg-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-violet-200">
                            <Sparkles className="h-6 w-6" />
                        </div>
                        <DialogTitle className="text-2xl font-black uppercase tracking-tight">Assistente Codebody</DialogTitle>
                    </div>
                    <DialogDescription>Use a Inteligência Artificial para criar conteúdos em segundos.</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Tema ou Tópico da Aula</Label>
                        <Input name="topic" placeholder="Ex: Loops de repetição em Python" required className="h-12 rounded-2xl bg-slate-50 border-none font-bold" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground">O que deseja gerar?</Label>
                            <Select name="type" defaultValue="questions">
                                <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none font-bold"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="questions">Questões de Revisão</SelectItem>
                                    <SelectItem value="challenge">Desafio de Programação</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground">Quantidade</Label>
                            <Input name="count" type="number" defaultValue={3} min={1} max={10} className="h-12 rounded-2xl bg-slate-50 border-none font-bold" />
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" disabled={isAiLoading} className="w-full h-14 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-black uppercase tracking-widest shadow-xl shadow-violet-100 gap-3">
                        {isAiLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <><Brain className="h-5 w-5" /> Gerar Conteúdo Agora</>}
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddQuestionDialogOpen} onOpenChange={(val) => { setIsAddQuestionDialogOpen(val); if(!val) setEditingQuestion(null); }}>
        <DialogContent className="sm:max-w-xl rounded-[2.5rem] p-8">
            <form onSubmit={handleAddQuestion}>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tight">{editingQuestion ? 'Editar Questão' : 'Preencher Questão Manualmente'}</DialogTitle>
                    <DialogDescription>Cadastre a pergunta, resposta e o comentário explicativo conforme sua aula.</DialogDescription>
                </DialogHeader>
                <div className="space-y-5 py-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Enunciado da Questão</Label>
                        <Textarea name="text" defaultValue={editingQuestion?.text} placeholder="Digite aqui o enunciado que os alunos devem responder..." required className="min-h-[120px] rounded-2xl bg-slate-50 border-none font-medium p-4 focus-visible:ring-1" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Resposta Correta (Gabarito)</Label>
                        <Input name="correctAnswer" defaultValue={editingQuestion?.correctAnswer} placeholder="A resposta que aparecerá na correção..." required className="h-11 rounded-xl bg-slate-50 border-none font-bold" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Comentário Pedagógico (Opcional)</Label>
                        <Textarea name="comment" defaultValue={editingQuestion?.comment} placeholder="Uma breve explicação para ajudar no entendimento..." className="rounded-xl bg-slate-50 border-none" />
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" className="w-full h-14 rounded-2xl bg-primary text-white font-black uppercase tracking-widest shadow-xl">
                        {editingQuestion ? 'Salvar Alterações' : 'Salvar Questão Manual'}
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddTechChallengeDialogOpen} onOpenChange={setIsAddTechChallengeDialogOpen}>
        <DialogContent className="sm:max-w-2xl rounded-[2.5rem] p-8">
            <form onSubmit={handleAddManualTechChallenge}>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tight">Desafio Técnico Manual</DialogTitle>
                    <DialogDescription>Cadastre um desafio prático de programação ou lógica detalhado.</DialogDescription>
                </DialogHeader>
                <div className="space-y-5 py-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Enunciado / Problema</Label>
                        <Textarea name="description" placeholder="Descreva o problema a ser resolvido..." required className="min-h-[80px] rounded-xl bg-slate-50 border-none" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Requisitos Técnicos (Um por linha)</Label>
                        <Textarea name="requirements" placeholder="- Use um loop for\n- Crie uma função..." required className="min-h-[80px] rounded-xl bg-slate-50 border-none" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Código Inicial ou Gabarito</Label>
                        <Textarea name="solution" placeholder="Cole aqui o código que serve de resposta ou ponto de partida..." required className="min-h-[120px] font-mono text-xs bg-slate-900 text-slate-100 rounded-xl p-4" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Dificuldade</Label>
                        <Select name="difficulty" defaultValue="Médio">
                            <SelectTrigger className="rounded-xl bg-slate-50 border-none font-bold"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Fácil">Fácil</SelectItem>
                                <SelectItem value="Médio">Médio</SelectItem>
                                <SelectItem value="Difícil">Difícil</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" className="w-full h-14 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black uppercase tracking-widest shadow-xl shadow-amber-100">Salvar Desafio Manual</Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
