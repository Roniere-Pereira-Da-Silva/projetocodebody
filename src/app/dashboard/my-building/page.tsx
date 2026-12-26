'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Gamepad2,
  Layers,
  Sparkles,
  Trophy,
} from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData, User } from '@/lib/types';
import {
  buildStudentTowerState,
  type InterlandProgressMap,
} from '@/lib/student-building';
import { StudentBuildingCanvas } from '@/components/student/student-building-canvas';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function StudentBuildingPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [interlandMap] = useLocalStorage<InterlandProgressMap>(
    'studentInterlandProgress',
    {}
  );
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedFloorId, setSelectedFloorId] = React.useState<string | null>(
    null
  );
  const router = useRouter();
  const { toast } = useToast();

  React.useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    const user = JSON.parse(userJson) as User;
    if (user.role !== 'student') {
      router.push('/dashboard');
      return;
    }
    setCurrentUser(user);
    setLoading(false);
  }, [router]);

  const myClass = React.useMemo(() => {
    if (!currentUser?.classId) return null;
    return classes.find((c) => c.id === currentUser.classId) ?? null;
  }, [classes, currentUser]);

  const completedInterlandIds = React.useMemo(() => {
    if (!currentUser) return [];
    return interlandMap[currentUser.id] ?? [];
  }, [interlandMap, currentUser]);

  const tower = React.useMemo(() => {
    if (!currentUser) return null;
    return buildStudentTowerState(
      currentUser.id,
      myClass,
      completedInterlandIds
    );
  }, [currentUser, myClass, completedInterlandIds]);

  // Keep selectedFloor pointing to a valid floor (or newest floor if none selected yet)
  const selectedFloor = React.useMemo(() => {
    if (!tower || tower.floors.length === 0) return null;
    if (selectedFloorId) {
      return (
        tower.floors.find((f) => f.id === selectedFloorId) ??
        tower.floors[tower.floors.length - 1]
      );
    }
    return tower.floors[tower.floors.length - 1];
  }, [tower, selectedFloorId]);

  const handleQuickCompleteActivity = (contentId: string, title: string) => {
    if (!currentUser || !myClass) return;

    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id !== myClass.id) return cls;
        return {
          ...cls,
          contents: cls.contents.map((item) => {
            if (item.id !== contentId) return item;
            const deliveredBy = item.deliveredBy ?? [];
            if (deliveredBy.includes(currentUser.id)) return item;
            return {
              ...item,
              deliveredBy: [...deliveredBy, currentUser.id],
              inProgressBy: (item.inProgressBy ?? []).filter(
                (id) => id !== currentUser.id
              ),
            };
          }),
        };
      })
    );

    setSelectedFloorId(`activity-${contentId}`);
    toast({
      title: 'Novo andar construído!',
      description: `"${title}" foi entregue e adicionou +1 andar ao seu prédio 3D.`,
    });
  };

  if (loading || !currentUser || !tower) {
    return (
      <div className="mx-auto max-w-7xl p-6 sm:p-8 space-y-6">
        <Skeleton className="h-12 w-80 rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-[520px] w-full rounded-2xl" />
      </div>
    );
  }

  const firstName = currentUser.name.split(' ')[0];
  const hasNextBlueprint =
    tower.pendingActivities.length > 0 ||
    tower.completedInterlandCount < tower.totalInterlandCount;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Meu Prédio 3D · {myClass?.name || 'Jornada do Estudante'}
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Torre de Evolução de {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Cada atividade concluída ou reino vencido no Interland constrói um
            novo andar no seu prédio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" asChild className="h-9 text-xs font-medium">
            <Link href="/dashboard/activities">
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-accent" />
              Minhas Atividades
            </Link>
          </Button>
          <Button
            asChild
            className="h-9 text-xs font-medium bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
          >
            <Link href="/dashboard/interland">
              <Gamepad2 className="mr-1.5 h-3.5 w-3.5" />
              Jogar Interland
            </Link>
          </Button>
        </div>
      </header>

      {/* Clean Single-Elevation KPI Strip */}
      <section
        aria-label="Resumo da evolução do prédio"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl border border-border overflow-hidden"
      >
        <div className="bg-card p-4 sm:p-5">
          <p className="text-xs text-muted-foreground">Andares construídos</p>
          <p
            className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground"
            data-testid="building-floor-count"
          >
            {tower.totalFloors}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {tower.tier.name} (Nível {tower.tier.level})
          </p>
        </div>

        <div className="bg-card p-4 sm:p-5">
          <p className="text-xs text-muted-foreground">Atividades da turma</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
            {tower.completedActivitiesCount}/{tower.totalActivitiesCount}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {tower.pendingActivities.length === 0
              ? 'Todas entregues'
              : `${tower.pendingActivities.length} aguardando entrega`}
          </p>
        </div>

        <div className="bg-card p-4 sm:p-5">
          <p className="text-xs text-muted-foreground">Reinos Interland</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
            {tower.completedInterlandCount}/{tower.totalInterlandCount}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Andares bônus de cidadania
          </p>
        </div>

        <div className="bg-card p-4 sm:p-5">
          <p className="text-xs text-muted-foreground">XP da jornada</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
            {tower.totalXp} XP
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {tower.overallCompletionPercent}% da trilha atual
          </p>
        </div>
      </section>

      {/* Main 12-Column Grid: 3D Building Canvas + Discipline Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Interactive Doodle District Three.js Viewport + Floor Inspector */}
        <div className="lg:col-span-8 space-y-4">
          <StudentBuildingCanvas
            floors={tower.floors}
            tier={tower.tier}
            hasNextBlueprint={hasNextBlueprint}
            selectedFloorId={selectedFloor?.id ?? null}
            onSelectFloor={setSelectedFloorId}
            studentName={currentUser.name}
          />

          {/* Selected Floor Blueprint Inspector */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#1d4ed8]" />
                <h2 className="font-headline text-base font-semibold text-foreground">
                  Planta dos Andares
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Cobertura atual: {tower.tier.rooftopLabel}
              </span>
            </div>

            {tower.floors.length > 0 ? (
              <>
                {/* Floor selector rail (top floor first) */}
                <div className="flex flex-wrap gap-1.5">
                  {[...tower.floors].reverse().map((floor) => {
                    const isActive = selectedFloor?.id === floor.id;
                    return (
                      <button
                        key={floor.id}
                        type="button"
                        onClick={() => setSelectedFloorId(floor.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                          isActive
                            ? 'border-[#1d4ed8] bg-[#1d4ed8]/10 text-[#1d4ed8] font-semibold'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground hover:border-foreground/30'
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: floor.accentHex }}
                        />
                        <span>Andar {floor.floorNumber}</span>
                        {floor.source === 'interland' && (
                          <span className="font-mono text-[10px] uppercase text-[#d97706]">
                            Interland
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedFloor && (
                  <div className="rounded-lg border border-border bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: selectedFloor.accentHex }}
                        />
                        <span>
                          Andar {selectedFloor.floorNumber} ·{' '}
                          {selectedFloor.subject}
                        </span>
                      </div>
                      <h3 className="font-headline text-base font-semibold text-foreground">
                        {selectedFloor.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {selectedFloor.description}
                      </p>
                    </div>
                    <div className="shrink-0 flex sm:flex-col items-end gap-1">
                      <span className="font-mono text-sm font-bold text-[#1d4ed8]">
                        +{selectedFloor.xp} XP
                      </span>
                      <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Concluído
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-border p-6 text-center">
                <Building2 className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium text-foreground">
                  Seu terreno está pronto para construir o 1º andar
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Conclua uma atividade ou um reino do Interland para erguer o
                  primeiro pavimento.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Discipline Development + Next Floor Actions + Skills */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Discipline Progress */}
          <section className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#1d4ed8]" />
                <h2 className="font-headline text-base font-semibold text-foreground">
                  Desenvolvimento por Disciplina
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              {tower.disciplineProgress.map((disc) => (
                <div key={disc.subject} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground leading-snug">
                      {disc.subject}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-muted-foreground shrink-0">
                      {disc.completed}/{disc.total} ({disc.percent}%)
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(disc.percent, disc.completed > 0 ? 8 : 0)}%`,
                        backgroundColor: disc.accentHex,
                      }}
                    />
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    {disc.nextPendingTitle
                      ? `Próximo marco: ${disc.nextPendingTitle}`
                      : 'Todos os andares desta disciplina concluídos!'}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Next Floor Under Construction */}
          <section className="rounded-xl border border-[#1d4ed8]/25 bg-[#faf7ee] p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#d97706]" />
              <h2 className="font-headline text-base font-semibold text-[#1e3a8a]">
                Próximo Andar em Obra
              </h2>
            </div>

            {tower.pendingActivities.length > 0 ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-[#1d4ed8]/20 bg-white/80 p-3.5 space-y-1.5">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#1d4ed8]">
                    {tower.pendingActivities[0].subject || 'Atividade da Turma'}
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {tower.pendingActivities[0].title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Concluir esta entrega ergue o{' '}
                    <span className="font-semibold text-foreground">
                      Andar {tower.totalFloors + 1}
                    </span>{' '}
                    imediatamente.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    onClick={() =>
                      handleQuickCompleteActivity(
                        tower.pendingActivities[0].id,
                        tower.pendingActivities[0].title
                      )
                    }
                    className="w-full h-9 text-xs font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    Entregar e construir Andar {tower.totalFloors + 1}
                  </Button>
                  <Button
                    variant="outline"
                    asChild
                    className="w-full h-8 text-xs border-[#1d4ed8]/30 text-[#1e3a8a] hover:bg-[#1d4ed8]/5"
                  >
                    <Link href="/dashboard/activities">
                      Ver todas as atividades ({tower.pendingActivities.length}{' '}
                      pendentes)
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#3b5598] leading-relaxed">
                  Você concluiu todas as atividades da turma! Continue subindo
                  seu prédio vencendo os reinos de cidadania digital no
                  Interland.
                </p>
                <Button
                  asChild
                  className="w-full h-9 text-xs font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
                >
                  <Link href="/dashboard/interland">
                    <Gamepad2 className="mr-1.5 h-3.5 w-3.5" />
                    Abrir Interland
                  </Link>
                </Button>
              </div>
            )}
          </section>

          {/* Student Skills Summary */}
          {tower.skills.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-accent" />
                <h2 className="font-headline text-base font-semibold text-foreground">
                  Competências Desenvolvidas
                </h2>
              </div>
              <div className="space-y-2.5">
                {tower.skills.map((skill) => (
                  <div key={skill.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-foreground font-medium">
                        {skill.name}
                      </span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {skill.value}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(100, skill.value)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
