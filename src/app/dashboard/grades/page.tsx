'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { Skeleton } from '@/components/ui/skeleton';
import { FileText } from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData, User } from '@/lib/types';
import { GradesTab } from '@/components/classes/grades-tab';

export default function GlobalGradesPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    setCurrentUser(JSON.parse(userJson));
    setLoading(false);
  }, [router]);

  const availableClasses = useMemo(() => {
    if (!currentUser) return [];
    if (
      currentUser.role === 'admin' ||
      currentUser.accountType === 'individual'
    ) {
      return classes.filter((c) =>
        currentUser.accountType === 'individual'
          ? c.teacherId === currentUser.id
          : c.schoolId === currentUser.schoolId
      );
    }
    return classes.filter((c) => c.teacherId === currentUser.id);
  }, [classes, currentUser]);

  const selectedClass = useMemo(
    () => availableClasses.find((c) => c.id === selectedClassId),
    [availableClasses, selectedClassId]
  );

  useEffect(() => {
    if (selectedClass && selectedClass.subjects.length > 0) {
      setSelectedSubject(selectedClass.subjects[0]);
    } else {
      setSelectedSubject('');
    }
  }, [selectedClassId, selectedClass]);

  const handleSaveStudentGrades = (
    studentId: string,
    grades: { [key: string]: number }
  ) => {
    if (!selectedClassId || !selectedSubject) return;

    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id === selectedClassId) {
          return {
            ...cls,
            students: cls.students.map((s) => {
              if (s.id === studentId) {
                const currentGrades = s.grades || {};
                return {
                  ...s,
                  grades: { ...currentGrades, [selectedSubject]: grades },
                };
              }
              return s;
            }),
          };
        }
        return cls;
      })
    );
  };

  if (loading || !currentUser) {
    return (
      <div className="mx-auto max-w-7xl p-6 sm:p-8">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-6">
      <header className="border-b border-border pb-6 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          Avaliação · {currentUser.schoolName || 'Ambiente Privado'}
        </p>
        <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Boletim Escolar
        </h1>
        <p className="text-sm text-muted-foreground">
          Selecione a turma e a disciplina para lançar e acompanhar as notas.
        </p>
      </header>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">
            Filtros de seleção
          </CardTitle>
          <CardDescription>
            Escolha a turma e a matéria correspondente ao boletim.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="grades-class-select" className="text-sm font-medium">
                Turma
              </Label>
              <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger id="grades-class-select" className="h-10 bg-background">
                  <SelectValue placeholder="Escolha uma turma..." />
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
            <div className="space-y-1.5">
              <Label htmlFor="grades-subject-select" className="text-sm font-medium">
                Disciplina
              </Label>
              <Select
                value={selectedSubject}
                onValueChange={setSelectedSubject}
                disabled={!selectedClassId}
              >
                <SelectTrigger id="grades-subject-select" className="h-10 bg-background">
                  <SelectValue placeholder="Escolha a disciplina..." />
                </SelectTrigger>
                <SelectContent>
                  {selectedClass?.subjects.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedClassId && selectedSubject && selectedClass ? (
        <GradesTab
          students={selectedClass.students}
          attendance={selectedClass.attendance}
          contents={selectedClass.contents}
          selectedSubject={selectedSubject}
          onSaveStudentGrades={handleSaveStudentGrades}
        />
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-card/50 rounded-xl border border-dashed border-border space-y-2.5 text-center px-4">
          <FileText className="h-10 w-10 text-muted-foreground/40" />
          <h3 className="font-headline text-base font-semibold text-foreground">
            Nenhuma turma selecionada
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Use os filtros acima para visualizar e editar o boletim dos alunos.
          </p>
        </div>
      )}
    </div>
  );
}
