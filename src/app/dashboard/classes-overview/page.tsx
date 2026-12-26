
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User } from '@/lib/types';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X, ArrowRight } from 'lucide-react';

type ClassOverviewData = {
  id: string;
  name: string;
  teacherName: string;
  studentCount: number;
  contentCount: number;
  courseProgress: number;
  attendanceRate: number;
};

export default function ClassesOverviewPage() {
  const [classes] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      const userJson = localStorage.getItem('currentUser');
      if (!userJson) {
        router.push('/');
        return;
      }
      const user = JSON.parse(userJson) as User;
      setCurrentUser(user);
    } catch (e) {
      console.error("Erro ao carregar usuário:", e);
      router.push('/');
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  const overviewData: ClassOverviewData[] = useMemo(() => {
    if (!classes || !Array.isArray(classes) || !users || !currentUser) return [];

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ISOLAMENTO DE DADOS
    let tenantClasses = classes;
    if (currentUser.accountType === 'individual') {
        tenantClasses = classes.filter(c => c.teacherId === currentUser.id && !c.schoolId);
    } else {
        tenantClasses = classes.filter(c => c.schoolId === currentUser.schoolId);
    }

    // Aplica filtro de busca
    let filteredClasses = tenantClasses;
    if (normalizedQuery) {
        filteredClasses = tenantClasses.filter(
            (cls) =>
                (cls.name || '').toLowerCase().includes(normalizedQuery) ||
                (cls.contents || []).some(
                (content) =>
                    (content.title || '').toLowerCase().includes(normalizedQuery) ||
                    (content.description || '').toLowerCase().includes(normalizedQuery)
                )
        );
    }

    return filteredClasses.map((cls) => {
      const teacher = users.find((u) => u.id === cls.teacherId);

      // Proteção no cálculo de progresso
      let courseProgress = 0;
      if (cls.startDate && cls.endDate) {
          try {
            const startDate = new Date(cls.startDate.replace(/-/g, '/'));
            const endDate = new Date(cls.endDate.replace(/-/g, '/'));
            const totalDuration = endDate.getTime() - startDate.getTime();
            const elapsedDuration = today.getTime() - startDate.getTime();
            
            if (totalDuration > 0) {
                courseProgress = Math.max(0, Math.min(100, (elapsedDuration / totalDuration) * 100));
            }
          } catch (e) {
              courseProgress = 0;
          }
      }

      // Proteção no cálculo de frequência
      let attendanceRate = 0;
      const attendance = cls.attendance || [];
      if (attendance.length > 0) {
        const dailyRates = attendance
          .map((day) => {
            const records = day.records || [];
            if (records.length === 0) return null;
            const presentOrLate = records.filter(
              (r) => r.status === 'present' || r.status === 'late'
            ).length;
            return (presentOrLate / records.length) * 100;
          })
          .filter((rate) => rate !== null) as number[];

        if (dailyRates.length > 0) {
          attendanceRate =
            dailyRates.reduce((acc, rate) => acc + rate, 0) /
            dailyRates.length;
        }
      }

      return {
        id: cls.id,
        name: cls.name || 'Turma sem nome',
        teacherName: teacher?.name || 'Não atribuído',
        studentCount: (cls.students || []).length,
        contentCount: (cls.contents || []).length,
        courseProgress: Math.round(courseProgress),
        attendanceRate: Math.round(attendanceRate),
      };
    });
  }, [classes, users, searchQuery, currentUser]);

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
          Gestão · {currentUser.schoolName || 'Ambiente Privado'}
        </p>
        <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Situação das Turmas
        </h1>
        <p className="text-sm text-muted-foreground">
          Pesquise por nome da turma ou tópicos para acompanhar progresso e
          frequência.
        </p>
      </header>

      <div className="relative max-w-xl">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por turma ou conteúdo..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-10 h-11 rounded-lg bg-card border-border text-sm"
        />
        {searchQuery && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClearSearch}
            aria-label="Limpar busca"
            className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 rounded-md"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold text-xs text-muted-foreground pl-6">
                    Turma
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground">
                    Professor responsável
                  </TableHead>
                  <TableHead className="text-right font-semibold text-xs text-muted-foreground">
                    Alunos
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground">
                    Progresso do período
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground">
                    Frequência média
                  </TableHead>
                  <TableHead className="text-right font-semibold text-xs text-muted-foreground pr-6">
                    Ação
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overviewData.length > 0 ? (
                  overviewData.map((cls) => (
                    <TableRow
                      key={cls.id}
                      className="hover:bg-muted/40 transition-colors"
                    >
                      <TableCell className="font-semibold text-foreground text-sm pl-6 py-4">
                        <Link
                          href={`/dashboard/classes/${cls.id}`}
                          className="hover:text-accent hover:underline underline-offset-4 transition-colors"
                        >
                          {cls.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {cls.teacherName}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm tabular-nums text-foreground">
                        {cls.studentCount}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress
                            value={cls.courseProgress}
                            className="h-2 w-28"
                          />
                          <span className="font-mono text-xs tabular-nums text-muted-foreground w-9">
                            {cls.courseProgress}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress
                            value={cls.attendanceRate}
                            className="h-2 w-24 [&>div]:bg-emerald-600 dark:[&>div]:bg-emerald-500"
                          />
                          <span className="font-mono text-xs font-medium tabular-nums text-foreground w-9">
                            {cls.attendanceRate}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1.5"
                        >
                          <Link href={`/dashboard/classes/${cls.id}`}>
                            <span>Gerenciar</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center">
                      <p className="text-sm text-muted-foreground">
                        Nenhuma turma encontrada para os critérios informados.
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
