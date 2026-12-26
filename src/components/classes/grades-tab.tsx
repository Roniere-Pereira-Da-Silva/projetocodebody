
'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Student, Attendance, ClassContent } from '@/lib/types';
import { Save, Plus, Trash2, Calculator, Heart, TrendingUp, UserX, Award, Star, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type GradesTabProps = {
  students: Student[];
  attendance: Attendance[];
  contents: ClassContent[];
  selectedSubject: string;
  onSaveStudentGrades: (studentId: string, grades: { [key: string]: number }) => void;
};

const DEFAULT_RUBRIC = [
  { id: 'part', name: 'Participação e envolvimento', max: 2.0 },
  { id: 'ativ', name: 'Atividades e exercícios', max: 3.0 },
  { id: 'trab', name: 'Trabalhos (Indiv./Grupo)', max: 2.0 },
  { id: 'proj', name: 'Projeto / Ativ. Avaliativa', max: 2.0 },
  { id: 'auto', name: 'Autoavaliação / Resp.', max: 1.0 },
];

export function GradesTab({ students, attendance, contents, selectedSubject, onSaveStudentGrades }: GradesTabProps) {
  const [assessments, setAssessments] = useState<string[]>(DEFAULT_RUBRIC.map(r => r.name));
  const [newAssessmentName, setNewAssessmentName] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const [localGrades, setLocalGrades] = useState<{ [studentId: string]: { [assessment: string]: number } }>({});

  useEffect(() => {
    const initial: { [studentId: string]: { [assessment: string]: number } } = {};
    if (students && Array.isArray(students)) {
      students.forEach(s => {
        const subjectGrades = s.grades?.[selectedSubject] || {};
        initial[s.id] = subjectGrades;
      });
      setLocalGrades(initial);
    }
  }, [selectedSubject, students]);

  const handleGradeChange = (studentId: string, assessment: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    const updatedGrades = {
      ...(localGrades[studentId] || {}),
      [assessment]: numValue
    };

    setLocalGrades(prev => ({
      ...prev,
      [studentId]: updatedGrades
    }));

    onSaveStudentGrades(studentId, updatedGrades);
  };

  const calculateAbsencePenalty = (studentId: string) => {
    if (!attendance || !Array.isArray(attendance)) return 0;
    const absenceCount = attendance.reduce((total, day) => {
        const record = day.records?.find(r => r.studentId === studentId);
        return record?.status === 'absent' ? total + 1 : total;
    }, 0);
    return parseFloat((absenceCount * 0.1).toFixed(2));
  };

  const calculateActivityPenalty = (studentId: string) => {
    if (!contents || !Array.isArray(contents)) return 0;
    const today = new Date();
    return contents.reduce((total, content) => {
        if (!content.end) return total;
        const isExpired = new Date(content.end) < today;
        const isDelivered = content.deliveredBy?.includes(studentId);
        const isLate = content.lateDeliveries?.includes(studentId);
        if (isDelivered && isLate) return total + 0.2;
        if (!isDelivered && isExpired) return total + 0.1;
        return total;
    }, 0);
  };

  const calculateSkillsBonus = (student: Student) => {
    if (!student.skills) return 0;
    const skillValues = Object.values(student.skills);
    if (skillValues.length === 0) return 0;
    return parseFloat((skillValues.filter(score => score > 80).length * 0.05).toFixed(2));
  };

  const calculateSocialBonus = (student: Student) => {
    const socialData = student.socialReality?.[selectedSubject];
    if (!socialData || !socialData.metrics || typeof socialData.metrics !== 'object') return 0;
    
    const metricsValues = Object.values(socialData.metrics);
    if (metricsValues.length === 0) return 0;
    
    const totalScore = metricsValues.reduce((a, b) => (Number(a) || 0) + (Number(b) || 0), 0);
    return parseFloat((totalScore * 0.1).toFixed(2));
  };

  const calculateTotal = (student: Student) => {
    const grades = localGrades[student.id] || {};
    const gradesSum = Object.values(grades).reduce((acc, val) => acc + (Number(val) || 0), 0);
    
    // Agora pontos ganhos na aba "Pontos" são bônus menores (/100 em vez de /10)
    const pointsBonus = (student.subjectPoints?.[selectedSubject] || 0) / 50; 
    
    const skillsBonus = calculateSkillsBonus(student);
    const socialBonus = calculateSocialBonus(student);
    const totalPenalty = calculateAbsencePenalty(student.id) + calculateActivityPenalty(student.id);
    
    const result = gradesSum + pointsBonus + skillsBonus + socialBonus - totalPenalty;
    return Math.max(0, Math.min(10, result)).toFixed(1);
  };

  if (!students || !Array.isArray(students)) return null;

  return (
    <div className="space-y-6">
      <Card className="rounded-3xl border-none shadow-xl ring-1 ring-border overflow-hidden">
        <CardHeader className="bg-primary/5 border-b pb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl font-black text-primary flex items-center gap-3">
                <Calculator className="h-7 w-7 text-accent" /> Boletim de 10 Pontos: {selectedSubject}
              </CardTitle>
              <CardDescription className="text-muted-foreground font-medium">
                Avaliação estruturada conforme a rubrica pedagógica padrão.
              </CardDescription>
            </div>
            <div className="flex gap-2">
                <Badge variant="outline" className="bg-background font-bold text-green-600 border-green-200">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Sincronizado
                </Badge>
                <Button onClick={() => setIsAddDialogOpen(true)} variant="outline" size="sm" className="font-bold rounded-xl">
                    <Plus className="mr-2 h-4 w-4" /> Coluna Extra
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent border-b-2">
                  <TableHead className="w-[200px] font-black text-primary uppercase text-[10px] tracking-widest pl-6">Aluno</TableHead>
                  {assessments.map(name => {
                    const rubricItem = DEFAULT_RUBRIC.find(r => r.name === name);
                    return (
                        <TableHead key={name} className="text-center min-w-[120px]">
                        <div className="flex flex-col items-center gap-1 group">
                            <span className="font-black uppercase text-[9px] tracking-tighter text-muted-foreground leading-tight max-w-[80px] truncate">{name}</span>
                            <span className="text-[8px] font-bold text-primary/60">MÁX {rubricItem?.max || 'N/A'}</span>
                            {!rubricItem && (
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-4 w-4 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity" 
                                    onClick={() => setAssessments(prev => prev.filter(a => a !== name))}
                                >
                                <Trash2 className="h-3 w-3" />
                                </Button>
                            )}
                        </div>
                        </TableHead>
                    );
                  })}
                  <TableHead className="text-center text-blue-600 bg-blue-50/50">
                    <div className="flex flex-col items-center">
                        <Award className="h-3 w-3 mb-1" />
                        <span className="text-[9px] uppercase font-black">Bônus</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-center text-destructive bg-destructive/5">
                    <div className="flex flex-col items-center">
                        <AlertTriangle className="h-3 w-3 mb-1" />
                        <span className="text-[9px] uppercase font-black">Penal.</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-center text-green-700 bg-green-50/50 border-l-2 border-green-200">
                     <span className="text-[11px] uppercase font-black tracking-widest">Média Final</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student) => {
                  const penalties = calculateAbsencePenalty(student.id) + calculateActivityPenalty(student.id);
                  const extraBonuses = calculateSocialBonus(student) + calculateSkillsBonus(student) + ((student.subjectPoints?.[selectedSubject] || 0) / 50);
                  const finalResult = calculateTotal(student);

                  return (
                    <TableRow key={student.id} className="group hover:bg-muted/10 transition-colors">
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 ring-2 ring-background border shadow-sm">
                            <AvatarImage src={student.avatar} data-ai-hint="person face" />
                            <AvatarFallback className="bg-slate-100 text-[10px] font-bold">{student.name ? student.name[0] : '?'}</AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700 truncate max-w-[140px]">{student.name}</span>
                            <span className="text-[8px] font-black uppercase text-muted-foreground leading-none">ID: {student.id.substring(0,6)}</span>
                          </div>
                        </div>
                      </TableCell>
                      {assessments.map(name => {
                         const rubricItem = DEFAULT_RUBRIC.find(r => r.name === name);
                         return (
                            <TableCell key={name} className="text-center p-2">
                                <Input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    max={rubricItem?.max}
                                    className="h-9 w-14 mx-auto text-center font-bold text-xs bg-background border-muted-foreground/20 focus:ring-accent focus:border-accent rounded-lg"
                                    value={localGrades[student.id]?.[name] || ''}
                                    onChange={(e) => handleGradeChange(student.id, name, e.target.value)}
                                    placeholder="0.0"
                                />
                            </TableCell>
                         )
                      })}
                      <TableCell className="text-center bg-blue-50/20 font-bold text-blue-700 text-xs">
                         +{extraBonuses.toFixed(1)}
                      </TableCell>
                      <TableCell className="text-center bg-destructive/[0.03] font-bold text-destructive text-xs">
                         -{penalties.toFixed(1)}
                      </TableCell>
                      <TableCell className="text-center bg-green-50/30 border-l-2 border-green-100">
                        <div className="flex flex-col items-center">
                            <span className={cn(
                                "text-lg font-black",
                                parseFloat(finalResult) >= 6 ? "text-green-700" : "text-destructive"
                            )}>
                                {finalResult}
                            </span>
                            <div className="h-1 w-12 bg-muted rounded-full mt-1 overflow-hidden">
                                <div 
                                    className={cn("h-full", parseFloat(finalResult) >= 6 ? "bg-green-500" : "bg-destructive")} 
                                    style={{ width: `${Math.min(100, (parseFloat(finalResult) / 10) * 100)}%` }} 
                                />
                            </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 bg-slate-900 text-white rounded-2xl flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
                <Star className="h-5 w-5 text-accent" />
            </div>
            <div>
                <p className="text-[10px] font-black uppercase text-slate-400">Composição da Nota (10.0)</p>
                <p className="text-xs text-slate-200">A soma das 5 colunas base resulta no teto pedagógico. Extras e penalidades ajustam a média final.</p>
            </div>
        </Card>
        <Card className="p-4 bg-white border rounded-2xl flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-primary/5 flex items-center justify-center">
                <Award className="h-5 w-5 text-primary" />
            </div>
            <div>
                <p className="text-[10px] font-black uppercase text-muted-foreground">Sistema de Bônus</p>
                <p className="text-xs text-slate-600">Pontos extras são diluídos: 10 pontos de atividade = +0.2 na média final.</p>
            </div>
        </Card>
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="rounded-3xl p-8">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black">Coluna Extra</DialogTitle>
                <DialogDescription>Adicione uma nova métrica avaliativa fora da rubrica padrão.</DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4">
                <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Nome da Atividade</Label>
                    <Input 
                        value={newAssessmentName} 
                        onChange={e => setNewAssessmentName(e.target.value)} 
                        placeholder="Ex: Trabalho de Campo" 
                        className="h-12 rounded-2xl bg-slate-50 border-none font-bold"
                    />
                </div>
            </div>
            <DialogFooter>
                <Button 
                    className="w-full h-12 rounded-2xl font-black uppercase tracking-tight"
                    onClick={() => { 
                        if(newAssessmentName) {
                            setAssessments([...assessments, newAssessmentName]); 
                            setIsAddDialogOpen(false); 
                            setNewAssessmentName('');
                        } 
                    }}
                >
                    Criar Coluna
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

