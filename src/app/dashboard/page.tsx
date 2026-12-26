'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ClassCard } from '@/components/dashboard/class-card';
import { TeacherCard } from '@/components/dashboard/teacher-card';
import { AddClassDialog } from '@/components/dashboard/add-class-dialog';
import { AddTeacherDialog } from '@/components/dashboard/add-teacher-dialog';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { EditTeacherDialog } from '@/components/dashboard/edit-teacher-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Building2, UserCog, Users, LayoutGrid } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  computeDashboardMetrics,
  formatGreetingName,
} from '@/lib/dashboard-metrics';

export default function DashboardPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [users, setUsers] = useLocalStorage<User[]>('users', mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<User | null>(null);

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    const user = JSON.parse(userJson) as User;
    setCurrentUser(user);

    if (user.role === 'student') {
      router.push('/dashboard/my-building');
      return;
    }

    setLoading(false);
  }, [router]);

  const myTenantClasses = useMemo(() => {
    if (!currentUser) return [];

    if (currentUser.accountType === 'individual') {
      return classes.filter(
        (c) => c.teacherId === currentUser.id && !c.schoolId
      );
    }
    return classes.filter((c) => c.schoolId === currentUser.schoolId);
  }, [classes, currentUser]);

  const myTenantTeachers = useMemo(() => {
    if (!currentUser || currentUser.accountType === 'individual') return [];
    return users.filter(
      (u) => u.role === 'teacher' && u.schoolId === currentUser.schoolId
    );
  }, [users, currentUser]);

  const visibleTeacherClasses = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'teacher') {
      return myTenantClasses.filter((c) => c.teacherId === currentUser.id);
    }
    return myTenantClasses;
  }, [myTenantClasses, currentUser]);

  const metrics = useMemo(() => {
    const scope =
      currentUser?.role === 'admin' &&
      currentUser.accountType === 'organization'
        ? myTenantClasses
        : visibleTeacherClasses;
    return computeDashboardMetrics(scope);
  }, [currentUser, myTenantClasses, visibleTeacherClasses]);

  const handleAddClass = (
    newClass: Omit<
      ClassData,
      'id' | 'students' | 'contents' | 'attendance' | 'teacherId'
    > & { teacherId?: string }
  ) => {
    if (!currentUser) return;

    const classToAdd: ClassData = {
      ...newClass,
      id: `class-${Date.now()}`,
      students: [],
      contents: [],
      attendance: [],
      teacherId: newClass.teacherId || currentUser.id,
      schoolId:
        currentUser.accountType === 'organization'
          ? currentUser.schoolId
          : undefined,
      schoolName:
        currentUser.accountType === 'organization'
          ? currentUser.schoolName || ''
          : 'Ambiente Privado',
    };

    setClasses((prevClasses) => [classToAdd, ...prevClasses]);
    toast({
      title: 'Turma criada',
      description: 'A turma foi adicionada ao seu ambiente.',
    });
  };

  const handleAddTeacher = (newTeacher: User) => {
    const teacherWithOrg = {
      ...newTeacher,
      schoolId: currentUser?.schoolId,
      schoolName: currentUser?.schoolName,
      accountType: 'organization' as const,
    };
    setUsers((prevUsers) => [...prevUsers, teacherWithOrg]);
  };

  const handleEditTeacherClick = (teacher: User) => {
    setSelectedTeacher(teacher);
    setIsEditDialogOpen(true);
  };

  const handleDeleteTeacherClick = (teacher: User) => {
    setSelectedTeacher(teacher);
    setIsDeleteDialogOpen(true);
  };

  const handleSaveTeacher = (updatedTeacher: User) => {
    setUsers((prevUsers) =>
      prevUsers.map((u) => (u.id === updatedTeacher.id ? updatedTeacher : u))
    );
    toast({
      title: 'Dados atualizados',
      description: 'As informações do docente foram salvas.',
    });
    setIsEditDialogOpen(false);
  };

  const handleDeleteTeacherConfirm = () => {
    if (!selectedTeacher) return;
    setUsers((prevUsers) =>
      prevUsers.filter((u) => u.id !== selectedTeacher.id)
    );
    setClasses((prevClasses) =>
      prevClasses.filter((c) => c.teacherId !== selectedTeacher.id)
    );
    toast({ title: 'Docente removido', variant: 'destructive' });
    setIsDeleteDialogOpen(false);
  };

  const groupedClassesBySchool = useMemo(() => {
    const groups: Record<string, ClassData[]> = {};
    visibleTeacherClasses.forEach((cls) => {
      const school = cls.schoolName || 'Ambiente Privado';
      if (!groups[school]) groups[school] = [];
      groups[school].push(cls);
    });
    return groups;
  }, [visibleTeacherClasses]);

  if (loading || !currentUser) {
    return (
      <div className="mx-auto max-w-7xl p-6 sm:p-8 space-y-6">
        <Skeleton className="h-12 w-72 rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      </div>
    );
  }

  // Admin Organization View
  if (currentUser.role === 'admin' && currentUser.accountType === 'organization') {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-8">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Gestão Institucional · {currentUser.schoolName}
            </p>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Painel da Unidade
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            {myTenantTeachers.length}{' '}
            {myTenantTeachers.length === 1 ? 'docente' : 'docentes'} ·{' '}
            {myTenantClasses.length}{' '}
            {myTenantClasses.length === 1 ? 'turma' : 'turmas'}
          </p>
        </header>

        {/* Clean Single-Elevation KPI Strip */}
        <section
          aria-label="Resumo da unidade"
          className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl border border-border overflow-hidden"
        >
          <div className="bg-card p-5">
            <p className="text-xs text-muted-foreground">Corpo docente</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {myTenantTeachers.length}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Professores ativos
            </p>
          </div>
          <div className="bg-card p-5">
            <p className="text-xs text-muted-foreground">Turmas ativas</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {metrics.activeClasses}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              de {metrics.totalClasses} registradas
            </p>
          </div>
          <div className="bg-card p-5">
            <p className="text-xs text-muted-foreground">Alunos matriculados</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {metrics.totalStudents}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Em toda a unidade
            </p>
          </div>
          <div className="bg-card p-5">
            <p className="text-xs text-muted-foreground">Frequência média</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {metrics.averageAttendanceRate}%
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {metrics.totalContents} conteúdos planejados
            </p>
          </div>
        </section>

        <Tabs defaultValue="teachers" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <TabsList className="bg-muted/70 p-1 rounded-lg h-10 w-fit">
              <TabsTrigger
                value="teachers"
                className="rounded-md gap-2 px-4 text-sm font-medium"
              >
                <UserCog className="h-4 w-4" />
                <span>Corpo docente</span>
              </TabsTrigger>
              <TabsTrigger
                value="classes"
                className="rounded-md gap-2 px-4 text-sm font-medium"
              >
                <Users className="h-4 w-4" />
                <span>Turmas ativas</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="teachers" className="space-y-5 mt-0">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-lg font-semibold text-foreground">
                  Equipe de professores
                </h2>
                <p className="text-xs text-muted-foreground">
                  Gerencie docentes vinculados à {currentUser.schoolName}.
                </p>
              </div>
              <AddTeacherDialog onAddTeacher={handleAddTeacher} />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {myTenantTeachers.map((teacher) => (
                <TeacherCard
                  key={teacher.id}
                  teacher={teacher}
                  classes={classes.filter(
                    (c) =>
                      c.teacherId === teacher.id &&
                      c.schoolId === currentUser.schoolId
                  )}
                  onEditTeacher={() => handleEditTeacherClick(teacher)}
                  onDeleteTeacher={() => handleDeleteTeacherClick(teacher)}
                />
              ))}
              {myTenantTeachers.length === 0 && (
                <div className="col-span-full py-16 text-center border border-dashed border-border rounded-xl bg-card/50">
                  <p className="text-sm font-medium text-foreground">
                    Nenhum professor vinculado ainda
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Adicione o primeiro docente para atribuir turmas.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="classes" className="space-y-5 mt-0">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-lg font-semibold text-foreground">
                  Turmas da instituição
                </h2>
                <p className="text-xs text-muted-foreground">
                  Acompanhe todas as turmas em andamento na unidade.
                </p>
              </div>
              <AddClassDialog
                onAddClass={handleAddClass}
                teachers={myTenantTeachers}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {myTenantClasses.map((classInfo) => (
                <ClassCard
                  key={classInfo.id}
                  classInfo={classInfo}
                  onEditClass={(updated) =>
                    setClasses((prev) =>
                      prev.map((c) => (c.id === updated.id ? updated : c))
                    )
                  }
                  onDeleteClass={(id) =>
                    setClasses((prev) => prev.filter((c) => c.id !== id))
                  }
                  isManagedByAdmin={true}
                />
              ))}
              {myTenantClasses.length === 0 && (
                <div className="col-span-full py-16 text-center border border-dashed border-border rounded-xl bg-card/50">
                  <p className="text-sm font-medium text-foreground">
                    Nenhuma turma registrada
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Crie uma nova turma usando o botão acima.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {selectedTeacher && (
          <EditTeacherDialog
            isOpen={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
            teacher={selectedTeacher}
            onSave={handleSaveTeacher}
          />
        )}

        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent className="rounded-xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Remover vínculo docente?</AlertDialogTitle>
              <AlertDialogDescription>
                O professor deixará de ter acesso ao ambiente da organização.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteTeacherConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Confirmar remoção
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // Teacher / Individual View
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            {currentUser.accountType === 'individual'
              ? 'Ambiente Individual'
              : currentUser.schoolName || 'Instituição de Ensino'}
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Olá, {formatGreetingName(currentUser.name)}
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe suas turmas, registros de frequência e planos de aula.
          </p>
        </div>
        <AddClassDialog onAddClass={handleAddClass} />
      </header>

      {/* Clean Single-Elevation KPI Strip */}
      <section
        aria-label="Indicadores das turmas"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl border border-border overflow-hidden"
      >
        <div className="bg-card p-5">
          <p className="text-xs text-muted-foreground">Turmas ativas</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {metrics.activeClasses}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            de {metrics.totalClasses} vinculadas
          </p>
        </div>
        <div className="bg-card p-5">
          <p className="text-xs text-muted-foreground">Total de alunos</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {metrics.totalStudents}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Matriculados atualmente
          </p>
        </div>
        <div className="bg-card p-5">
          <p className="text-xs text-muted-foreground">Aulas e atividades</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {metrics.totalContents}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Materiais publicados
          </p>
        </div>
        <div className="bg-card p-5">
          <p className="text-xs text-muted-foreground">Frequência média</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {metrics.averageAttendanceRate}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Presença registrada
          </p>
        </div>
      </section>

      {/* Flat Grouped Class Sections (No Cards-Within-Cards) */}
      <div className="space-y-8">
        {Object.entries(groupedClassesBySchool).map(
          ([schoolName, schoolClasses]) => (
            <section key={schoolName} className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <h2 className="font-headline text-base font-semibold text-foreground">
                    {schoolName}
                  </h2>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {schoolClasses.length}{' '}
                  {schoolClasses.length === 1 ? 'turma' : 'turmas'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {schoolClasses.map((classInfo) => (
                  <ClassCard
                    key={classInfo.id}
                    classInfo={classInfo}
                    onEditClass={(updated) =>
                      setClasses((prev) =>
                        prev.map((c) => (c.id === updated.id ? updated : c))
                      )
                    }
                    onDeleteClass={(id) =>
                      setClasses((prev) => prev.filter((c) => c.id !== id))
                    }
                    isManagedByAdmin={
                      currentUser.role === 'admin' ||
                      currentUser.role === 'teacher' ||
                      currentUser.accountType === 'individual'
                    }
                  />
                ))}
              </div>
            </section>
          )
        )}

        {Object.keys(groupedClassesBySchool).length === 0 && (
          <div className="py-20 text-center border border-dashed border-border rounded-xl bg-card/50">
            <LayoutGrid className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <h2 className="font-headline text-lg font-semibold text-foreground">
              Nenhuma turma cadastrada ainda
            </h2>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
              Crie sua primeira turma para organizar alunos, frequência,
              atividades e notas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
