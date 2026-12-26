
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { 
  Heart, 
  Users, 
  Laptop, 
  Briefcase, 
  Bus, 
  Home, 
  BookOpen, 
  Brain, 
  TrendingUp, 
  Info, 
  Save, 
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData, SocialRealityData, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function SocialRealityPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
  }, []);

  const availableClasses = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin' || currentUser.accountType === 'individual') return classes;
    return classes.filter(c => c.teacherId === currentUser.id);
  }, [classes, currentUser]);

  const selectedClass = useMemo(() => availableClasses.find(c => c.id === selectedClassId), [availableClasses, selectedClassId]);
  const selectedStudent = useMemo(() => selectedClass?.students.find(s => s.id === selectedStudentId), [selectedClass, selectedStudentId]);

  const [localData, setLocalData] = useState<SocialRealityData>({
    metrics: { effort: 0, evolution: 0, persistence: 0, engagement: 0, organization: 0 },
    techAccess: [],
    workRoutine: [],
    displacement: [],
    familySituation: [],
    studyEnvironment: [],
    emotionalContext: []
  });

  useEffect(() => {
    if (selectedStudent && selectedSubject) {
      const data = selectedStudent.socialReality?.[selectedSubject] || {
        metrics: { effort: 0, evolution: 0, persistence: 0, engagement: 0, organization: 0 },
        techAccess: [],
        workRoutine: [],
        displacement: [],
        familySituation: [],
        studyEnvironment: [],
        emotionalContext: []
      };
      setLocalData(data);
    }
  }, [selectedStudent, selectedSubject]);

  const totalScore = useMemo(() => {
    if (!localData.metrics) return 0;
    return Object.values(localData.metrics).reduce((a, b) => a + b, 0);
  }, [localData.metrics]);

  const bonusPoints = useMemo(() => (totalScore * 0.2).toFixed(2), [totalScore]);

  const handleToggleField = (field: keyof Omit<SocialRealityData, 'metrics'>, value: string) => {
    setLocalData(prev => {
        const currentValues = prev[field] || [];
        const newValues = currentValues.includes(value)
            ? currentValues.filter(v => v !== value)
            : [...currentValues, value];
        return { ...prev, [field]: newValues };
    });
  };

  const handleUpdateMetric = (metric: string, value: number) => {
    setLocalData(prev => ({
      ...prev,
      metrics: { 
        ...(prev.metrics || { effort: 0, evolution: 0, persistence: 0, engagement: 0, organization: 0 }), 
        [metric]: value 
      }
    }));
  };

  const handleSave = () => {
    if (!selectedClassId || !selectedStudentId || !selectedSubject) return;

    setClasses(prev => prev.map(cls => {
      if (cls.id === selectedClassId) {
        return {
          ...cls,
          students: cls.students.map(s => {
            if (s.id === selectedStudentId) {
              const currentSocial = s.socialReality || {};
              return {
                ...s,
                socialReality: { ...currentSocial, [selectedSubject]: localData }
              };
            }
            return s;
          })
        };
      }
      return cls;
    }));

    toast({ title: 'Realidade Social Salva', description: 'O bônus de desenvolvimento social foi atualizado.' });
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8 space-y-8">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
            <div className="p-3 bg-violet-600 text-white rounded-2xl shadow-lg">
                <Heart className="h-6 w-6" />
            </div>
            <div>
                <h1 className="font-headline text-3xl font-bold text-primary">Realidade Social do Aluno</h1>
                <p className="text-muted-foreground">Compreender a realidade do aluno para uma avaliação mais justa e humana.</p>
            </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-card p-4 rounded-2xl border shadow-sm">
        <div className="space-y-2">
            <Label>Turma</Label>
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger><SelectValue placeholder="Selecione a Turma" /></SelectTrigger>
                <SelectContent>{availableClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
        </div>
        <div className="space-y-2">
            <Label>Disciplina</Label>
            <Select value={selectedSubject} onValueChange={setSelectedSubject} disabled={!selectedClass}>
                <SelectTrigger><SelectValue placeholder="Selecione a Matéria" /></SelectTrigger>
                <SelectContent>{selectedClass?.subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
        </div>
        <div className="space-y-2 md:col-span-2">
            <Label>Aluno</Label>
            <Select value={selectedStudentId} onValueChange={setSelectedStudentId} disabled={!selectedClass}>
                <SelectTrigger>
                    <div className="flex items-center gap-2">
                        {selectedStudent && (
                          <Avatar className="h-5 w-5">
                            <AvatarImage src={selectedStudent.avatar} />
                            <AvatarFallback>{selectedStudent.name[0]}</AvatarFallback>
                          </Avatar>
                        )}
                        <SelectValue placeholder="Selecione o Aluno" />
                    </div>
                </SelectTrigger>
                <SelectContent>{selectedClass?.students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
        </div>
      </div>

      {selectedStudent ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
                <Tabs defaultValue="context" className="w-full">
                    <TabsList className="grid w-full grid-cols-4 bg-muted/50 p-1 h-12 rounded-xl mb-6">
                        <TabsTrigger value="context" className="rounded-lg font-bold text-xs uppercase">1. Contexto</TabsTrigger>
                        <TabsTrigger value="dev" className="rounded-lg font-bold text-xs uppercase">2. Desenvolvimento</TabsTrigger>
                        <TabsTrigger value="points" className="rounded-lg font-bold text-xs uppercase">3. Conversão</TabsTrigger>
                        <TabsTrigger value="obs" className="rounded-lg font-bold text-xs uppercase">4. Observações</TabsTrigger>
                    </TabsList>

                    <TabsContent value="context" className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <ContextCard icon={Laptop} title="Acesso à Tecnologia" values={localData.techAccess} onToggle={v => handleToggleField('techAccess', v)} 
                                options={[
                                    { label: 'Possui computador', value: 'pc' },
                                    { label: 'Possui celular', value: 'phone' },
                                    { label: 'Internet limitada', value: 'limited' },
                                    { label: 'Sem internet em casa', value: 'none' }
                                ]} 
                            />
                            <ContextCard icon={Briefcase} title="Rotina de Trabalho" values={localData.workRoutine} onToggle={v => handleToggleField('workRoutine', v)} 
                                options={[
                                    { label: 'Não trabalha', value: 'none' },
                                    { label: 'Trabalha', value: 'full' },
                                    { label: 'Ajuda os pais', value: 'parents' },
                                    { label: 'Cuida de irmãos', value: 'siblings' }
                                ]} 
                            />
                            <ContextCard icon={Bus} title="Frequência e Deslocamento" values={localData.displacement} onToggle={v => handleToggleField('displacement', v)} 
                                options={[
                                    { label: 'Mora perto da escola', value: 'close' },
                                    { label: 'Mora longe', value: 'far' },
                                    { label: 'Depende de transporte', value: 'bus' },
                                    { label: 'Dificuldade de locomoção', value: 'hard' }
                                ]} 
                            />
                            <ContextCard icon={Home} title="Situação Familiar" values={localData.familySituation} onToggle={v => handleToggleField('familySituation', v)} 
                                options={[
                                    { label: 'Família estável', value: 'stable' },
                                    { label: 'Dificuldades financeiras', value: 'finance' },
                                    { label: 'Problemas familiares', value: 'issues' },
                                    { label: 'Outros', value: 'others' }
                                ]} 
                            />
                            <ContextCard icon={BookOpen} title="Ambiente de Estudo" values={localData.studyEnvironment} onToggle={v => handleToggleField('studyEnvironment', v)} 
                                options={[
                                    { label: 'Ambiente adequado', value: 'good' },
                                    { label: 'Muitas distrações', value: 'distraction' },
                                    { label: 'Local inadequado', value: 'bad' },
                                    { label: 'Não tem local fixo', value: 'none' }
                                ]} 
                            />
                            <ContextCard icon={Heart} title="Contexto Emocional" values={localData.emotionalContext} onToggle={v => handleToggleField('emotionalContext', v)} 
                                options={[
                                    { label: 'Sem dificuldades', value: 'ok' },
                                    { label: 'Timidez / Social', value: 'shyness' },
                                    { label: 'Problemas relatados', value: 'issues' },
                                    { label: 'Necessita acompanhamento', value: 'special' }
                                ]} 
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="dev" className="space-y-6">
                        <Card className="rounded-2xl border-none shadow-none bg-muted/20 p-6">
                            <h3 className="text-sm font-black uppercase tracking-widest text-primary mb-6">Avaliação Qualitativa (0 a 1.0 pt cada)</h3>
                            <div className="space-y-8">
                                <MetricSlider label="Esforço e Dedicação" desc="Mostra empenho nas atividades propostas" icon={TrendingUp} value={localData.metrics?.effort || 0} onChange={v => handleUpdateMetric('effort', v)} />
                                <MetricSlider label="Evolução no Aprendizado" desc="Apresenta melhora ao longo do período" icon={Brain} value={localData.metrics?.evolution || 0} onChange={v => handleUpdateMetric('evolution', v)} />
                                <MetricSlider label="Frequência e Persistência" desc="Mantém frequência mesmo com dificuldades" icon={CheckCircle2} value={localData.metrics?.persistence || 0} onChange={v => handleUpdateMetric('persistence', v)} />
                                <MetricSlider label="Participação e Engajamento" desc="Participa das aulas e demonstra interesse" icon={Users} value={localData.metrics?.engagement || 0} onChange={v => handleUpdateMetric('engagement', v)} />
                                <MetricSlider label="Organização dentro da Realidade" desc="Se organiza da melhor forma possível" icon={Save} value={localData.metrics?.organization || 0} onChange={v => handleUpdateMetric('organization', v)} />
                            </div>
                        </Card>
                    </TabsContent>

                    <TabsContent value="points" className="space-y-6">
                        <Card className="rounded-2xl p-6">
                             <div className="text-center py-10">
                                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-2">Resumo da Pontuação Social</p>
                                <p className="text-6xl font-black text-violet-600">{totalScore.toFixed(1)}</p>
                                <p className="text-xs text-muted-foreground mt-2">Métrica baseada no desenvolvimento qualitativo (Máx: 5.0).</p>
                             </div>
                        </Card>
                    </TabsContent>
                    
                    <TabsContent value="obs">
                        <Card className="rounded-2xl p-6">
                            <Label className="text-xs font-black uppercase text-muted-foreground mb-2 block">Anotações Pedagógicas</Label>
                            <textarea 
                                className="w-full min-h-[300px] bg-muted/20 rounded-xl p-4 text-sm focus:ring-1 focus:ring-primary outline-none border-none"
                                placeholder="Registre aqui detalhes importantes sobre a realidade do aluno observada no dia a dia..."
                            ></textarea>
                        </Card>
                    </TabsContent>
                </Tabs>
                
                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex gap-4 items-start">
                    <Info className="h-5 w-5 text-blue-600 mt-1 shrink-0" />
                    <div className="space-y-1">
                        <p className="text-sm font-bold text-blue-800">Uso ético das informações</p>
                        <p className="text-xs text-blue-700">Estas informações não são usadas para diminuir notas. Nosso objetivo é compreender para apoiar e ajudar o aluno a evoluir dentro de suas possibilidades.</p>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                <Card className="rounded-[2rem] border-none shadow-xl bg-violet-50 overflow-hidden ring-1 ring-violet-100">
                    <CardHeader className="bg-violet-600 text-white p-6 pb-8">
                        <CardTitle className="text-lg font-black uppercase tracking-wider">Perfil Social</CardTitle>
                        <CardDescription className="text-violet-100 text-xs">Baseada no esforço dentro da realidade do aluno.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 -mt-6 bg-white rounded-t-[2rem] space-y-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <p className="text-[10px] font-black uppercase text-muted-foreground">Nota Social</p>
                                <p className="text-4xl font-black text-violet-600">{totalScore.toFixed(1)} <span className="text-sm text-muted-foreground font-medium">/ 5.0</span></p>
                            </div>
                            <div className="relative h-16 w-16">
                                <svg className="h-full w-full" viewBox="0 0 36 36">
                                    <path className="text-muted/20" stroke="currentColor" strokeWidth="3" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                    <path className="text-violet-600 transition-all duration-1000" stroke="currentColor" strokeWidth="3" strokeDasharray={`${(totalScore / 5) * 100}, 100`} strokeLinecap="round" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                    <text x="18" y="20.35" className="text-[8px] font-bold text-center" textAnchor="middle" fill="currentColor">{Math.round((totalScore / 5) * 100)}%</text>
                                </svg>
                            </div>
                        </div>

                        <div className="space-y-3 pt-4 border-t border-dashed">
                             <div className="p-4 bg-green-50 rounded-2xl border border-green-100 space-y-2">
                                <div className="flex items-center gap-2 text-green-700">
                                    <TrendingUp className="h-4 w-4" />
                                    <p className="text-[10px] font-black uppercase">Bônus no Boletim</p>
                                </div>
                                <div className="flex items-center justify-between">
                                    <p className="text-2xl font-black text-green-700">+{bonusPoints} <span className="text-xs font-bold">ponto(s)</span></p>
                                    <Badge className="bg-green-600 border-none">EXTRA</Badge>
                                </div>
                                <p className="text-[9px] text-green-600 font-medium italic">Soma máxima permitida: +1.0 ponto.</p>
                             </div>
                        </div>

                        <Button className="w-full h-14 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-black shadow-lg shadow-violet-200 gap-2" onClick={handleSave}>
                            <Save className="h-5 w-5" /> Sincronizar Bônus
                        </Button>
                    </CardContent>
                </Card>

                <div className="p-6 bg-slate-900 text-white rounded-[2rem] space-y-4">
                    <div className="flex items-center gap-2 text-amber-400">
                        <AlertCircle className="h-5 w-5" />
                        <h4 className="text-xs font-black uppercase tracking-widest">Resumo do Perfil</h4>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed italic">
                        {localData.displacement?.includes('far') ? 'O aluno enfrenta desafios de longo deslocamento e ' : 'O aluno possui desafios de acesso e '}
                        {localData.techAccess?.includes('none') ? 'falta de recursos digitais. ' : 'limitações técnicas. '}
                        O bônus de {bonusPoints} valoriza sua persistência diante dos {localData.techAccess?.length || 0} desafios marcados.
                    </p>
                </div>
            </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-[3rem] border-2 border-dashed space-y-4">
            <div className="p-6 bg-background rounded-full shadow-inner"><Users className="h-12 w-12 text-muted-foreground/30" /></div>
            <div className="text-center">
                <h3 className="text-xl font-bold text-muted-foreground">Nenhum aluno selecionado</h3>
                <p className="text-sm text-muted-foreground/60">Selecione uma turma e um aluno para iniciar a análise social.</p>
            </div>
        </div>
      )}
    </div>
  );
}

function ContextCard({ icon: Icon, title, options, values = [], onToggle }: { icon: any, title: string, options: { label: string, value: string }[], values?: string[], onToggle: (v: string) => void }) {
    return (
        <Card className="rounded-2xl p-5 hover:border-primary/20 transition-all border border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4 text-violet-600">
                <div className="p-1.5 bg-violet-50 rounded-lg"><Icon className="h-4 w-4" /></div>
                <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-600">{title}</h4>
            </div>
            <div className="space-y-1">
                {options.map(opt => (
                    <div key={opt.value} className="flex items-center space-x-2 p-1">
                        <Checkbox 
                            id={`${title}-${opt.value}`} 
                            checked={values.includes(opt.value)} 
                            onCheckedChange={() => onToggle(opt.value)}
                            className="h-3.5 w-3.5" 
                        />
                        <Label htmlFor={`${title}-${opt.value}`} className="text-[11px] font-medium text-slate-500 cursor-pointer">{opt.label}</Label>
                    </div>
                ))}
            </div>
        </Card>
    );
}

function MetricSlider({ label, desc, icon: Icon, value, onChange }: { label: string, desc: string, icon: any, value: number, onChange: (v: number) => void }) {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-xl shadow-sm text-violet-600"><Icon className="h-5 w-5" /></div>
                    <div>
                        <p className="text-sm font-black text-slate-700">{label}</p>
                        <p className="text-[10px] text-slate-500 font-medium">{desc}</p>
                    </div>
                </div>
                <div className="bg-violet-600 text-white font-black text-sm px-3 py-1 rounded-lg shadow-md shadow-violet-100">
                    {value.toFixed(1)} <span className="text-[10px] opacity-70">/ 1.0</span>
                </div>
            </div>
            <Slider 
                value={[value]} 
                max={1} 
                step={0.1} 
                onValueChange={v => onChange(v[0])}
                className="[&_[role=slider]]:h-4 [&_[role=slider]]:w-4" 
            />
        </div>
    );
}
