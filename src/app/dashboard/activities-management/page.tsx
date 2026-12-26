'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
  DialogTrigger,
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData, ClassContent, User } from '@/lib/types';
import { 
  Plus, 
  Search, 
  Calendar, 
  Award, 
  Users, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Layers,
  BookOpen,
  Pencil,
  Trash2,
  AlertCircle,
  Filter,
  School,
  PlayCircle,
  Code2,
  ExternalLink
} from 'lucide-react';
import { format, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function ActivitiesManagementPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'completed'>('all');
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const [dialogClassId, setDialogClassId] = useState<string>('');
  const [activityType, setActivityType] = useState<'Atividade' | 'Atividade de Programação'>('Atividade');

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    setCurrentUser(JSON.parse(userJson));
  }, [router]);

  const allActivities = useMemo(() => {
    return classes.flatMap(cls => 
      cls.contents
        .filter(c => c.type === 'Atividade' || c.type === 'Atividade de Programação')
        .map(c => ({ ...c, className: cls.name, classId: cls.id, students: cls.students }))
    ).sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime());
  }, [classes]);

  const allAvailableSubjects = useMemo(() => {
    const subjects = new Set<string>();
    classes.forEach(c => c.subjects?.forEach(s => subjects.add(s)));
    return Array.from(subjects);
  }, [classes]);

  const filteredActivities = useMemo(() => {
    return allActivities.filter(act => {
      const matchesSearch = act.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           act.className.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesSubject = selectedSubjectFilter === 'all' || act.subject === selectedSubjectFilter;
      const matchesClass = selectedClassFilter === 'all' || act.classId === selectedClassFilter;
      
      const isCompleted = act.deliveredBy && act.deliveredBy.length === act.students.length;
      
      if (activeTab === 'pending') return matchesSearch && matchesSubject && matchesClass && !isCompleted;
      if (activeTab === 'completed') return matchesSearch && matchesSubject && matchesClass && isCompleted;
      return matchesSearch && matchesSubject && matchesClass;
    });
  }, [allActivities, searchQuery, activeTab, selectedSubjectFilter, selectedClassFilter]);

  const selectedActivity = useMemo(() => {
    return allActivities.find(a => a.id === selectedActivityId);
  }, [allActivities, selectedActivityId]);

  const dialogSubjects = useMemo(() => {
    const targetClass = classes.find(c => c.id === dialogClassId);
    return targetClass?.subjects || [];
  }, [classes, dialogClassId]);

  const handleCreateActivity = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const classId = formData.get('classId') as string;
    const subject = formData.get('subject') as string;
    const title = formData.get('title') as string;
    const maxPoints = Number(formData.get('maxPoints'));
    const dueDate = formData.get('dueDate') as string;
    const description = formData.get('description') as string;

    if (!subject || subject === 'none') {
        toast({ title: 'Atenção', description: 'Selecione uma disciplina.', variant: 'destructive' });
        return;
    }

    let finalDescription = description;
    if (activityType === 'Atividade de Programação') {
        const repo = formData.get('repository') as string;
        finalDescription = JSON.stringify({ description, repository: repo });
    }

    const newActivity: ClassContent = {
      id: `act-${Date.now()}`,
      title,
      type: activityType,
      description: finalDescription,
      start: new Date().toISOString(),
      end: new Date(dueDate + 'T23:59:59').toISOString(),
      color: activityType === 'Atividade de Programação' ? '#8b5cf6' : '#f97316',
      maxPoints,
      deliveredBy: [],
      inProgressBy: [],
      lateDeliveries: [],
      teacherId: currentUser?.id,
      subject: subject,
    };

    setClasses(prev => prev.map(cls => 
      cls.id === classId ? { ...cls, contents: [newActivity, ...cls.contents] } : cls
    ));

    toast({ title: 'Atividade Lançada!', description: `"${title}" foi salva com sucesso.` });
    setIsCreateDialogOpen(false);
    setDialogClassId('');
  };

  const handleEditActivity = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedActivity) return;

    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const maxPoints = Number(formData.get('maxPoints'));
    const dueDate = formData.get('dueDate') as string;
    const description = formData.get('description') as string;
    const subject = formData.get('subject') as string;

    let finalDescription = description;
    if (selectedActivity.type === 'Atividade de Programação') {
        const repo = formData.get('repository') as string;
        finalDescription = JSON.stringify({ description, repository: repo });
    }

    setClasses(prev => prev.map(cls => {
      if (cls.id === selectedActivity.classId) {
        return {
          ...cls,
          contents: cls.contents.map(c => 
            c.id === selectedActivity.id 
              ? { 
                  ...c, 
                  title, 
                  maxPoints, 
                  description: finalDescription, 
                  subject,
                  end: new Date(dueDate + 'T23:59:59').toISOString() 
                } 
              : c
          )
        };
      }
      return cls;
    }));

    toast({ title: 'Atividade Atualizada', description: `As alterações foram salvas.` });
    setIsEditDialogOpen(false);
  };

  const handleDeleteActivity = () => {
    if (!selectedActivity) return;

    setClasses(prev => prev.map(cls => {
      if (cls.id === selectedActivity.classId) {
        return {
          ...cls,
          contents: cls.contents.filter(c => c.id !== selectedActivity.id)
        };
      }
      return cls;
    }));

    toast({ title: 'Atividade Excluída', description: 'A atividade foi removida do sistema.', variant: 'destructive' });
    setSelectedActivityId(null);
    setIsDeleteDialogOpen(false);
  };

  const toggleStudentInProgress = (studentId: string) => {
     if (!selectedActivity) return;
     
     setClasses(prev => prev.map(cls => {
         if (cls.id === selectedActivity.classId) {
            const updatedContents = cls.contents.map(content => {
                if (content.id === selectedActivity.id) {
                    const inProgressBy = content.inProgressBy || [];
                    const deliveredBy = content.deliveredBy || [];
                    
                    if (deliveredBy.includes(studentId)) return content;

                    const isInProgress = inProgressBy.includes(studentId);
                    return {
                        ...content,
                        inProgressBy: isInProgress 
                            ? inProgressBy.filter(id => id !== studentId) 
                            : [...inProgressBy, studentId]
                    };
                }
                return content;
            });
            return { ...cls, contents: updatedContents };
         }
         return cls;
     }));
  };

  const toggleStudentDelivery = (studentId: string) => {
    if (!selectedActivity) return;

    setClasses(prev => prev.map(cls => {
      if (cls.id === selectedActivity.classId) {
        const updatedContents = cls.contents.map(content => {
          if (content.id === selectedActivity.id) {
            const deliveredBy = content.deliveredBy || [];
            const isDelivered = deliveredBy.includes(studentId);
            const lateDeliveries = content.lateDeliveries || [];
            const inProgressBy = content.inProgressBy || [];
            
            let newDeliveredBy = [...deliveredBy];
            let newLateDeliveries = [...lateDeliveries];
            let newInProgressBy = [...inProgressBy];

            if (!isDelivered) {
                newDeliveredBy.push(studentId);
                newInProgressBy = newInProgressBy.filter(id => id !== studentId);
                const isLate = isAfter(new Date(), new Date(content.end));
                if (isLate) newLateDeliveries.push(studentId);
                
                const studentIdx = cls.students.findIndex(s => s.id === studentId);
                if (studentIdx !== -1) {
                    const subject = content.subject || 'Geral';
                    const currentSubjectPoints = cls.students[studentIdx].subjectPoints || {};
                    cls.students[studentIdx].subjectPoints = {
                        ...currentSubjectPoints,
                        [subject]: (currentSubjectPoints[subject] || 0) + (content.maxPoints || 0)
                    };
                    cls.students[studentIdx].points = (cls.students[studentIdx].points || 0) + (content.maxPoints || 0);
                }
            } else {
                newDeliveredBy = newDeliveredBy.filter(id => id !== studentId);
                newLateDeliveries = newLateDeliveries.filter(id => id !== studentId);
                
                const studentIdx = cls.students.findIndex(s => s.id === studentId);
                if (studentIdx !== -1) {
                    const subject = content.subject || 'Geral';
                    const currentSubjectPoints = cls.students[studentIdx].subjectPoints || {};
                    cls.students[studentIdx].subjectPoints = {
                        ...currentSubjectPoints,
                        [subject]: Math.max(0, (currentSubjectPoints[subject] || 0) - (content.maxPoints || 0))
                    };
                    cls.students[studentIdx].points = Math.max(0, (cls.students[studentIdx].points || 0) - (content.maxPoints || 0));
                }
            }

            return {
              ...content,
              deliveredBy: newDeliveredBy,
              inProgressBy: newInProgressBy,
              lateDeliveries: newLateDeliveries
            };
          }
          return content;
        });
        return { ...cls, contents: updatedContents };
      }
      return cls;
    }));
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-background">
      {/* Sidebar de Atividades */}
      <aside className="flex w-80 flex-col border-r bg-card/50">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold tracking-tight">Atividades</h1>
            <Dialog open={isCreateDialogOpen} onOpenChange={(open) => { setIsCreateDialogOpen(open); if(!open) {setDialogClassId(''); setActivityType('Atividade');} }}>
              <DialogTrigger asChild>
                <Button size="icon" className="h-8 w-8 rounded-full">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px] rounded-3xl p-8">
                <form onSubmit={handleCreateActivity}>
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black">Lançar Nova Atividade</DialogTitle>
                    <DialogDescription>Preencha os campos para criar uma atividade manual.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-5 py-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground">Turma</Label>
                            <Select name="classId" onValueChange={setDialogClassId} required>
                                <SelectTrigger className="h-10 bg-slate-50 border-none font-bold"><SelectValue placeholder="Turma..." /></SelectTrigger>
                                <SelectContent>
                                {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground">Disciplina</Label>
                            <Select name="subject" required disabled={!dialogClassId}>
                                <SelectTrigger className="h-10 bg-slate-50 border-none font-bold"><SelectValue placeholder="Matéria..." /></SelectTrigger>
                                <SelectContent>
                                    {dialogSubjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">Tipo de Atividade</Label>
                      <Select value={activityType} onValueChange={(v: any) => setActivityType(v)}>
                          <SelectTrigger className="h-10 bg-slate-50 border-none font-bold"><SelectValue /></SelectTrigger>
                          <SelectContent>
                              <SelectItem value="Atividade">Teórica / Exercícios</SelectItem>
                              <SelectItem value="Atividade de Programação">Prática de Programação</SelectItem>
                          </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">Título</Label>
                      <Input name="title" placeholder="Ex: Exercícios de Algoritmos" required className="h-10 bg-slate-50 border-none font-bold" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Pontos</Label>
                        <Input name="maxPoints" type="number" defaultValue={10} required className="h-10 bg-slate-50 border-none font-bold" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Prazo</Label>
                        <Input name="dueDate" type="date" required className="h-10 bg-slate-50 border-none font-bold" />
                      </div>
                    </div>
                    {activityType === 'Atividade de Programação' && (
                        <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground">URL do Repositório (GitHub)</Label>
                            <Input name="repository" placeholder="https://github.com/..." className="h-10 bg-slate-50 border-none font-bold" />
                        </div>
                    )}
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">Instruções / Descrição</Label>
                      <Textarea name="description" placeholder="Descreva o que os alunos devem fazer..." className="min-h-[80px] bg-slate-50 border-none font-medium" />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full h-12 rounded-2xl bg-primary text-white font-black uppercase tracking-widest shadow-xl">Publicar Atividade</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-3 mb-6">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input 
                placeholder="Buscar atividades..." 
                className="pl-9 bg-background/50 h-9 border-none font-bold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
          </div>

          <Tabs defaultValue="all" className="w-full" onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid w-full grid-cols-3 h-8 p-1 bg-muted/50 rounded-lg">
              <TabsTrigger value="all" className="text-[10px] uppercase font-bold">Todas</TabsTrigger>
              <TabsTrigger value="pending" className="text-[10px] uppercase font-bold">Abertas</TabsTrigger>
              <TabsTrigger value="completed" className="text-[10px] uppercase font-bold">Concluídas</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="flex-1">
          <div className="px-3 pb-6">
            {filteredActivities.map((act) => (
              <button
                key={act.id}
                onClick={() => setSelectedActivityId(act.id)}
                className={cn(
                  "w-full text-left p-4 rounded-2xl mb-2 transition-all border-2",
                  selectedActivityId === act.id 
                    ? "bg-primary/5 border-primary shadow-sm" 
                    : "border-transparent hover:bg-muted/50"
                )}
              >
                <div className="flex justify-between items-start mb-1">
                  <div className="flex flex-col gap-0.5">
                    <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 bg-background uppercase font-bold text-primary border-primary/20">
                        {act.className}
                    </Badge>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-bold">
                    {format(new Date(act.end), 'dd/MM')}
                  </span>
                </div>
                <h3 className="font-bold text-sm line-clamp-1 mb-1">{act.title}</h3>
                <div className="flex items-center gap-3 mt-2">
                   <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary" 
                        style={{ width: `${(act.deliveredBy?.length || 0) / act.students.length * 100}%` }}
                      />
                   </div>
                   <span className="text-[9px] font-black text-muted-foreground">
                      {Math.round(((act.deliveredBy?.length || 0) / act.students.length) * 100)}%
                   </span>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Área de Conteúdo / Detalhes */}
      <main className="flex-1 bg-card/20 overflow-y-auto">
        {selectedActivity ? (
          <div className="max-w-4xl mx-auto p-8">
            <header className="mb-10">
              <div className="flex items-center justify-between mb-4">
                 <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/10 rounded-2xl">
                       {selectedActivity.type === 'Atividade de Programação' ? <Code2 className="h-6 w-6 text-primary" /> : <FileText className="h-6 w-6 text-primary" />}
                    </div>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase">{selectedActivity.title}</h2>
                        <div className="flex items-center gap-2 mt-1 text-muted-foreground font-bold">
                            <Badge variant="secondary" className="bg-primary/5">{selectedActivity.subject}</Badge>
                            <span className="text-xs">•</span>
                            <span className="text-xs">{selectedActivity.className}</span>
                            <span className="text-xs">•</span>
                            <span className="text-xs flex items-center gap-1">
                                <Award className="h-3 w-3 text-accent" />
                                {selectedActivity.maxPoints} pts
                            </span>
                        </div>
                    </div>
                 </div>
                 <div className="flex gap-2">
                    <Dialog open={isEditDialogOpen} onOpenChange={(open) => { setIsEditDialogOpen(open); if(open) setDialogClassId(selectedActivity.classId); }}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="h-9 rounded-xl font-bold">
                          <Pencil className="mr-2 h-4 w-4" /> Editar
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px] rounded-3xl p-8">
                        <form onSubmit={handleEditActivity}>
                          <DialogHeader>
                            <DialogTitle className="text-2xl font-black">Editar Atividade</DialogTitle>
                          </DialogHeader>
                          <div className="grid gap-4 py-6">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-muted-foreground">Disciplina</Label>
                                <Select name="subject" defaultValue={selectedActivity.subject} required>
                                    <SelectTrigger className="h-10 bg-slate-50 border-none font-bold"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {dialogSubjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Título</Label>
                              <Input name="title" defaultValue={selectedActivity.title} required className="h-10 bg-slate-50 border-none font-bold" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-muted-foreground">Pontos</Label>
                                <Input name="maxPoints" type="number" defaultValue={selectedActivity.maxPoints} required className="h-10 bg-slate-50 border-none font-bold" />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-muted-foreground">Prazo</Label>
                                <Input name="dueDate" type="date" defaultValue={format(new Date(selectedActivity.end), 'yyyy-MM-dd')} required className="h-10 bg-slate-50 border-none font-bold" />
                              </div>
                            </div>
                             {selectedActivity.type === 'Atividade de Programação' && (
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-muted-foreground">URL do Repositório (GitHub)</Label>
                                    <Input 
                                        name="repository" 
                                        defaultValue={(() => {
                                            try { return JSON.parse(selectedActivity.description).repository; } catch(e) { return ''; }
                                        })()} 
                                        className="h-10 bg-slate-50 border-none font-bold" 
                                    />
                                </div>
                            )}
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Instruções</Label>
                              <Textarea 
                                name="description" 
                                defaultValue={(() => {
                                    try { 
                                        const parsed = JSON.parse(selectedActivity.description);
                                        return parsed.description || selectedActivity.description;
                                    } catch(e) { return selectedActivity.description; }
                                })()} 
                                className="min-h-[100px] bg-slate-50 border-none font-medium" 
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button type="submit" className="w-full h-12 rounded-2xl bg-primary text-white font-black uppercase tracking-widest">Salvar Alterações</Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>

                    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="h-9 rounded-xl font-bold">
                          <Trash2 className="mr-2 h-4 w-4" /> Excluir
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-3xl">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-2xl font-black">Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação excluirá permanentemente a atividade e removerá os pontos já atribuídos aos alunos.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="rounded-xl font-bold">Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDeleteActivity} className="bg-destructive hover:bg-destructive/90 rounded-xl font-bold">
                            Confirmar Exclusão
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                 </div>
              </div>
              <div className="text-muted-foreground leading-relaxed bg-background p-6 rounded-[2rem] border shadow-inner">
                {(() => {
                    try {
                        const parsed = JSON.parse(selectedActivity.description);
                        return (
                            <div className="space-y-4">
                                <p className="font-medium">{parsed.description}</p>
                                {parsed.repository && (
                                    <div className="p-4 bg-slate-50 rounded-2xl border flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Code2 className="h-5 w-5 text-primary" />
                                            <span className="text-xs font-bold font-mono truncate max-w-[300px]">{parsed.repository}</span>
                                        </div>
                                        <Button variant="ghost" size="sm" asChild className="rounded-xl font-bold gap-2">
                                            <a href={parsed.repository} target="_blank"><ExternalLink className="h-4 w-4" /> Acessar Repo</a>
                                        </Button>
                                    </div>
                                )}
                            </div>
                        );
                    } catch(e) {
                        return <p className="font-medium">{selectedActivity.description}</p>;
                    }
                })()}
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <h4 className="font-black uppercase tracking-tight flex items-center gap-2">
                            <Users className="h-4 w-4 text-primary" />
                            Relatório de Entregas
                        </h4>
                    </div>

                    <div className="grid gap-2">
                        {selectedActivity.students.map((student) => {
                            const isDelivered = selectedActivity.deliveredBy?.includes(student.id);
                            const isInProgress = selectedActivity.inProgressBy?.includes(student.id);
                            const isLate = selectedActivity.lateDeliveries?.includes(student.id);
                            
                            return (
                                <div 
                                    key={student.id} 
                                    className={cn(
                                        "flex items-center justify-between p-4 rounded-2xl border transition-all",
                                        isDelivered ? "bg-green-50/20 border-green-200/50" : isInProgress ? "bg-blue-50/20 border-blue-200/50" : "bg-background"
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-10 w-10 border shadow-sm">
                                            <AvatarImage src={student.avatar} />
                                            <AvatarFallback>{student.name[0]}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-bold text-sm">{student.name}</p>
                                            <div className="flex items-center gap-2">
                                                {isDelivered ? (
                                                    <Badge className="h-4 py-0 text-[8px] bg-green-500 font-black">ENTREGUE</Badge>
                                                ) : isInProgress ? (
                                                    <Badge className="h-4 py-0 text-[8px] bg-blue-500 font-black">PROGRESSO</Badge>
                                                ) : (
                                                    <Badge variant="outline" className="h-4 py-0 text-[8px] font-black">PENDENTE</Badge>
                                                )}
                                                {isLate && <Badge variant="destructive" className="h-4 py-0 text-[8px] bg-orange-500 font-black">ATRASO</Badge>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {!isDelivered && (
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                className={cn("h-8 rounded-lg text-[9px] font-black uppercase tracking-tight", isInProgress ? "text-blue-600 bg-blue-100" : "text-muted-foreground")}
                                                onClick={() => toggleStudentInProgress(student.id)}
                                            >
                                                {isInProgress ? <Clock className="mr-1 h-3 w-3" /> : <PlayCircle className="mr-1 h-3 w-3" />}
                                                {isInProgress ? "Em Andamento" : "Iniciar"}
                                            </Button>
                                        )}
                                        
                                        <Button 
                                            variant={isDelivered ? "secondary" : "outline"}
                                            size="sm"
                                            className={cn(
                                                "h-9 rounded-xl px-4 font-black text-[10px] uppercase tracking-tight",
                                                isDelivered && "text-green-700 bg-green-100"
                                            )}
                                            onClick={() => toggleStudentDelivery(student.id)}
                                        >
                                            {isDelivered ? <><CheckCircle2 className="mr-2 h-4 w-4" /> Entregue</> : "Marcar Entrega"}
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-6">
                    <Card className="rounded-[2rem] border-none shadow-lg ring-1 ring-border">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                                <BookOpen className="h-4 w-4" /> Participação
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="text-center p-6 bg-slate-50 rounded-[1.5rem] border shadow-inner">
                                <p className="text-4xl font-black text-primary">
                                    {Math.round(((selectedActivity.deliveredBy?.length || 0) / selectedActivity.students.length) * 100)}%
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center p-12 space-y-4">
            <div className="h-20 w-20 bg-muted/20 rounded-[2.5rem] flex items-center justify-center text-muted-foreground/30">
               <Layers className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tighter text-primary">Gestão de Atividades</h2>
            <p className="text-muted-foreground mt-2 max-w-xs mx-auto font-medium">
              Selecione uma atividade para gerenciar as entregas e visualizar o relatório de pontos.
            </p>
            <Button className="rounded-2xl px-10 h-12 bg-primary font-black uppercase tracking-widest" onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> Criar Atividade
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
