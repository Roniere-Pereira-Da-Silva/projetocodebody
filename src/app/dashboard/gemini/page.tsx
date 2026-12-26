'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarRange,
  Check,
  Chrome,
  ClipboardList,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  HardDrive,
  Lightbulb,
  Sparkles,
  Upload,
  Wand2,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  WorkspaceConfirmDialog,
  type WorkspaceConfirmAction,
} from '@/components/google/google-signin-button';
import { AntigravityPluginPanel } from '@/components/gemini/antigravity-plugin-panel';
import { DirectApiChatPanel } from '@/components/gemini/direct-api-chat-panel';
import useLocalStorage from '@/hooks/use-local-storage';
import useDatabase from '@/hooks/use-database';
import { useToast } from '@/hooks/use-toast';
import {
  DEFAULT_ENABLED_INTEGRATIONS,
  mockClasses,
  mockTimetableLessons,
  mockUsers,
} from '@/lib/data';
import type {
  ClassContent,
  ClassData,
  EnabledGoogleIntegrations,
  TimetableLesson,
  User,
} from '@/lib/types';
import {
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
} from '@/lib/google-workspace';
import { exportSummaryToGoogleDocs } from '@/lib/google-drive-db';
import {
  buildCodebodyGemInstructions,
  buildEnrichedGeminiPrompt,
  buildSchoolContextMarkdown,
  GEMINI_DIRECT_TEMPLATES,
  GEMINI_GEMS_URL,
  GEMINI_WEB_URL,
  importGeminiReplyIntoClass,
} from '@/lib/gemini-bridge';
import { cn } from '@/lib/utils';

type HubMode = 'hybrid' | 'gemini-web' | 'gem' | 'drive' | 'antigravity';

const TEMPLATE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'lesson-plan': BookOpen,
  'exam-rubric': ClipboardList,
  'timetable-audit': CalendarRange,
  'student-engagement': Lightbulb,
  'antigravity-customize': Wand2,
};

export default function GeminiIntegrationHubPage() {
  const [currentUser] = useLocalStorage<User | null>('currentUser', null);
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [classes, setClasses] = useLocalStorage<ClassData[]>(
    'classes',
    mockClasses
  );
  const [lessons] = useDatabase<TimetableLesson[]>(
    'timetableLessons',
    mockTimetableLessons
  );
  const [enabledIntegrations] = useDatabase<EnabledGoogleIntegrations>(
    'enabledGoogleIntegrations',
    DEFAULT_ENABLED_INTEGRATIONS
  );

  const { toast } = useToast();

  const [mode, setMode] = React.useState<HubMode>('hybrid');
  const [prompt, setPrompt] = React.useState<string>(
    GEMINI_DIRECT_TEMPLATES[0].prompt
  );
  const [includeSchoolContext, setIncludeSchoolContext] = React.useState(true);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  // Import reply from user's own Gemini back into Codebody
  const [importClassId, setImportClassId] = React.useState<string>('');
  const [importSubject, setImportSubject] = React.useState<string>('');
  const [importType, setImportType] =
    React.useState<ClassContent['type']>('Event');
  const [importTitle, setImportTitle] = React.useState<string>('');
  const [importReplyText, setImportReplyText] = React.useState<string>('');
  const [lastImportedInfo, setLastImportedInfo] = React.useState<{
    classId: string;
    className: string;
    title: string;
  } | null>(null);

  const [confirmAction, setConfirmAction] =
    React.useState<WorkspaceConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = React.useState(false);

  const scopedTeachers = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.accountType === 'individual') return [currentUser];
    return users.filter(
      (u) => u.role === 'teacher' && u.schoolId === currentUser.schoolId
    );
  }, [users, currentUser]);

  const scopedClasses = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.accountType === 'individual') {
      return classes.filter((c) => c.teacherId === currentUser.id);
    }
    return classes.filter((c) => c.schoolId === currentUser.schoolId);
  }, [classes, currentUser]);

  const schoolName =
    currentUser?.schoolName ||
    scopedClasses[0]?.schoolName ||
    'Escola Estadual Genkit';

  React.useEffect(() => {
    if (!importClassId && scopedClasses.length > 0) {
      setImportClassId(scopedClasses[0].id);
      setImportSubject(scopedClasses[0].subjects?.[0] || 'Disciplina Geral');
    }
  }, [importClassId, scopedClasses]);

  const selectedImportClass = React.useMemo(
    () => scopedClasses.find((c) => c.id === importClassId) ?? null,
    [scopedClasses, importClassId]
  );

  React.useEffect(() => {
    if (selectedImportClass) {
      const subjects = selectedImportClass.subjects || [];
      if (subjects.length > 0 && !subjects.includes(importSubject)) {
        setImportSubject(subjects[0]);
      }
    }
  }, [selectedImportClass, importSubject]);

  const contextInput = React.useMemo(
    () => ({
      schoolName,
      userName: currentUser?.name || 'Docente',
      userRole: currentUser?.role || 'teacher',
      teachers: scopedTeachers,
      classes: scopedClasses,
      lessons,
    }),
    [schoolName, currentUser, scopedTeachers, scopedClasses, lessons]
  );

  const contextMarkdown = React.useMemo(
    () => buildSchoolContextMarkdown(contextInput),
    [contextInput]
  );

  const enrichedPrompt = React.useMemo(
    () => buildEnrichedGeminiPrompt(prompt, contextInput, includeSchoolContext),
    [prompt, contextInput, includeSchoolContext]
  );

  const gemSpec = React.useMemo(
    () =>
      buildCodebodyGemInstructions(
        schoolName,
        currentUser?.role || 'teacher'
      ),
    [schoolName, currentUser?.role]
  );

  const handleCopy = async (key: string, text: string, hint?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      toast({
        title: 'Copiado para a área de transferência',
        description: hint || 'Agora basta colar diretamente no seu Gemini.',
      });
    } catch {
      toast({
        title: 'Não foi possível copiar automaticamente',
        variant: 'destructive',
      });
    }
  };

  const handleDownloadContextMarkdown = () => {
    const blob = new Blob([contextMarkdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'codebody-contexto-escolar.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: 'Arquivo de contexto baixado (.MD)',
      description:
        'Anexe este arquivo no seu Gem ou no seu Google Drive para usar com @Google Drive no Gemini.',
    });
  };

  const saveContentDirectToClass = React.useCallback(
    (payload: {
      classId: string;
      subject: string;
      title?: string;
      content: string;
      type: ClassContent['type'];
    }): boolean => {
      if (!payload.classId) {
        toast({
          title: 'Selecione uma turma de destino',
          variant: 'destructive',
        });
        return false;
      }
      if (!payload.content.trim()) {
        toast({
          title: 'Conteúdo vazio não pode ser salvo',
          variant: 'destructive',
        });
        return false;
      }

      const result = importGeminiReplyIntoClass(classes, {
        classId: payload.classId,
        subject: payload.subject,
        title: payload.title,
        replyText: payload.content,
        type: payload.type,
      });

      if (!result.createdContent) {
        toast({
          title: 'Não foi possível salvar o conteúdo na turma',
          variant: 'destructive',
        });
        return false;
      }

      const targetClass = classes.find((c) => c.id === payload.classId);
      setClasses(result.classes);
      setLastImportedInfo({
        classId: payload.classId,
        className: targetClass?.name || 'Turma',
        title: result.createdContent.title,
      });

      toast({
        title: 'Conteúdo salvo na turma',
        description: `"${result.createdContent.title}" foi adicionado em ${targetClass?.name || 'Turma'}.`,
      });
      return true;
    },
    [classes, setClasses, toast]
  );

  const handleImportReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importReplyText.trim()) {
      toast({
        title: 'Cole a resposta gerada pelo seu Gemini',
        variant: 'destructive',
      });
      return;
    }

    const ok = saveContentDirectToClass({
      classId: importClassId,
      subject: importSubject,
      title: importTitle,
      content: importReplyText,
      type: importType,
    });

    if (ok) {
      setImportTitle('');
      setImportReplyText('');
    }
  };

  const requestExportContextToDocs = () => {
    setConfirmAction({
      title: 'Publicar contexto escolar no Google Docs?',
      description:
        'Criará o documento "Codebody — Contexto Escolar para Gemini" no seu Google Drive para você chamar via @Google Drive dentro do seu Gemini sem usar API.',
      confirmLabel: 'Publicar no Google Docs',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          let token = await getWorkspaceAccessToken();
          if (!token) {
            const auth = await signInWithGoogleWorkspace();
            token = auth.accessToken;
          }
          const doc = await exportSummaryToGoogleDocs(
            token,
            `Codebody — Contexto Escolar (${schoolName})`,
            contextMarkdown
          );
          toast({
            title: 'Contexto publicado no Google Docs',
            description: `Abra seu Gemini e digite @Google Drive para consultar "${doc.documentId}".`,
          });
          setConfirmAction(null);
        } catch (error) {
          toast({
            title: 'Não foi possível publicar no Google Docs',
            description:
              error instanceof Error
                ? error.message
                : 'Conecte sua conta Google em Integrações e tente novamente.',
            variant: 'destructive',
          });
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Modo Híbrido: API Direta + Caixa de Entrada + Extensão Chrome</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{scopedClasses.length} turmas</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{scopedTeachers.length} docentes</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lessons.length} aulas na grade</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Gemini &amp; Google Antigravity
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Receba respostas do Gemini diretamente no sistema pela API integrada ou envie com 1
            clique a partir do seu próprio <code className="font-mono">gemini.google.com</code>{' '}
            usando a Extensão Chrome, Gem da escola ou Plugin Google Antigravity.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-2 whitespace-nowrap">
            <Link href="/dashboard/extension">
              <Chrome className="h-4 w-4" />
              Extensão Chrome
            </Link>
          </Button>
          <Button asChild size="sm" className="gap-2 whitespace-nowrap">
            <a
              href={GEMINI_WEB_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Sparkles className="h-4 w-4" />
              Abrir meu Gemini
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Modos de integração com IA"
        className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/40 p-1"
      >
        {[
          { id: 'hybrid' as const, label: 'API Direta & Caixa de Entrada', icon: Zap },
          { id: 'gemini-web' as const, label: 'Gemini Web & Extensão', icon: Sparkles },
          { id: 'gem' as const, label: 'Gem da Escola', icon: Wand2 },
          { id: 'drive' as const, label: 'Contexto no @Drive', icon: HardDrive },
          { id: 'antigravity' as const, label: 'Plugin Google Antigravity', icon: Cpu },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap',
                active
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0: HYBRID DIRECT API + AUTO RECEIVE INBOX */}
      {mode === 'hybrid' && (
        <DirectApiChatPanel
          schoolName={schoolName}
          teachers={scopedTeachers}
          classes={scopedClasses}
          timetableLessonCount={lessons.length}
          selectedClassId={importClassId}
          onChangeClassId={setImportClassId}
          selectedSubject={importSubject}
          onChangeSubject={setImportSubject}
          onSaveToClass={saveContentDirectToClass}
          onSwitchToGeminiWeb={() => setMode('gemini-web')}
        />
      )}

      {/* TAB 1: GEMINI WEB & EXTENSION BRIDGE */}
      {mode === 'gemini-web' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Prompt Builder with Live School Context */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    1. Enviar contexto da escola para o seu Gemini
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Escolha um roteiro pronto ou escreva sua solicitação. O Codebody anexa suas
                    turmas e horários automaticamente.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="include-school-context"
                    checked={includeSchoolContext}
                    onCheckedChange={setIncludeSchoolContext}
                  />
                  <Label
                    htmlFor="include-school-context"
                    className="text-xs font-medium cursor-pointer"
                  >
                    Anexar dados da escola
                  </Label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {GEMINI_DIRECT_TEMPLATES.map((tpl) => {
                  const Icon = TEMPLATE_ICONS[tpl.id] || Sparkles;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setPrompt(tpl.prompt)}
                      className={cn(
                        'flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors',
                        prompt === tpl.prompt
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/40'
                      )}
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {tpl.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {tpl.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gemini-direct-prompt" className="text-xs">
                  Sua solicitação para o Gemini
                </Label>
                <Textarea
                  id="gemini-direct-prompt"
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ex.: Monte um plano de aula prático sobre robótica para a turma do 9º Ano..."
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">
                    Pacote pronto que será colado no seu Gemini
                  </Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {enrichedPrompt.length} caracteres
                  </span>
                </div>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-muted/25 p-3 font-mono text-xs text-foreground whitespace-pre-wrap">
                  {enrichedPrompt}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'prompt-completo',
                      enrichedPrompt,
                      'Cole no chat do gemini.google.com (Ctrl+V) ou use a Extensão Chrome do Codebody.'
                    )
                  }
                  className="gap-2 whitespace-nowrap"
                >
                  {copiedKey === 'prompt-completo' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  Copiar prompt com contexto
                </Button>

                <Button
                  asChild
                  variant="outline"
                  className="gap-2 whitespace-nowrap"
                >
                  <a
                    href={GEMINI_WEB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir gemini.google.com
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  Use o Codebody dentro da própria aba do Gemini
                </p>
                <p className="text-xs text-muted-foreground">
                  A Extensão Chrome do Codebody agora inclui suporte nativo para{' '}
                  <code className="font-mono">gemini.google.com</code> com painel lateral e envio direto.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="shrink-0 gap-2 whitespace-nowrap"
              >
                <Link href="/dashboard/extension">
                  <Chrome className="h-4 w-4" />
                  Configurar Extensão
                </Link>
              </Button>
            </div>
          </div>

          {/* Right: Import Gemini Reply back into Codebody */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleImportReply}
              className="rounded-xl border border-border bg-card p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  2. Importar resposta do Gemini para o Codebody
                </h2>
                <p className="text-xs text-muted-foreground">
                  Copiou um plano de aula ou atividade do seu Gemini? Cole aqui para salvar
                  diretamente na agenda da turma (e sincronizar no Google Drive).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="import-class-select" className="text-xs">
                    Turma de destino
                  </Label>
                  <Select value={importClassId} onValueChange={setImportClassId}>
                    <SelectTrigger id="import-class-select">
                      <SelectValue placeholder="Selecione uma turma..." />
                    </SelectTrigger>
                    <SelectContent>
                      {scopedClasses.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="import-type-select" className="text-xs">
                    Tipo de registro
                  </Label>
                  <Select
                    value={importType}
                    onValueChange={(v) =>
                      setImportType(v as ClassContent['type'])
                    }
                  >
                    <SelectTrigger id="import-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Event">Plano de Aula</SelectItem>
                      <SelectItem value="Atividade">Atividade (5 pts)</SelectItem>
                      <SelectItem value="Text">Material / Leitura</SelectItem>
                      <SelectItem value="Atividade de Programação">
                        Prática / Laboratório
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="import-subject-select" className="text-xs">
                    Disciplina
                  </Label>
                  <Select value={importSubject} onValueChange={setImportSubject}>
                    <SelectTrigger id="import-subject-select">
                      <SelectValue placeholder="Disciplina" />
                    </SelectTrigger>
                    <SelectContent>
                      {(selectedImportClass?.subjects?.length
                        ? selectedImportClass.subjects
                        : ['Disciplina Geral']
                      ).map((sub) => (
                        <SelectItem key={sub} value={sub}>
                          {sub}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="import-title" className="text-xs">
                    Título (opcional — se vazio, usa a 1ª linha)
                  </Label>
                  <Input
                    id="import-title"
                    value={importTitle}
                    onChange={(e) => setImportTitle(e.target.value)}
                    placeholder="Ex.: Introdução à Lógica com Arduino"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="import-reply-text" className="text-xs">
                  Resposta copiada do seu Gemini
                </Label>
                <Textarea
                  id="import-reply-text"
                  rows={7}
                  value={importReplyText}
                  onChange={(e) => setImportReplyText(e.target.value)}
                  placeholder="Cole aqui o plano de aula, exercício ou roteiro gerado no seu Gemini..."
                />
              </div>

              <Button type="submit" className="w-full gap-2">
                <Upload className="h-4 w-4" />
                Salvar na turma selecionada
              </Button>

              {lastImportedInfo && (
                <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">
                      Salvo: {lastImportedInfo.title}
                    </p>
                    <p className="text-muted-foreground">
                      Adicionado em {lastImportedInfo.className}
                    </p>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs shrink-0"
                  >
                    <Link href={`/dashboard/classes/${lastImportedInfo.classId}`}>
                      Abrir turma
                    </Link>
                  </Button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM GEM CREATOR */}
      {mode === 'gem' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-border bg-card p-5 space-y-5 lg:col-span-7">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                Crie seu Gem exclusivo do Codebody no Gemini
              </h2>
              <p className="text-xs text-muted-foreground">
                Os Gems permitem salvar um assistente fixo dentro da sua própria conta Gemini com
                as regras e os dados da escola — totalmente gratuito e sem chave de API.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Nome sugerido do Gem</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() => handleCopy('gem-name', gemSpec.gemName)}
                >
                  {copiedKey === 'gem-name' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copiar nome
                </Button>
              </div>
              <div className="rounded-lg border border-border bg-muted/25 px-3 py-2 text-sm font-medium text-foreground">
                {gemSpec.gemName}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  Instruções do Gem (cole no campo &ldquo;Instruções&rdquo;)
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() =>
                    handleCopy('gem-instructions', gemSpec.instructions)
                  }
                >
                  {copiedKey === 'gem-instructions' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copiar instruções
                </Button>
              </div>
              <div className="rounded-lg border border-border bg-muted/25 p-3 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                {gemSpec.instructions}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadContextMarkdown}
                className="gap-2 whitespace-nowrap"
              >
                <FileDown className="h-4 w-4" />
                Baixar base da escola (.MD)
              </Button>
              <Button asChild className="gap-2 whitespace-nowrap">
                <a
                  href={GEMINI_GEMS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir Criador de Gems
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4 lg:col-span-5">
            <h3 className="text-sm font-semibold text-foreground">
              Passo a passo (leva 1 minuto)
            </h3>
            <ol className="space-y-3 text-sm">
              <li className="space-y-0.5">
                <p className="font-medium text-foreground">
                  01. Baixe a base de conhecimento (.MD)
                </p>
                <p className="text-xs text-muted-foreground">
                  O arquivo <code className="font-mono">codebody-contexto-escolar.md</code> reúne
                  suas turmas, professores e grade semanal atualizada.
                </p>
              </li>
              <li className="space-y-0.5">
                <p className="font-medium text-foreground">
                  02. Cole o nome e as instruções no Gemini
                </p>
                <p className="text-xs text-muted-foreground">
                  Em <strong>Gerenciador de Gems &gt; Novo Gem</strong>, cole o título e as
                  instruções copiadas ao lado.
                </p>
              </li>
              <li className="space-y-0.5">
                <p className="font-medium text-foreground">
                  03. Anexe o arquivo ou conecte o Google Drive
                </p>
                <p className="text-xs text-muted-foreground">
                  Na seção <strong>Conhecimento</strong> do Gem, envie o arquivo .MD ou selecione
                  direto do seu Google Drive. Pronto — seu assistente escolar fica fixo no seu Gemini!
                </p>
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* TAB 3: @GOOGLE DRIVE NATIVE BRIDGE */}
      {mode === 'drive' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Integração nativa via @Google Drive no Gemini
                </h2>
                <p className="text-xs text-muted-foreground">
                  O Gemini já possui conexão oficial com o seu Google Drive. Publique o resumo da
                  escola no seu Drive e consulte falando{' '}
                  <code className="font-mono">@Google Drive</code> direto no chat.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => handleCopy('context-md', contextMarkdown)}
              >
                {copiedKey === 'context-md' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copiar texto
              </Button>
            </div>

            <div className="max-h-[360px] overflow-y-auto rounded-lg border border-border bg-muted/25 p-4 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
              {contextMarkdown}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={requestExportContextToDocs}
                className="gap-2 whitespace-nowrap"
              >
                <FileText className="h-4 w-4" />
                Publicar resumo no Google Docs
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadContextMarkdown}
                className="gap-2 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                Baixar .MD local
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4 lg:col-span-5">
            <h3 className="text-sm font-semibold text-foreground">
              Exemplos de comandos no seu Gemini
            </h3>
            <p className="text-xs text-muted-foreground">
              Depois de publicar o resumo no Google Docs ou salvar seu banco em{' '}
              <code className="font-mono">codebody-database.json</code> no Drive, digite no seu Gemini:
            </p>
            <div className="space-y-2.5">
              {[
                '@Google Drive Leia meu arquivo "Codebody — Contexto Escolar" e monte um plano de aula de 50 minutos para a primeira turma listada.',
                '@Google Drive Verifique o documento "Codebody — Contexto Escolar" e sugira melhorias na distribuição de aulas da semana.',
                '@Google Drive Com base no "Codebody — Contexto Escolar", escreva uma pauta de reunião pedagógica com foco em frequência e engajamento.',
              ].map((example, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-border bg-muted/20 p-3 space-y-2"
                >
                  <p className="text-xs text-foreground">{example}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 px-2 text-xs"
                    onClick={() => handleCopy(`drive-example-${idx}`, example)}
                  >
                    {copiedKey === `drive-example-${idx}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copiar comando
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GOOGLE ANTIGRAVITY PLUGIN */}
      {mode === 'antigravity' && (
        <AntigravityPluginPanel
          schoolName={schoolName}
          authorName={currentUser?.name || 'Coordenação Pedagógica'}
          users={users}
          classes={scopedClasses}
          lessons={lessons}
        />
      )}

      <WorkspaceConfirmDialog
        action={confirmAction}
        busy={confirmBusy}
        onClose={() => setConfirmAction(null)}
      />
    </div>
  );
}
