
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, BrainCircuit, TrendingUp, TrendingDown } from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User, Student, Skill } from '@/lib/types';
import { generateCompetencyFeedback } from '@/ai/flows/competency-feedback-flow';
import { useToast } from '@/hooks/use-toast';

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

const MOCK_HUMAN_SKILLS: Skill[] = [
  { subject: 'Comunicação', score: 80, fullMark: 100 },
  { subject: 'Colaboração', score: 92, fullMark: 100 },
  { subject: 'Proatividade', score: 78, fullMark: 100 },
  { subject: 'Criatividade', score: 88, fullMark: 100 },
  { subject: 'Liderança', score: 85, fullMark: 100 },
  { subject: 'Pens. Crítico', score: 82, fullMark: 100 },
  { subject: 'Adaptabilidade', score: 90, fullMark: 100 },
  { subject: 'Resolução de Conflitos', score: 75, fullMark: 100 },
  { subject: 'Inteligência Emocional', score: 88, fullMark: 100 },
];

export default function CompetenciesPage() {
  const [classes] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [feedback, setFeedback] = useState('');
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
    setLoading(false);
  }, []);

  const availableClasses = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin' || currentUser.accountType === 'individual') {
      return classes;
    }
    if (currentUser.role === 'teacher') {
      return classes.filter((c) => c.teacherId === currentUser.id);
    }
    return [];
  }, [classes, currentUser]);

  const selectedClass = useMemo(() => {
    return availableClasses.find((c) => c.id === selectedClassId);
  }, [selectedClassId, availableClasses]);

  const selectedStudent = useMemo(() => {
    return selectedClass?.students.find(s => s.id === selectedStudentId);
  }, [selectedClass, selectedStudentId]);
  
  const teacherForSelectedClass = useMemo(() => {
    if (!selectedClass) return null;
    return mockUsers.find(u => u.id === selectedClass.teacherId) || null;
  }, [selectedClass]);

  const studentsInClass = useMemo(() => {
    return selectedClass?.students || [];
  }, [selectedClass]);

  useEffect(() => {
    setSelectedStudentId('');
    setFeedback('');
  }, [selectedClassId]);

  const hardSkills = useMemo((): Skill[] => {
    if (!selectedStudent || !selectedStudent.skills) {
      return COGNITIVE_SKILLS.map(skill => ({
        subject: skill,
        score: 0,
        fullMark: 100,
      }));
    }

    return COGNITIVE_SKILLS.map(skill => ({
      subject: skill,
      score: selectedStudent.skills?.[skill] ?? 0,
      fullMark: 100,
    }));
  }, [selectedStudent]);

  const humanSkills = useMemo((): Skill[] => {
    // For this demo, human skills are mocked, but you could fetch them similarly.
    // Let's ensure there's a matching number for chart display.
    return COGNITIVE_SKILLS.map((_, index) => {
        const mockSkill = MOCK_HUMAN_SKILLS[index % MOCK_HUMAN_SKILLS.length];
        return {
            ...mockSkill,
            subject: mockSkill.subject, 
        };
    });
  }, []);

  const { strengths, weaknesses } = useMemo(() => {
    const realSkills = hardSkills.filter(s => s.score > 0);
    if (realSkills.length < 1) return { strengths: [], weaknesses: [] };
    
    const sortedSkills = [...realSkills].sort((a, b) => b.score - a.score);
    const strengths = sortedSkills.slice(0, 2);
    const weaknesses = sortedSkills.slice(-2).reverse();
    
    return { strengths, weaknesses };
  }, [hardSkills]);


  const handleGenerateFeedback = async () => {
    if (!selectedStudentId || !teacherForSelectedClass || !selectedClass) return;

    setIsGeneratingFeedback(true);
    setFeedback('');
    try {
      const student = selectedClass?.students.find(
        (s) => s.id === selectedStudentId
      );
      if (student && hardSkills.length > 0) {
        const result = await generateCompetencyFeedback({
          studentName: student.name,
          discipline: teacherForSelectedClass.discipline || selectedClass.subject || 'Geral',
          hardSkills: hardSkills.filter(s => s.score > 0),
          humanSkills: humanSkills.filter(s => s.score > 0),
        });
        setFeedback(result.feedback);
      } else {
         toast({
          title: 'Dados Insuficientes',
          description: 'Não há competências técnicas (Hard Skills) cadastradas para este aluno.',
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('Error generating feedback:', error);
      toast({
        title: 'Erro de IA',
        description: 'Não foi possível gerar o feedback. Tente novamente.',
        variant: 'destructive',
      })
      setFeedback('Ocorreu um erro ao gerar o feedback.');
    } finally {
      setIsGeneratingFeedback(false);
    }
  };

  const averageHardSkills = useMemo(() => {
    const realSkills = hardSkills.filter(s => s.score > 0);
    if (realSkills.length === 0) return 0;
    const total = realSkills.reduce((acc, skill) => acc + skill.score, 0);
    return Math.round(total / realSkills.length);
  }, [hardSkills]);

  const averageHumanSkills = useMemo(() => {
    if (humanSkills.length === 0) return 0;
    const total = humanSkills.reduce(
      (acc, skill) => acc + skill.score,
      0
    );
    return Math.round(total / humanSkills.length);
  }, [humanSkills]);
  
  const radarData = useMemo(() => {
    return hardSkills.map((hardSkill, index) => ({
      subject: hardSkill.subject.split(' ')[0], // Use shorter labels for chart
      'Hard Skills': hardSkill.score,
      'Human Skills': humanSkills[index]?.score || 0,
    }));
  }, [hardSkills, humanSkills]);

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        <Skeleton className="h-10 w-96" />
        <Skeleton className="h-6 w-full max-w-2xl" />
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-10 w-52" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8">
      <div className="mb-6">
        <h1 className="font-headline text-3xl font-bold text-primary flex items-center gap-3">
          <BrainCircuit className="h-8 w-8" />
          CÉREBRO — Módulo de Avaliação de Competências
        </h1>
        <p className="mt-2 text-muted-foreground max-w-4xl">
          Um sistema inteligente que mensura, em tempo real, o desempenho em
          duas dimensões fundamentais: <strong>Hard Skills</strong> (competências
          técnicas definidas pelo professor) e <strong>Human Skills</strong> (competências socioemocionais simuladas).
          Visualize o progresso e receba feedbacks automatizados para orientar o
          desenvolvimento contínuo.
        </p>
      </div>

      <div className="mb-8 flex flex-wrap items-end gap-4 rounded-lg border bg-card p-4">
        <div className="grid flex-grow gap-2 sm:flex-grow-0">
          <Label htmlFor="class-selector">Selecione a Turma</Label>
          <Select value={selectedClassId} onValueChange={setSelectedClassId}>
            <SelectTrigger
              className="w-full sm:w-[220px]"
              id="class-selector"
            >
              <SelectValue placeholder="Selecione uma turma" />
            </SelectTrigger>
            <SelectContent>
              {availableClasses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid flex-grow gap-2 sm:flex-grow-0">
          <Label htmlFor="student-selector">Selecione o Aluno</Label>
          <Select
            value={selectedStudentId}
            onValueChange={setSelectedStudentId}
            disabled={!selectedClassId}
          >
            <SelectTrigger
              className="w-full sm:w-[220px]"
              id="student-selector"
            >
              <SelectValue placeholder="Selecione um aluno" />
            </SelectTrigger>
            <SelectContent>
              {studentsInClass.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedStudentId ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
             <Card>
              <CardHeader>
                <CardTitle>Gráfico de Competências</CardTitle>
                <CardDescription>
                  Análise comparativa entre Hard Skills (definidas pelo professor) e Human Skills (simuladas).
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    cx="50%"
                    cy="50%"
                    outerRadius="80%"
                    data={radarData}
                  >
                    <defs>
                      <radialGradient
                        id="colorHardSkills"
                        cx="50%"
                        cy="50%"
                        r="80%"
                        fx="50%"
                        fy="50%"
                      >
                        <stop
                          offset="0%"
                          stopColor="hsl(var(--primary))"
                          stopOpacity={0.5}
                        />
                        <stop
                          offset="100%"
                          stopColor="hsl(var(--primary))"
                          stopOpacity={0.1}
                        />
                      </radialGradient>
                      <radialGradient
                        id="colorHumanSkills"
                        cx="50%"
                        cy="50%"
                        r="80%"
                        fx="50%"
                        fy="50%"
                      >
                        <stop
                          offset="0%"
                          stopColor="hsl(var(--chart-2))"
                          stopOpacity={0.5}
                        />
                        <stop
                          offset="100%"
                          stopColor="hsl(var(--chart-2))"
                          stopOpacity={0.1}
                        />
                      </radialGradient>
                    </defs>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar
                      name="Hard Skills"
                      dataKey="Hard Skills"
                      stroke="hsl(var(--primary))"
                      fill="url(#colorHardSkills)"
                      fillOpacity={0.6}
                    />
                    <Radar
                      name="Human Skills"
                      dataKey="Human Skills"
                      stroke="hsl(var(--chart-2))"
                      fill="url(#colorHumanSkills)"
                      fillOpacity={0.6}
                    />
                    <Legend />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-green-600">
                        <TrendingUp />
                        Pontos Fortes
                      </CardTitle>
                      <CardDescription>Competências com melhor desempenho.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {strengths.length > 0 ? (
                       <ul className="space-y-2">
                          {strengths.map(skill => (
                            <li key={skill.subject} className="flex justify-between items-center text-sm">
                              <span>{skill.subject}</span>
                              <span className="font-bold">{skill.score}%</span>
                            </li>
                          ))}
                        </ul>
                    ) : <p className="text-sm text-muted-foreground">Sem dados suficientes.</p>}
                  </CardContent>
                </Card>
                 <Card>
                  <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-amber-600">
                          <TrendingDown />
                          Áreas para Melhorar
                      </CardTitle>
                       <CardDescription>Competências com menor desempenho.</CardDescription>
                  </CardHeader>
                  <CardContent>
                     {weaknesses.length > 0 ? (
                        <ul className="space-y-2">
                          {weaknesses.map(skill => (
                            <li key={skill.subject} className="flex justify-between items-center text-sm">
                              <span>{skill.subject}</span>
                              <span className="font-bold">{skill.score}%</span>
                            </li>
                          ))}
                        </ul>
                     ) : <p className="text-sm text-muted-foreground">Sem dados suficientes.</p>}
                  </CardContent>
                </Card>
            </div>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Pontuação Geral</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <p className="text-sm font-medium text-muted-foreground">
                    Hard Skills (Média)
                  </p>
                  <p className="text-4xl font-bold text-primary">
                    {averageHardSkills}%
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-muted-foreground">
                    Human Skills (Média)
                  </p>
                  <p
                    className="text-4xl font-bold"
                    style={{ color: 'hsl(var(--chart-2))' }}
                  >
                    {averageHumanSkills}%
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Feedback com IA</CardTitle>
                <CardDescription>
                  Clique para gerar uma análise e orientação.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={handleGenerateFeedback}
                  disabled={isGeneratingFeedback || hardSkills.filter(s => s.score > 0).length === 0}
                  className="w-full"
                >
                  {isGeneratingFeedback ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  Gerar Feedback
                </Button>
                {feedback && (
                  <div className="mt-4 whitespace-pre-wrap rounded-md border bg-muted/50 p-4 text-sm">
                    {feedback}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="flex h-96 flex-col items-center justify-center rounded-lg border-2 border-dashed bg-card text-center">
          <BrainCircuit className="h-16 w-16 text-muted-foreground" />
          <h2 className="mt-4 text-xl font-semibold">
            Selecione uma Turma e um Aluno
          </h2>
          <p className="mt-1 text-muted-foreground">
            Escolha um aluno para visualizar a análise de competências.
          </p>
        </div>
      )}
    </div>
  );
}
