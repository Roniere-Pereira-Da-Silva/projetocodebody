'use client';

import { useState, useEffect } from 'react';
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
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  Student,
  StudentSkills,
} from '@/lib/types';
import { Star, User } from 'lucide-react';

type SkillsTabProps = {
  students: Student[];
  onSaveStudentSkills: (studentId: string, skills: StudentSkills) => void;
};

const cognitiveSkills = [
  { name: 'Atenção e foco', description: 'Capacidade de se concentrar em uma tarefa, ignorando distrações.' },
  { name: 'Memória operacional', description: 'Habilidade de manter e manipular informações por um curto período para realizar tarefas complexas.' },
  { name: 'Visão espacial', description: 'Capacidade de visualizar e manipular mentalmente objetos em duas ou três dimensões.' },
  { name: 'Raciocínio lógico', description: 'Habilidade de pensar de forma ordenada e sequencial para resolver um problema e chegar a uma conclusão.' },
  { name: 'Solução de problemas', description: 'Capacidade de identificar, analisar e resolver problemas de forma eficaz e criativa.' },
  { name: 'Tomada de decisão', description: 'Habilidade de avaliar opções e escolher o curso de ação mais apropriado com base em informações.' },
  { name: 'Pensamento crítico', description: 'Capacidade de analisar informações de forma objetiva, questionar premissas e formar um julgamento fundamentado.' },
  { name: 'Criatividade', description: 'Habilidade de gerar ou reconhecer ideias, alternativas ou possibilidades inovadoras e úteis.' },
  { name: 'Colaboração e liderança', description: 'Capacidade de trabalhar efetivamente em equipe, inspirar e guiar outros para um objetivo comum.' },
];

export function SkillsTab({
  students,
  onSaveStudentSkills,
}: SkillsTabProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [skillScores, setSkillScores] = useState<StudentSkills>({});

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  useEffect(() => {
    if (selectedStudent) {
      // Initialize scores for all cognitive skills, using saved values or defaulting to 0
      const initialScores: StudentSkills = {};
      cognitiveSkills.forEach(skill => {
        initialScores[skill.name] = selectedStudent.skills?.[skill.name] ?? 0;
      });
      setSkillScores(initialScores);
    } else {
      setSkillScores({});
    }
  }, [selectedStudent]);

  const handleSkillChange = (skillName: string, score: number) => {
    setSkillScores((prev) => ({
      ...prev,
      [skillName]: score,
    }));
  };

  const handleSave = () => {
    if (selectedStudentId) {
      onSaveStudentSkills(selectedStudentId, skillScores);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Avaliação de Competências Cognitivas</CardTitle>
        <CardDescription>
          Selecione um aluno e atribua uma pontuação para cada competência.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6 max-w-sm">
          <Label htmlFor="student-skill-selector" className="mb-2 block">
            Selecione o Aluno
          </Label>
          <Select
            value={selectedStudentId}
            onValueChange={setSelectedStudentId}
          >
            <SelectTrigger id="student-skill-selector">
              <SelectValue placeholder="Selecione um aluno para avaliar..." />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedStudentId ? (
          <div className="space-y-6">
            {cognitiveSkills.map((skill) => (
              <div key={skill.name} className="rounded-lg border p-4">
                <Label
                  htmlFor={`skill-${skill.name}`}
                  className="block text-base font-medium"
                >
                  {skill.name}
                </Label>
                <p className="text-sm text-muted-foreground mb-3">{skill.description}</p>
                <div className="flex items-center gap-4">
                  <Slider
                    id={`skill-${skill.name}`}
                    min={0}
                    max={100}
                    step={1}
                    value={[skillScores[skill.name] || 0]}
                    onValueChange={(value) =>
                      handleSkillChange(skill.name, value[0])
                    }
                    className="flex-1"
                  />
                  <span className="w-16 rounded-md border bg-muted px-2 py-1 text-center font-mono text-lg">
                    {skillScores[skill.name] || 0}%
                  </span>
                </div>
              </div>
            ))}
            <div className="mt-6 flex justify-end">
              <Button
                onClick={handleSave}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                Salvar Habilidades
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex h-64 flex-col items-center justify-center rounded-lg border-2 border-dashed bg-card text-center">
            <User className="h-16 w-16 text-muted-foreground" />
            <h3 className="mt-4 text-xl font-semibold">
              Nenhum aluno selecionado
            </h3>
            <p className="mt-1 text-muted-foreground">
              Por favor, selecione um aluno na lista acima para começar a
              avaliação.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
