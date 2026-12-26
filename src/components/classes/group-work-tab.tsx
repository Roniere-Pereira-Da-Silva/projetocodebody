
'use client';

import { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Trash2, 
  Save,
  BrainCircuit,
  Percent,
  Calendar as CalendarIcon,
  UserX,
  AlertTriangle,
  Award,
  Settings2,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  ChevronRight,
  PlusCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription 
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Student, ClassGroup, Attendance, MemberTask } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

type GroupWorkTabProps = {
  students: Student[];
  attendance: Attendance[];
  selectedSubject: string;
  onSaveStudentGrades: (studentId: string, grades: { [key: string]: number }) => void;
};

const COGNITIVE_SKILLS = [
  'Atenção e foco',
  'Memória operacional',
  'Visão espacial',
  'Raciocínio lógico',
  'Solução de problemas',
  'Tomada de decisão',
  'Pensamento crítico',
  'Criatividade',
  'Colaboração e liderança',
];

const statusIcons = {
  done: { icon: CheckCircle2, color: 'text-green-500', label: 'Concluído' },
  pending: { icon: Clock, color: 'text-orange-500', label: 'Em andamento' },
  failed: { icon: XCircle, color: 'text-red-500', label: 'Não realizado' },
  note: { icon: FileText, color: 'text-blue-500', label: 'Anotação' },
};

export function GroupWorkTab({ students, attendance, selectedSubject, onSaveStudentGrades }: GroupWorkTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentIds, setSelectedSelectedIds] = useState<string[]>([]);
  const [groups, setGroups] = useState<ClassGroup[]>([]);
  const [workName, setWorkName] = useState('');
  const [maxScore, setMaxScore] = useState<number>(10);
  const [workDate, setWorkDate] = useState<Date | undefined>(new Date());
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Colaboração e liderança']);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);

  const { toast } = useToast();
  const workDateString = workDate ? format(workDate, 'yyyy-MM-dd') : '';

  const getStudentStatus = (studentId: string) => {
    const dayAttendance = attendance.find(a => a.date === workDateString);
    if (!dayAttendance) return 'present';
    const record = dayAttendance.records.find(r => r.studentId === studentId);
    return record?.status || 'present';
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [students, searchQuery]);

  const studentsInAnyGroup = useMemo(() => {
    return new Set(groups.flatMap(g => g.studentIds));
  }, [groups]);

  const handleCreateGroup = () => {
    if (selectedStudentIds.length === 0) {
      toast({ title: 'Atenção', description: 'Selecione alunos na lista à esquerda.', variant: 'destructive' });
      return;
    }

    const initialPerformances: { [id: string]: number } = {};
    const initialChecklists: { [id: string]: MemberTask[] } = {};

    selectedStudentIds.forEach(id => { 
        const status = getStudentStatus(id);
        initialPerformances[id] = status === 'absent' ? 20 : 100;
        initialChecklists[id] = [];
    });

    const newGroup: ClassGroup = {
      id: `group-${Date.now()}`,
      name: `Grupo ${groups.length + 1}`,
      studentIds: [...selectedStudentIds],
      score: 100,
      individualPerformances: initialPerformances,
      evaluatedSkills: [...selectedSkills],
      status: 'in_progress',
      progress: 0,
      checklists: initialChecklists
    };

    setGroups([...groups, newGroup]);
    setSelectedSelectedIds([]);
  };

  const handleUpdatePerformance = (groupId: string, studentId: string, performance: number) => {
    setGroups(prev => prev.map(g => {
      if (g.id === groupId) {
        const newPerformances = { ...g.individualPerformances, [studentId]: performance };
        const avg = Math.round(Object.values(newPerformances).reduce((a, b) => a + b, 0) / g.studentIds.length);
        return { ...g, individualPerformances: newPerformances, score: avg };
      }
      return g;
    }));
  };

  const addTask = (groupId: string, studentId: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id === groupId) {
        const currentChecklist = g.checklists?.[studentId] || [];
        const newTask: MemberTask = { id: Date.now().toString(), text: '', status: 'pending' };
        return { ...g, checklists: { ...g.checklists, [studentId]: [...currentChecklist, newTask] } };
      }
      return g;
    }));
  };

  const updateTaskStatus = (groupId: string, studentId: string, taskId: string) => {
    const statuses: MemberTask['status'][] = ['pending', 'done', 'failed', 'note'];
    setGroups(prev => prev.map(g => {
      if (g.id === groupId) {
        const currentChecklist = g.checklists?.[studentId] || [];
        const updated = currentChecklist.map(t => {
          if (t.id === taskId) {
            const currentIdx = statuses.indexOf(t.status);
            const nextStatus = statuses[(currentIdx + 1) % statuses.length];
            return { ...t, status: nextStatus };
          }
          return t;
        });
        return { ...g, checklists: { ...g.checklists, [studentId]: updated } };
      }
      return g;
    }));
  };

  const updateTaskText = (groupId: string, studentId: string, taskId: string, text: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id === groupId) {
        const updated = (g.checklists?.[studentId] || []).map(t => t.id === taskId ? { ...t, text } : t);
        return { ...g, checklists: { ...g.checklists, [studentId]: updated } };
      }
      return g;
    }));
  };

  const removeTask = (groupId: string, studentId: string, taskId: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id === groupId) {
        const updated = (g.checklists?.[studentId] || []).filter(t => t.id !== taskId);
        return { ...g, checklists: { ...g.checklists, [studentId]: updated } };
      }
      return g;
    }));
  };

  const handleSaveToBulletin = () => {
    if (!workName.trim()) {
      toast({ title: 'Nome do Trabalho', description: 'Dê um nome para esta avaliação.', variant: 'destructive' });
      return;
    }
    groups.forEach(group => {
      group.studentIds.forEach(studentId => {
        const performance = group.individualPerformances?.[studentId] || 0;
        const status = getStudentStatus(studentId);
        let finalGrade = (maxScore * (performance / 100));
        if (status === 'absent') {
           const penalty = (group.evaluatedSkills?.length || 0) * 0.5;
           finalGrade = Math.max(0, finalGrade - penalty);
        }
        onSaveStudentGrades(studentId, { [workName]: parseFloat(finalGrade.toFixed(1)) });
      });
    });
    toast({ title: 'Notas Enviadas!' });
    setIsSaveDialogOpen(false);
  };

  const editingGroup = groups.find(g => g.id === editingGroupId);

  return (
    <div className="flex flex-col gap-6 lg:flex-row animate-in fade-in duration-500">
      {/* Lateral */}
      <div className="w-full lg:w-80 flex flex-col gap-6">
        <Card className="shadow-lg border-none bg-white rounded-3xl overflow-hidden ring-1 ring-slate-100">
          <CardHeader className="bg-slate-50/50 pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> Alunos</CardTitle>
            <div className="relative mt-2">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Buscar..." className="pl-9 h-9 bg-background" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[350px]">
              <div className="p-4 space-y-1">
                {filteredStudents.map(student => {
                  const isAssigned = studentsInAnyGroup.has(student.id);
                  const isSelected = selectedStudentIds.includes(student.id);
                  return (
                    <div key={student.id} className={cn("flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-all", isSelected ? "bg-primary/5" : "hover:bg-slate-50", isAssigned && "opacity-40 pointer-events-none")} onClick={() => { if(!isAssigned) isSelected ? setSelectedSelectedIds(prev => prev.filter(id => id !== student.id)) : setSelectedSelectedIds(prev => [...prev, student.id]) }}>
                      <Checkbox checked={isSelected} />
                      <Avatar className="h-8 w-8"><AvatarImage src={student.avatar} /><AvatarFallback>{student.name[0]}</AvatarFallback></Avatar>
                      <div className="flex-1 min-w-0"><p className="text-xs font-bold truncate">{student.name}</p></div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
            <div className="p-4 border-t bg-slate-50/50">
                <Button className="w-full rounded-2xl h-11 font-bold gap-2" onClick={handleCreateGroup} disabled={selectedStudentIds.length === 0}>
                    <Plus className="h-4 w-4" /> Criar Grupo
                </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-none bg-slate-900 text-white rounded-3xl p-6 space-y-6">
            <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-slate-400">Data do Trabalho</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start font-bold bg-white/5 border-white/10 text-white rounded-2xl">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {workDate ? format(workDate, 'dd/MM/yyyy') : "Selecione..."}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={workDate} onSelect={setWorkDate} locale={ptBR} initialFocus /></PopoverContent>
                </Popover>
            </div>
            <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-slate-400">Habilidades em Jogo</Label>
                <ScrollArea className="h-32 pr-3">
                    <div className="space-y-2">
                        {COGNITIVE_SKILLS.map(skill => (
                            <div key={skill} className="flex items-center space-x-2">
                                <Checkbox id={`sk-${skill}`} checked={selectedSkills.includes(skill)} onCheckedChange={checked => checked ? setSelectedSkills([...selectedSkills, skill]) : setSelectedSkills(selectedSkills.filter(s => s !== skill))} />
                                <label htmlFor={`sk-${skill}`} className="text-[11px] font-medium">{skill}</label>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </div>
        </Card>
      </div>

      {/* Principal */}
      <div className="flex-1 space-y-6">
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm ring-1 ring-slate-100">
           <div className="flex items-center gap-4">
              <div className="bg-primary/10 p-3 rounded-2xl"><BrainCircuit className="h-6 w-6 text-primary" /></div>
              <div><h2 className="text-2xl font-black text-slate-800">Grupos de Atividade</h2></div>
           </div>
           <Button className="rounded-2xl px-8 h-12 bg-accent text-accent-foreground font-bold shadow-lg" onClick={() => setIsSaveDialogOpen(true)} disabled={groups.length === 0}>
             <Save className="mr-2 h-4 w-4" /> Salvar no Boletim
           </Button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-20">
          {groups.map(group => (
            <Card key={group.id} className="border-none shadow-xl bg-white rounded-[2rem] overflow-hidden ring-1 ring-slate-100">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl font-black text-slate-800">{group.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-[9px] font-black bg-slate-100">{group.studentIds.length} MEMBROS</Badge>
                        <div className="flex items-center gap-1 text-[10px] font-bold text-primary"><Percent className="h-3 w-3" /><span>Média {group.score}%</span></div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="rounded-full text-slate-400" onClick={() => setGroups(groups.filter(g => g.id !== group.id))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  {group.studentIds.map(sid => {
                    const s = students.find(x => x.id === sid);
                    const status = getStudentStatus(sid);
                    const perf = group.individualPerformances?.[sid] || 0;
                    const isAbs = status === 'absent';
                    return (
                      <div key={sid} className="space-y-2 p-3 rounded-2xl bg-slate-50/50 border border-slate-100">
                        <div className="flex items-center justify-between gap-3">
                           <div className="flex items-center gap-3 flex-1">
                              <Avatar className={cn("h-10 w-10 border-2", isAbs ? "border-destructive" : "border-white")}>
                                <AvatarImage src={s?.avatar} />
                                <AvatarFallback>{s?.name[0]}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0"><p className="text-xs font-black truncate">{s?.name}</p>{isAbs && <Badge variant="destructive" className="h-4 text-[8px]">Faltou</Badge>}</div>
                           </div>
                           <span className={cn("text-lg font-black", isAbs ? "text-destructive" : "text-primary")}>{perf}%</span>
                        </div>
                        <Slider value={[perf]} max={100} step={5} onValueChange={v => handleUpdatePerformance(group.id, sid, v[0])} className={isAbs ? "opacity-50" : ""} />
                      </div>
                    );
                  })}
                </div>
                <div className="pt-4 border-t border-slate-100">
                    <Button variant="outline" className="w-full rounded-xl gap-2 font-bold h-10 border-slate-200" onClick={() => setEditingGroupId(group.id)}>
                        <Settings2 className="h-4 w-4" /> Gestão do Projeto
                    </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Diálogo Gestão */}
      <Dialog open={!!editingGroupId} onOpenChange={open => !open && setEditingGroupId(null)}>
        <DialogContent className="max-w-3xl rounded-[2.5rem] p-8 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">Acompanhamento do Projeto</DialogTitle>
            <DialogDescription>Defina o escopo e acompanhe o desenvolvimento individual.</DialogDescription>
          </DialogHeader>
          {editingGroup && (
            <div className="space-y-8 py-6">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Objetivo do Trabalho</Label>
                        <Input value={editingGroup.objective || ''} onChange={e => setGroups(prev => prev.map(g => g.id === editingGroup.id ? {...g, objective: e.target.value} : g))} placeholder="Ex: Criar um protótipo de robô..." />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Conteúdo Desenvolvido</Label>
                        <Input value={editingGroup.developedContent || ''} onChange={e => setGroups(prev => prev.map(g => g.id === editingGroup.id ? {...g, developedContent: e.target.value} : g))} placeholder="Ex: Lógica e Eletrônica" />
                    </div>
                </div>

                <div className="space-y-6">
                    <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-2">Potencial Individual e Checklist</h3>
                    {editingGroup.studentIds.map(sid => {
                        const s = students.find(x => x.id === sid);
                        const checklist = editingGroup.checklists?.[sid] || [];
                        return (
                            <div key={sid} className="bg-slate-50 rounded-3xl p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-10 w-10 border-white shadow-sm"><AvatarImage src={s?.avatar}/></Avatar>
                                        <p className="font-bold text-slate-700">{s?.name}</p>
                                    </div>
                                    <Button size="sm" variant="ghost" onClick={() => addTask(editingGroup.id, sid)} className="text-primary gap-2 font-bold"><PlusCircle className="h-4 w-4"/> Tarefa</Button>
                                </div>
                                <div className="space-y-2">
                                    {checklist.map(task => {
                                        const StatusIcon = statusIcons[task.status].icon;
                                        return (
                                            <div key={task.id} className="flex items-center gap-2">
                                                <Button variant="ghost" size="icon" className={cn("h-8 w-8 shrink-0", statusIcons[task.status].color)} onClick={() => updateTaskStatus(editingGroup.id, sid, task.id)}><StatusIcon className="h-5 w-5" /></Button>
                                                <Input value={task.text} onChange={e => updateTaskText(editingGroup.id, sid, task.id, e.target.value)} className="h-9 border-none bg-white shadow-none focus-visible:ring-1" placeholder="Descreva a tarefa ou função..." />
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500" onClick={() => removeTask(editingGroup.id, sid, task.id)}><Trash2 className="h-4 w-4"/></Button>
                                            </div>
                                        );
                                    })}
                                    {checklist.length === 0 && <p className="text-[10px] text-center text-slate-400 italic py-2">Nenhuma tarefa registrada para este aluno.</p>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
          )}
          <DialogFooter><Button onClick={() => setEditingGroupId(null)} className="w-full rounded-2xl h-12 font-bold">Concluir Gestão</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo Consolidação */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] p-8">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">Consolidar Avaliação</DialogTitle>
          </DialogHeader>
          <div className="grid gap-6 py-6">
            <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">Nome da Atividade</Label>
                <Input value={workName} onChange={e => setWorkName(e.target.value)} placeholder="Ex: Projeto Semestral" className="h-12 rounded-2xl bg-slate-50 border-none font-bold" />
            </div>
            <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">Nota Máxima</Label>
                <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl"><Award className="h-6 w-6 text-accent" /><Input type="number" value={maxScore} onChange={e => setMaxScore(Number(e.target.value))} className="h-8 border-none bg-transparent font-black text-2xl p-0 focus-visible:ring-0" /></div>
            </div>
            <div className="p-4 bg-orange-50 rounded-2xl flex gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-500 shrink-0" /><div className="space-y-1"><p className="text-[11px] font-black uppercase text-orange-700">Regra de Faltas</p><p className="text-[10px] text-orange-600 font-medium">Alunos ausentes em {workDate ? format(workDate, 'dd/MM') : 'hoje'} perdem 0,5 pts por habilidade marcada.</p></div>
            </div>
          </div>
          <DialogFooter><Button className="w-full rounded-2xl h-14 bg-primary text-white font-black" onClick={handleSaveToBulletin}>Confirmar e Sincronizar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
