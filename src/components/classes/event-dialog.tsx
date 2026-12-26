
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { EventInput } from '@fullcalendar/core';
import type { ClassContent, ClassData, Curso } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Trash2, Sparkles, Loader2, Save, X, BookMarked, GraduationCap, ClipboardList, FileText } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockCourses } from '@/lib/data';

interface EventDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  event: EventInput | null;
  onSave: (eventData: Omit<ClassContent, 'id'>, id?: string) => void;
  onDelete: (id: string) => void;
  classId?: string;
}

const colorPalette = [
  '#3b82f6', // blue-500
  '#22c55e', // green-500
  '#ef4444', // red-500
  '#f97316', // orange-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
];

const formatDateTimeLocal = (dateString: string | Date | undefined) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '';
  const pad = (num: number) => num.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function EventDialog({
  isOpen,
  onOpenChange,
  event,
  onSave,
  onDelete,
  classId
}: EventDialogProps) {
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(colorPalette[0]);
  const [type, setType] = useState<ClassContent['type']>('Event');
  const [lane, setLane] = useState<ClassContent['lane']>('slow');
  
  // Campos Pedagógicos do Plano de Aula (Conforme imagem)
  const [schoolYear, setSchoolYear] = useState('');
  const [subject, setSubject] = useState('');
  const [theme, setTheme] = useState('');
  const [objectives, setObjectives] = useState('');
  const [strategies, setStrategies] = useState('');
  const [materials, setMaterials] = useState('');
  const [activityStructure, setActivityStructure] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const [knowledgeObject, setKnowledgeObject] = useState('');

  const { toast } = useToast();
  const [classes] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [courses] = useLocalStorage<Curso[]>('courses', mockCourses);

  const currentClass = useMemo(() => classes.find(c => c.id === classId), [classId, classes]);

  // Mapeia tópicos baseados nas disciplinas da turma
  const curriculumOptions = useMemo(() => {
    if (!currentClass) return [];
    const subjects = currentClass.subjects || [];
    
    return subjects.map(subjectName => {
        const matchingCourse = courses.find(c => c.titulo === subjectName);
        return {
            subject: subjectName,
            topics: matchingCourse ? matchingCourse.dias.map(d => d.titulo) : []
        };
    }).filter(s => s.topics.length > 0);
  }, [currentClass, courses]);

  useEffect(() => {
    if (event) {
      const now = new Date();
      const endOfHour = new Date(now.getTime() + 60 * 60 * 1000);

      setTitle(event.title || '');
      setStart(formatDateTimeLocal(event.start || now));
      setEnd(formatDateTimeLocal(event.end || endOfHour));
      
      const props = event.extendedProps || {};
      setType((props.type as ClassContent['type']) || 'Event');
      
      // Carrega campos do Plano de Aula
      setSchoolYear(props.schoolYear || currentClass?.name || '');
      setSubject(props.subject || currentClass?.subjects?.[0] || '');
      setTheme(props.theme || event.title || '');
      setObjectives(props.learningExpectation || '');
      setStrategies(props.strategies || props.methodology || '');
      setMaterials(props.materialsUsed || '');
      setActivityStructure(props.activityStructure || props.description || '');
      setEvaluation(props.evaluation || '');
      setKnowledgeObject(props.knowledgeObject || '');
      setDescription(props.description || '');
      setColor(event.color || colorPalette[0]);
      setLane(props.lane || 'slow');
    }
  }, [event, currentClass]);

  const handleKnowledgeObjectSelect = (val: string) => {
    setKnowledgeObject(val);
    setTheme(val);
    setTitle(val);
  };

  const handleSave = () => {
    if (!title.trim()) {
      toast({ title: 'O Tema/Título é obrigatório', variant: 'destructive' });
      return;
    }
    
    onSave({ 
        title, 
        start, 
        end, 
        description: activityStructure || description, 
        color, 
        type, 
        lane, 
        subject,
        schoolYear,
        theme,
        knowledgeObject, 
        learningExpectation: objectives, 
        strategies,
        methodology: strategies,
        materialsUsed: materials,
        activityStructure,
        evaluation
    }, event?.id);
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-3xl w-[98vw] overflow-y-auto bg-slate-50">
        <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="flex flex-col h-full">
          <SheetHeader className="pb-4 border-b bg-white -mx-6 px-6 pt-2 sticky top-0 z-10 shadow-sm">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="bg-primary p-2 rounded-lg text-white">
                        <ClipboardList className="h-6 w-6" />
                    </div>
                    <div>
                        <SheetTitle className="text-2xl font-black uppercase tracking-tighter">
                            Plano de Aula
                        </SheetTitle>
                        <SheetDescription className="text-[10px] font-bold uppercase text-muted-foreground">Estrutura Pedagógica Codebody</SheetDescription>
                    </div>
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => onOpenChange(false)}><X className="h-5 w-5" /></Button>
            </div>
          </SheetHeader>
          
          <div className="flex-1 space-y-6 py-6 px-1">
            {/* CABEÇALHO DO PLANO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-5 rounded-2xl border shadow-sm">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Ano Escolar</Label>
                    <Input value={schoolYear} onChange={e => setSchoolYear(e.target.value)} className="h-10 bg-slate-50 border-none font-bold" placeholder="Ex: 9º Ano A" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Componente Curricular</Label>
                    <Select value={subject} onValueChange={setSubject}>
                        <SelectTrigger className="h-10 bg-slate-50 border-none font-bold">
                            <SelectValue placeholder="Selecione a disciplina" />
                        </SelectTrigger>
                        <SelectContent>
                            {currentClass?.subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Tema da Aula</Label>
                    <Input value={theme} onChange={e => { setTheme(e.target.value); setTitle(e.target.value); }} className="h-10 bg-slate-50 border-none font-bold" placeholder="Ex: Introdução a Variáveis" />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Data e Horário</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                        <Input type="datetime-local" value={start} onChange={e => setStart(e.target.value)} className="h-10 min-w-0 bg-slate-50 border-none text-xs font-medium" />
                        <div className="text-center text-xs text-muted-foreground">até</div>
                        <Input type="datetime-local" value={end} onChange={e => setEnd(e.target.value)} className="h-10 min-w-0 bg-slate-50 border-none text-xs font-medium" />
                    </div>
                </div>
            </div>

            {/* VÍNCULO CURRICULAR */}
            <div className="bg-primary/5 p-5 rounded-2xl border border-primary/10">
                <div className="flex items-center gap-2 mb-4">
                    <BookMarked className="h-4 w-4 text-primary" />
                    <span className="text-[10px] font-black uppercase text-primary tracking-widest">Currículo e Objetos de Conhecimento</span>
                </div>
                <div className="space-y-2">
                    <Select onValueChange={handleKnowledgeObjectSelect} value={knowledgeObject}>
                        <SelectTrigger className="bg-white h-11 font-medium border-primary/20">
                            <SelectValue placeholder="Vincular tópico do currículo oficial..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                            {curriculumOptions.map(option => (
                                <SelectGroup key={option.subject}>
                                    <SelectLabel className="bg-muted/30 text-[10px] font-bold uppercase">{option.subject}</SelectLabel>
                                    {option.topics.map(topic => (
                                        <SelectItem key={topic} value={topic}>{topic}</SelectItem>
                                    ))}
                                </SelectGroup>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* SEÇÕES DO PLANO (TEXTAREAS) */}
            <div className="space-y-6">
                <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" /> Objetivos da Aula
                    </Label>
                    <Textarea 
                        value={objectives} 
                        onChange={e => setObjectives(e.target.value)} 
                        className="min-h-[100px] bg-white rounded-xl border-none shadow-sm focus-visible:ring-1" 
                        placeholder="O que os alunos devem aprender?" 
                    />
                </div>

                <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-primary" /> Estratégias Metodológicas
                    </Label>
                    <Textarea 
                        value={strategies} 
                        onChange={e => setStrategies(e.target.value)} 
                        className="min-h-[100px] bg-white rounded-xl border-none shadow-sm focus-visible:ring-1" 
                        placeholder="Como o conteúdo será abordado?" 
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-primary" /> Materiais Necessários
                        </Label>
                        <Textarea 
                            value={materials} 
                            onChange={e => setMaterials(e.target.value)} 
                            className="min-h-[120px] bg-white rounded-xl border-none shadow-sm focus-visible:ring-1" 
                            placeholder="Equipamentos, links, livros..." 
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-primary" /> Estrutura da Atividade
                        </Label>
                        <Textarea 
                            value={activityStructure} 
                            onChange={e => setActivityStructure(e.target.value)} 
                            className="min-h-[120px] bg-white rounded-xl border-none shadow-sm focus-visible:ring-1" 
                            placeholder="Passo a passo da atividade prática..." 
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-primary" /> Avaliação
                    </Label>
                    <Textarea 
                        value={evaluation} 
                        onChange={e => setEvaluation(e.target.value)} 
                        className="min-h-[100px] bg-white rounded-xl border-none shadow-sm focus-visible:ring-1" 
                        placeholder="Como o aprendizado será verificado?" 
                    />
                </div>
            </div>

            {/* CONFIGURAÇÕES TÉCNICAS */}
            <div className="grid grid-cols-2 gap-6 p-5 bg-slate-100 rounded-2xl">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Tipo de Entrega</Label>
                  <Select onValueChange={(value: ClassContent['type']) => setType(value)} value={type}>
                    <SelectTrigger className="h-10 bg-white"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Event">Aula Expositiva</SelectItem>
                      <SelectItem value="Atividade de Programação">Prática / Lab / Código</SelectItem>
                      <SelectItem value="Text">Teoria / Leitura</SelectItem>
                      <SelectItem value="Atividade">Tarefa / Exercício</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Pista Metodológica</Label>
                    <RadioGroup value={lane} onValueChange={(value: 'fast' | 'slow') => setLane(value)} className="flex gap-2">
                        <Label className={cn("flex-1 border rounded-lg p-2 text-center cursor-pointer transition-all bg-white", lane === 'fast' ? "bg-primary text-primary-foreground border-primary" : "border-slate-200")}><RadioGroupItem value="fast" className="hidden" /><span className="text-[10px] font-black uppercase">Fast Lane</span></Label>
                        <Label className={cn("flex-1 border rounded-lg p-2 text-center cursor-pointer transition-all bg-white", lane === 'slow' ? "bg-primary text-primary-foreground border-primary" : "border-slate-200")}><RadioGroupItem value="slow" className="hidden" /><span className="text-[10px] font-black uppercase">Slow Lane</span></Label>
                    </RadioGroup>
                </div>
            </div>
          </div>

          <SheetFooter className="mt-6 pt-4 border-t flex flex-row items-center justify-between bg-white -mx-6 px-6 pb-6 sticky bottom-0 z-10 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
            {event?.id ? (
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="ghost" className="text-destructive font-bold" type="button"><Trash2 className="mr-2 h-4 w-4" /> Excluir Plano</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Excluir Plano de Aula?</AlertDialogTitle><AlertDialogDescription>Esta ação removerá o planejamento permanentemente de todos os calendários.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>Voltar</AlertDialogCancel><AlertDialogAction onClick={() => onDelete(event.id!)} className="bg-destructive">Confirmar</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : <div />}
            <div className="flex gap-2">
              <Button variant="outline" type="button" onClick={() => onOpenChange(false)} className="rounded-xl h-11 font-bold">Cancelar</Button>
              <Button type="submit" className="bg-primary text-white hover:bg-primary/90 rounded-xl h-11 px-8 font-black uppercase tracking-tight gap-2 shadow-lg shadow-primary/20"><Save className="h-5 w-5" /> Salvar Plano de Aula</Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
