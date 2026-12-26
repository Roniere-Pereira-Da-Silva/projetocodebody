
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AddClassDialog } from '@/components/dashboard/add-class-dialog';
import { ClassCard } from '@/components/dashboard/class-card';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ArrowLeft, School, GraduationCap, Building2, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function TeacherDashboardPage() {
  const params = useParams<{ teacherId: string }>();
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [teacher, setTeacher] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    const user = JSON.parse(userJson) as User;
    if (user.role !== 'admin' && user.accountType !== 'individual') {
      router.push('/');
      return;
    }
    setCurrentUser(user);

    const foundTeacher = users.find((u) => u.id === params.teacherId);
    if (foundTeacher) {
      setTeacher(foundTeacher);
    }
    setLoading(false);
  }, [router, users, params.teacherId]);

  const teacherClasses = classes.filter(
    (c) => c.teacherId === params.teacherId
  );
  
  const groupedClassesBySchool = useMemo(() => {
    const groups: Record<string, ClassData[]> = {};
    teacherClasses.forEach(cls => {
        const school = cls.schoolName || 'Escola Não Definida';
        if (!groups[school]) groups[school] = [];
        groups[school].push(cls);
    });
    return groups;
  }, [teacherClasses]);

  const handleAddClass = (
    newClass: Omit<
      ClassData,
      'id' | 'students' | 'contents' | 'attendance' | 'teacherId'
    >
  ) => {
    const classToAdd: ClassData = {
      ...newClass,
      id: `class-${Date.now()}`,
      students: [],
      contents: [],
      attendance: [],
      teacherId: params.teacherId,
      schoolId: teacher?.schoolId || currentUser?.schoolId,
      schoolName:
        newClass.schoolName ||
        teacher?.schoolName ||
        currentUser?.schoolName ||
        'Ambiente Privado',
    };
    setClasses((prevClasses) => [classToAdd, ...prevClasses]);
    toast({ title: 'Sucesso!', description: 'Turma adicionada com sucesso.' });
  };

  const handleEditClass = (updatedClass: ClassData) => {
    setClasses((prevClasses) =>
      prevClasses.map((c) => (c.id === updatedClass.id ? updatedClass : c))
    );
    toast({
      title: 'Sucesso!',
      description: 'A turma foi atualizada.',
    });
  };

  const handleDeleteClass = (classId: string) => {
    setClasses((prevClasses) => prevClasses.filter((c) => c.id !== classId));
    toast({
      title: 'Turma Excluída',
      description: 'A turma foi removida com sucesso.',
      variant: 'destructive',
    });
  };

  if (loading || !currentUser) {
    return (
      <div className="container mx-auto p-4 sm:p-6 md:p-8">
        <Skeleton className="h-10 w-44 mb-6" />
        <div className="space-y-8">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="container mx-auto max-w-2xl py-16 px-4 text-center space-y-4">
        <h1 className="font-headline text-2xl font-bold text-foreground">
          Professor não encontrado
        </h1>
        <p className="text-sm text-muted-foreground">
          Não foi possível localizar este docente no ambiente atual.
        </p>
        <Button asChild>
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para o Painel
          </Link>
        </Button>
      </div>
    );
  }
  
  if (currentUser.accountType === 'individual' && currentUser.id !== teacher.id) {
     router.push('/dashboard');
     return null;
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8">
      <div className="mb-6">
        <Button asChild variant="ghost" className="-ml-2 hover:bg-muted/50">
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para o Painel
          </Link>
        </Button>
      </div>
      
      <header className="mb-12 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 shadow-inner">
                <GraduationCap className="h-10 w-10 text-accent" />
            </div>
            <div>
                <h1 className="font-headline text-3xl font-bold text-primary tracking-tight">
                    Turmas de {teacher.name}
                </h1>
                <div className="flex items-center gap-2 text-muted-foreground mt-1">
                    <Badge variant="outline" className="border-accent/30 text-accent bg-accent/5">
                        {teacher.discipline || 'Gestão Escolar'}
                    </Badge>
                    <span className="text-sm">• Docente Responsável</span>
                </div>
            </div>
        </div>
        <AddClassDialog onAddClass={handleAddClass} />
      </header>

      <div className="space-y-12">
        {Object.entries(groupedClassesBySchool).map(([schoolName, schoolClasses]) => (
            <Card key={schoolName} className="overflow-hidden border-none bg-muted/30 shadow-none ring-1 ring-border">
                <CardHeader className="bg-background/50 border-b px-6 py-4">
                    <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md">
                            <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                            <CardTitle className="font-headline text-xl font-bold text-primary flex items-center gap-2">
                                {schoolName}
                                <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                            </CardTitle>
                            <span className="text-xs text-muted-foreground font-medium uppercase tracking-widest">{schoolClasses.length} Turmas Alocadas</span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                         {schoolClasses.map((classInfo) => (
                            <ClassCard
                                key={classInfo.id}
                                classInfo={classInfo}
                                onEditClass={handleEditClass}
                                onDeleteClass={handleDeleteClass}
                                isManagedByAdmin={true}
                            />
                        ))}
                    </div>
                </CardContent>
            </Card>
        ))}

        {Object.keys(groupedClassesBySchool).length === 0 && (
            <div className="mt-16 text-center py-24 border-2 border-dashed rounded-3xl bg-background/50">
              <Building2 className="h-16 w-16 mx-auto text-muted-foreground/10 mb-4" />
              <h3 className="text-xl font-semibold text-muted-foreground">Este professor ainda não possui turmas ativas.</h3>
              <p className="mt-2 text-muted-foreground">Clique em "Adicionar Turma" para iniciar a vinculação escolar.</p>
            </div>
        )}
      </div>
    </div>
  );
}
