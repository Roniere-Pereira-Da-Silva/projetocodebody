'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Building2,
  CalendarRange,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gamepad2,
  HardDrive,
  LayoutDashboard,
  Loader2,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import useDatabase from '@/hooks/use-database';
import {
  mockClasses,
  mockTimetableLessons,
  mockUsers,
} from '@/lib/data';
import type { ClassData, TimetableLesson, User } from '@/lib/types';
import type { ExtensionDefaultTab } from '@/lib/chrome-extension-builder';
import {
  buildStudentTowerState,
  INTERLAND_WORLDS,
  type InterlandProgressMap,
} from '@/lib/student-building';
import { DAYS_OF_WEEK } from '@/lib/timetable-engine';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';

import {
  buildEnrichedGeminiPrompt,
  GEMINI_WEB_URL,
} from '@/lib/gemini-bridge';

const CONTEXT_LABELS: Record<string, string> = {
  gemini: 'Google Gemini (sem API)',
  classroom: 'Google Sala de Aula',
  drive: 'Google Drive',
  sheets: 'Google Planilhas',
  docs: 'Google Documentos',
  calendar: 'Google Agenda',
  meet: 'Google Meet',
  chrome: 'Google Chrome',
};

const QUICK_GEMINI_PROMPTS = [
  'Crie um plano de aula de 50 min sobre cidadania digital.',
  'Gere 3 questões de múltipla escolha sobre lógica de programação.',
  'Sugira uma atividade prática para o Google Sala de Aula.',
];

export interface ExtensionSidePanelViewProps {
  initialTab?: ExtensionDefaultTab;
  googleContext?: string;
  initialPrompt?: string;
  embeddedPreview?: boolean;
}

export function ExtensionSidePanelView({
  initialTab = 'home',
  googleContext = 'classroom',
  initialPrompt = '',
  embeddedPreview = false,
}: ExtensionSidePanelViewProps) {
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [lessons] = useDatabase<TimetableLesson[]>(
    'timetableLessons',
    mockTimetableLessons
  );
  const [interlandMap, setInterlandMap] = useLocalStorage<InterlandProgressMap>(
    'studentInterlandProgress',
    {}
  );

  const [activeTab, setActiveTab] =
    React.useState<ExtensionDefaultTab>(initialTab);
  const [selectedDay, setSelectedDay] = React.useState<TimetableLesson['day']>(
    'segunda'
  );
  const [promptInput, setPromptInput] = React.useState(initialPrompt);
  const [aiReply, setAiReply] = React.useState<string>('');
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  React.useEffect(() => {
    if (initialPrompt) {
      setPromptInput(initialPrompt);
    }
  }, [initialPrompt]);

  const studentUser = React.useMemo(
    () => users.find((u) => u.role === 'student') ?? mockUsers[3],
    [users]
  );

  const studentClass = React.useMemo(
    () => classes.find((c) => c.id === studentUser.classId) ?? classes[0] ?? null,
    [classes, studentUser]
  );

  const completedInterlandIds = React.useMemo(
    () => interlandMap[studentUser.id] ?? [],
    [interlandMap, studentUser.id]
  );

  const tower = React.useMemo(
    () =>
      buildStudentTowerState(
        studentUser.id,
        studentClass,
        completedInterlandIds
      ),
    [studentUser.id, studentClass, completedInterlandIds]
  );

  const dayLessons = React.useMemo(() => {
    return lessons
      .filter((l) => l.day === selectedDay)
      .slice()
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [lessons, selectedDay]);

  const teacherNameMap = React.useMemo(
    () => new Map(users.map((u) => [u.id, u.name])),
    [users]
  );
  const classNameMap = React.useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  const handleAskGemini = async (customPrompt?: string) => {
    const query = (customPrompt ?? promptInput).trim();
    if (!query) return;
    setAiError(null);
    setPromptInput(query);

    const enriched = buildEnrichedGeminiPrompt(
      query,
      {
        schoolName: classes[0]?.schoolName || 'Escola Codebody',
        userName: 'Docente',
        userRole: 'teacher',
        teachers: users.filter((u) => u.role === 'teacher'),
        classes,
        lessons,
      },
      true
    );

    setAiReply(enriched);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(enriched);
      }
    } catch {
      // Clipboard may be restricted in embedded preview; user can still copy directly below
    }
  };

  const handleQuickCompleteActivity = (contentId: string) => {
    if (!studentClass) return;
    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id !== studentClass.id) return cls;
        return {
          ...cls,
          contents: cls.contents.map((item) => {
            if (item.id !== contentId) return item;
            const delivered = item.deliveredBy ?? [];
            if (delivered.includes(studentUser.id)) return item;
            return {
              ...item,
              deliveredBy: [...delivered, studentUser.id],
              inProgressBy: (item.inProgressBy ?? []).filter(
                (id) => id !== studentUser.id
              ),
            };
          }),
        };
      })
    );
  };

  const handleToggleInterland = (worldId: string) => {
    setInterlandMap((prev) => {
      const current = prev[studentUser.id] ?? [];
      const exists = current.includes(worldId);
      return {
        ...prev,
        [studentUser.id]: exists
          ? current.filter((id) => id !== worldId)
          : [...current, worldId],
      };
    });
  };

  const contextTitle = CONTEXT_LABELS[googleContext] || 'Google Chrome';

  return (
    <div
      className={cn(
        'flex flex-col bg-background text-foreground w-full overflow-x-hidden',
        embeddedPreview ? 'h-full' : 'min-h-screen max-w-[440px] mx-auto'
      )}
      data-testid="extension-side-panel"
    >
      {/* Compact Extension Header */}
      <header className="flex items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Logo className="h-7 w-7 shrink-0" />
          <div className="min-w-0">
            <p className="font-headline text-sm font-bold leading-tight truncate">
              Codebody
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              Acoplado ao {contextTitle}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          asChild
          className="h-7 px-2.5 text-[11px] shrink-0"
        >
          <Link
            href="/dashboard"
            target={embeddedPreview ? undefined : '_blank'}
            rel={embeddedPreview ? undefined : 'noopener noreferrer'}
          >
            Tela cheia
            <ExternalLink className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </header>

      {/* Compact Horizontal Tab Rail */}
      <nav
        aria-label="Navegação do painel da extensão"
        className="grid grid-cols-5 gap-1 border-b border-border bg-muted/40 p-1.5 shrink-0"
      >
        {(
          [
            { id: 'home', label: 'Painel', icon: LayoutDashboard },
            { id: 'timetable', label: 'Horários', icon: CalendarRange },
            { id: 'gemini', label: 'Gemini', icon: Sparkles },
            { id: 'building', label: 'Prédio', icon: Building2 },
            { id: 'interland', label: 'Interland', icon: Gamepad2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 px-1 text-[10px] font-semibold transition-colors',
                active
                  ? 'bg-[#1d4ed8] text-white shadow-xs'
                  : 'text-muted-foreground hover:bg-background hover:text-foreground'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Scrollable Compact Content */}
      <main className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {activeTab === 'home' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="text-[11px] text-muted-foreground">Turmas ativas</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {classes.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="text-[11px] text-muted-foreground">Aulas na grade</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {lessons.length}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#1d4ed8]/25 bg-[#eff6ff]/60 dark:bg-[#1d4ed8]/10 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1d4ed8]">
                <HardDrive className="h-4 w-4 shrink-0" />
                <span>Banco gratuito no Google Drive</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sincronize turmas, horários e boletins em{' '}
                <code className="font-mono text-foreground">
                  codebody-database.json
                </code>{' '}
                sem sair do navegador.
              </p>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="w-full h-8 text-xs bg-background"
              >
                <Link href="/dashboard/integrations">
                  Abrir Google Workspace & Drive
                </Link>
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Atalhos rápidos
              </p>
              <div className="space-y-1.5">
                {[
                  {
                    label: 'Central de Horários (Mapa Mental + Trello)',
                    href: '/dashboard/timetable',
                    icon: CalendarRange,
                  },
                  {
                    label: 'Assistente Gemini Pedagógico',
                    href: '/dashboard/gemini',
                    icon: Sparkles,
                  },
                  {
                    label: 'Meu Prédio 3D (Visão do Aluno)',
                    href: '/dashboard/my-building',
                    icon: Building2,
                  },
                  {
                    label: 'Interland — Cidadania Digital',
                    href: '/dashboard/interland',
                    icon: Gamepad2,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-xs font-medium hover:border-[#1d4ed8]/40 hover:bg-muted/40 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="h-3.5 w-3.5 text-[#1d4ed8] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'timetable' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {DAYS_OF_WEEK.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDay(d.key)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0',
                    selectedDay === d.key
                      ? 'bg-[#1d4ed8] text-white'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  )}
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>

            {dayLessons.length > 0 ? (
              <div className="space-y-2">
                {dayLessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="rounded-xl border border-border bg-card p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-[#1d4ed8] inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {lesson.startTime} — {lesson.endTime}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 font-medium text-muted-foreground">
                        {lesson.room}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-foreground">
                      {lesson.subject}
                    </p>
                    <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                      <Users className="h-3 w-3" />
                      {classNameMap.get(lesson.classId) || 'Turma'} ·{' '}
                      {teacherNameMap.get(lesson.teacherId) || 'Professor'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                Nenhuma aula cadastrada para este dia.
              </div>
            )}

            <Button variant="outline" size="sm" asChild className="w-full h-8 text-xs">
              <Link href="/dashboard/timetable">
                Editar na Central de Horários
              </Link>
            </Button>
          </div>
        )}

        {activeTab === 'gemini' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="ext-gemini-input"
                className="text-xs font-semibold text-foreground block"
              >
                Enviar contexto escolar para o seu Gemini (sem API)
              </label>
              <textarea
                id="ext-gemini-input"
                rows={3}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Digite seu pedido — o Codebody anexa suas turmas e horários automaticamente..."
                className="w-full rounded-xl border border-input bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  disabled={!promptInput.trim()}
                  onClick={() => void handleAskGemini()}
                  className="flex-1 h-8 text-xs bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
                >
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Preparar e Copiar
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs shrink-0"
                >
                  <a
                    href={GEMINI_WEB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir Gemini
                    <ExternalLink className="ml-1 h-3 w-3" />
                  </a>
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-muted-foreground">
                Roteiros prontos:
              </p>
              {QUICK_GEMINI_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleAskGemini(q)}
                  className="w-full text-left rounded-lg border border-border bg-card px-2.5 py-2 text-[11px] text-foreground hover:border-[#1d4ed8]/40 hover:bg-muted/40 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {aiReply && (
              <div className="rounded-xl border border-[#1d4ed8]/25 bg-card p-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#1d4ed8] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Prompt copiado — cole no seu gemini.google.com
                </p>
                <p className="text-[11px] font-mono text-foreground whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                  {aiReply}
                </p>
              </div>
            )}

            <Button variant="outline" size="sm" asChild className="w-full h-8 text-xs">
              <Link href="/dashboard/gemini">
                Abrir Hub Gemini &amp; Plugin Antigravity
              </Link>
            </Button>
          </div>
        )}

        {activeTab === 'building' && (
          <div className="space-y-3">
            <div className="rounded-xl border-2 border-[#1d4ed8]/25 bg-[#faf7ee] p-3.5 space-y-2 text-[#1e3a8a]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase">
                  {tower.tier.name} · Nível {tower.tier.level}
                </span>
                <span className="font-mono text-xs font-bold text-[#1d4ed8]">
                  {tower.totalXp} XP
                </span>
              </div>
              <p className="font-headline text-2xl font-bold">
                {tower.totalFloors}{' '}
                {tower.totalFloors === 1 ? 'Andar' : 'Andares'}
              </p>
              <p className="text-[11px] text-[#3b5598]">
                {tower.completedActivitiesCount}/{tower.totalActivitiesCount}{' '}
                atividades · {tower.completedInterlandCount}/
                {tower.totalInterlandCount} reinos Interland
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
              <p className="text-xs font-semibold text-foreground">
                Evolução por disciplina
              </p>
              {tower.disciplineProgress.map((d) => (
                <div key={d.subject} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium truncate pr-2">
                      {d.subject}
                    </span>
                    <span className="font-mono text-muted-foreground shrink-0">
                      {d.percent}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(d.percent, d.completed > 0 ? 8 : 0)}%`,
                        backgroundColor: d.accentHex,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {tower.pendingActivities.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  handleQuickCompleteActivity(tower.pendingActivities[0].id)
                }
                className="w-full h-8 text-xs bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Entregar "{tower.pendingActivities[0].title.slice(0, 22)}..."
              </Button>
            )}

            <Button variant="outline" size="sm" asChild className="w-full h-8 text-xs">
              <Link href="/dashboard/my-building">
                Explorar Prédio 3D Completo
              </Link>
            </Button>
          </div>
        )}

        {activeTab === 'interland' && (
          <div className="space-y-2.5">
            {INTERLAND_WORLDS.map((world) => {
              const done = completedInterlandIds.includes(world.id);
              return (
                <div
                  key={world.id}
                  className={cn(
                    'rounded-xl border p-3 space-y-2 bg-card',
                    done ? 'border-emerald-500/40' : 'border-border'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-mono uppercase text-muted-foreground">
                        {world.pillar}
                      </p>
                      <p className="text-xs font-bold text-foreground">
                        {world.name}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-[#1d4ed8]">
                      +{world.xpReward} XP
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="h-7 text-[11px] flex-1"
                    >
                      <a
                        href={world.playUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Jogar
                        <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleToggleInterland(world.id)}
                      className={cn(
                        'h-7 text-[11px] flex-1',
                        done
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                      )}
                    >
                      {done ? 'Concluído ✓' : '+1 Andar'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
