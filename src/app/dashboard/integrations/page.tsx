'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
  Chrome,
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HardDrive,
  ListChecks,
  LogOut,
  Sparkles,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  GoogleSignInButton,
  WorkspaceConfirmDialog,
  type WorkspaceConfirmAction,
} from '@/components/google/google-signin-button';
import { useDriveDatabase } from '@/components/google/drive-database-provider';
import useDatabase from '@/hooks/use-database';
import useLocalStorage from '@/hooks/use-local-storage';
import { useToast } from '@/hooks/use-toast';
import {
  DEFAULT_ENABLED_INTEGRATIONS,
  mockClasses,
  mockTimetableLessons,
  mockUsers,
} from '@/lib/data';
import type {
  ClassData,
  EnabledGoogleIntegrations,
  GoogleIntegrationId,
  TimetableLesson,
  User,
} from '@/lib/types';
import {
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
} from '@/lib/google-workspace';
import {
  buildGoogleExtensionManifest,
  createGoogleFormAssessment,
  DRIVE_DB_FILENAME,
  exportRowsToGoogleSheets,
  exportSummaryToGoogleDocs,
  fetchGoogleClassroomCourses,
  syncEventsToGoogleCalendar,
  type ClassroomCourse,
} from '@/lib/google-drive-db';
import {
  buildTimetableDocsText,
  buildTimetableExportRows,
  DAYS_OF_WEEK,
} from '@/lib/timetable-engine';

interface IntegrationCatalogItem {
  id: GoogleIntegrationId;
  name: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  actionLabel: string;
}

const GOOGLE_INTEGRATIONS: IntegrationCatalogItem[] = [
  {
    id: 'drive',
    name: 'Google Drive (Banco de Dados)',
    subtitle: 'Armazenamento gratuito na nuvem',
    description:
      'Salva turmas, alunos, notas, horários e configurações no arquivo codebody-database.json dentro do seu Google Drive, mantendo o sistema 100% gratuito.',
    icon: HardDrive,
    actionLabel: 'Salvar banco no Drive',
  },
  {
    id: 'sheets',
    name: 'Google Planilhas',
    subtitle: 'Tabelas de horários e boletins',
    description:
      'Exporte a grade da Central de Horários e dados de turmas diretamente para planilhas editáveis no Google Planilhas.',
    icon: FileSpreadsheet,
    actionLabel: 'Exportar horários em Planilha',
  },
  {
    id: 'docs',
    name: 'Google Documentos',
    subtitle: 'Relatórios e planos de aula',
    description:
      'Crie documentos formatados com o quadro semanal da escola ou pautas pedagógicas diretamente no Google Docs.',
    icon: FileText,
    actionLabel: 'Gerar horário no Docs',
  },
  {
    id: 'calendar',
    name: 'Google Agenda',
    subtitle: 'Sincronização de aulas e eventos',
    description:
      'Envie as aulas organizadas da semana diretamente para a sua Google Agenda com sala e turma preenchidas.',
    icon: Calendar,
    actionLabel: 'Sincronizar semana na Agenda',
  },
  {
    id: 'classroom',
    name: 'Google Sala de Aula',
    subtitle: 'Consulta de turmas do Classroom',
    description:
      'Liste suas turmas ativas do Google Classroom para acompanhar e organizar sua rotina escolar em um só lugar.',
    icon: GraduationCap,
    actionLabel: 'Listar turmas do Classroom',
  },
  {
    id: 'forms',
    name: 'Google Formulários',
    subtitle: 'Avaliações e enquetes rápidas',
    description:
      'Crie um formulário pronto no Google Forms para aplicar questões diárias, diagnósticos ou pesquisas com alunos.',
    icon: ListChecks,
    actionLabel: 'Criar formulário rápido',
  },
];

export default function IntegrationsPage() {
  const [currentUser] = useLocalStorage<User | null>('currentUser', null);
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [classes] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [lessons] = useDatabase<TimetableLesson[]>(
    'timetableLessons',
    mockTimetableLessons
  );
  const [enabled, setEnabled] = useDatabase<EnabledGoogleIntegrations>(
    'enabledGoogleIntegrations',
    DEFAULT_ENABLED_INTEGRATIONS
  );

  const { toast } = useToast();
  const {
    googleEmail,
    hasToken,
    authLoading,
    driveFile,
    summary,
    diff,
    openDialog: openDriveDialog,
    connectGoogleDrive,
    disconnectGoogleDrive,
    requestSaveToDrive,
    requestLoadFromDrive,
  } = useDriveDatabase();

  const [classroomCourses, setClassroomCourses] = React.useState<
    ClassroomCourse[]
  >([]);
  const [loadingClassroom, setLoadingClassroom] = React.useState(false);

  const [confirmAction, setConfirmAction] =
    React.useState<WorkspaceConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = React.useState(false);

  const handleDisconnectGoogle = async () => {
    await disconnectGoogleDrive();
    setClassroomCourses([]);
  };

  const ensureToken = async (): Promise<string | null> => {
    const existing = await getWorkspaceAccessToken();
    if (existing) return existing;
    const result = await signInWithGoogleWorkspace();
    return result.accessToken;
  };

  const toggleIntegration = (id: GoogleIntegrationId, value: boolean) => {
    setEnabled((prev) => ({ ...prev, [id]: value }));
    const item = GOOGLE_INTEGRATIONS.find((i) => i.id === id);
    toast({
      title: value ? `${item?.name} ativado` : `${item?.name} desativado`,
      description: value
        ? 'A integração agora aparece disponível nas ferramentas do professor.'
        : 'A integração foi ocultada das suas ações rápidas.',
    });
  };

  const teachers = React.useMemo(
    () => users.filter((u) => u.role === 'teacher'),
    [users]
  );

  const schoolName = currentUser?.schoolName || 'Minha Escola';

  const handleRunIntegrationAction = async (id: GoogleIntegrationId) => {
    if (id === 'drive') {
      if (hasToken) {
        requestSaveToDrive();
      } else {
        openDriveDialog();
      }
      return;
    }

    if (id === 'sheets') {
      setConfirmAction({
        title: 'Exportar horários para o Google Planilhas?',
        description:
          'Uma nova planilha será criada na sua conta do Google com a grade semanal completa.',
        affectedSummary: `${lessons.length} aula(s) de ${schoolName} serão enviadas para o Google Planilhas.`,
        confirmLabel: 'Criar Planilha',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            const token = await ensureToken();
            if (!token) return;
            const rows = buildTimetableExportRows(lessons, teachers, classes);
            await exportRowsToGoogleSheets(
              token,
              `Codebody - Horários (${schoolName})`,
              'Horários',
              [
                ['Dia', 'Horário', 'Professor', 'Turma', 'Disciplina', 'Sala'],
                ...rows.map((r) => [
                  r.day,
                  r.timeRange,
                  r.teacher,
                  r.className,
                  r.subject,
                  r.room,
                ]),
              ]
            );
            toast({
              title: 'Planilha criada no Google Planilhas',
              description:
                'Confira o novo arquivo diretamente no seu Google Drive.',
            });
            setConfirmAction(null);
          } catch (err: unknown) {
            toast({
              title: 'Erro no Google Planilhas',
              description:
                err instanceof Error ? err.message : 'Verifique a conexão.',
              variant: 'destructive',
            });
          } finally {
            setConfirmBusy(false);
          }
        },
      });
      return;
    }

    if (id === 'docs') {
      setConfirmAction({
        title: 'Gerar documento da grade no Google Docs?',
        description:
          'Um novo documento será criado no seu Google Drive com os horários organizados por dia da semana.',
        affectedSummary: `Documento: "Grade de Horários — ${schoolName}"`,
        confirmLabel: 'Criar Google Doc',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            const token = await ensureToken();
            if (!token) return;
            const text = buildTimetableDocsText(
              lessons,
              teachers,
              classes,
              schoolName
            );
            await exportSummaryToGoogleDocs(
              token,
              `Grade de Horários — ${schoolName}`,
              text
            );
            toast({
              title: 'Documento criado no Google Docs',
              description: 'O documento foi salvo no seu Google Drive.',
            });
            setConfirmAction(null);
          } catch (err: unknown) {
            toast({
              title: 'Erro no Google Docs',
              description:
                err instanceof Error ? err.message : 'Verifique a conexão.',
              variant: 'destructive',
            });
          } finally {
            setConfirmBusy(false);
          }
        },
      });
      return;
    }

    if (id === 'calendar') {
      setConfirmAction({
        title: 'Sincronizar aulas na Google Agenda?',
        description:
          'Os horários cadastrados na Central de Horários serão adicionados como eventos na sua agenda principal do Google.',
        affectedSummary: `Até ${Math.min(lessons.length, 10)} aula(s) da semana serão adicionadas à Google Agenda.`,
        confirmLabel: 'Adicionar à Agenda',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            const token = await ensureToken();
            if (!token) return;
            const classMap = new Map(classes.map((c) => [c.id, c.name]));
            const now = new Date();
            const monday = new Date(now);
            const dayIdx = (now.getDay() + 6) % 7;
            monday.setDate(now.getDate() - dayIdx);

            const events = lessons.slice(0, 10).map((l) => {
              const offset =
                DAYS_OF_WEEK.find((d) => d.key === l.day)
                  ?.dayOffsetFromMonday ?? 0;
              const eventDate = new Date(monday);
              eventDate.setDate(monday.getDate() + offset);
              const datePart = eventDate.toISOString().slice(0, 10);
              return {
                summary: `${l.subject} · ${classMap.get(l.classId) || 'Turma'}`,
                location: l.room,
                description: `Organizado pelo Codebody (${schoolName})`,
                startIso: `${datePart}T${l.startTime}:00-03:00`,
                endIso: `${datePart}T${l.endTime}:00-03:00`,
              };
            });

            const { createdCount } = await syncEventsToGoogleCalendar(
              token,
              events
            );
            toast({
              title: 'Aulas sincronizadas na Google Agenda',
              description: `${createdCount} evento(s) criado(s) com sucesso.`,
            });
            setConfirmAction(null);
          } catch (err: unknown) {
            toast({
              title: 'Erro ao sincronizar Google Agenda',
              description:
                err instanceof Error ? err.message : 'Verifique a conexão.',
              variant: 'destructive',
            });
          } finally {
            setConfirmBusy(false);
          }
        },
      });
      return;
    }

    if (id === 'classroom') {
      setLoadingClassroom(true);
      try {
        const token = await ensureToken();
        if (!token) return;
        const courses = await fetchGoogleClassroomCourses(token);
        setClassroomCourses(courses);
        toast({
          title: 'Google Sala de Aula consultado',
          description:
            courses.length > 0
              ? `${courses.length} turma(s) ativa(s) encontrada(s).`
              : 'Nenhuma turma ativa encontrada na conta conectada.',
        });
      } catch (err: unknown) {
        toast({
          title: 'Erro ao consultar Google Sala de Aula',
          description:
            err instanceof Error ? err.message : 'Verifique a conexão.',
          variant: 'destructive',
        });
      } finally {
        setLoadingClassroom(false);
      }
      return;
    }

    if (id === 'forms') {
      setConfirmAction({
        title: 'Criar avaliação no Google Formulários?',
        description:
          'Um novo formulário escolar será criado na sua conta do Google Forms pronto para adicionar perguntas.',
        affectedSummary: `Formulário: "Atividade Avaliativa — ${schoolName}"`,
        confirmLabel: 'Criar Formulário',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            const token = await ensureToken();
            if (!token) return;
            await createGoogleFormAssessment(
              token,
              `Atividade Avaliativa — ${schoolName}`
            );
            toast({
              title: 'Formulário criado no Google Forms',
              description: 'O novo formulário já está disponível no seu Drive.',
            });
            setConfirmAction(null);
          } catch (err: unknown) {
            toast({
              title: 'Erro no Google Formulários',
              description:
                err instanceof Error ? err.message : 'Verifique a conexão.',
              variant: 'destructive',
            });
          } finally {
            setConfirmBusy(false);
          }
        },
      });
    }
  };

  const handleDownloadExtensionManifest = () => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://codebody.app';
    const manifest = buildGoogleExtensionManifest(origin);
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'manifest.json';
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: 'Manifesto da extensão baixado',
      description:
        'Carregue a pasta em chrome://extensions (Modo desenvolvedor) para abrir o Codebody ao lado do Google Drive.',
    });
  };

  const activeCount = Object.values(enabled).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-8">
      <header className="border-b border-border pb-6 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          Operacional · Ecossistema Google Gratuito
        </p>
        <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Google Workspace & Integrações
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Mantenha o banco de dados do Codebody gratuitamente no seu Google Drive
          e escolha quais ferramentas do Google cada professor deseja ativar no dia
          a dia.
        </p>
      </header>

      {/* Primary Cloud Database Panel: Google Drive */}
      <section
        aria-label="Banco de dados gratuito no Google Drive"
        className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-accent">
              <Cloud className="h-4 w-4" />
              <span>Banco de Dados dos Usuários no Google Drive</span>
              <span className="text-muted-foreground font-mono font-normal">
                · {summary.totalRecords} registros ({summary.populatedCollections}{' '}
                coleções)
              </span>
            </div>
            <h2 className="font-headline text-xl font-bold text-foreground">
              {hasToken
                ? `Conectado: ${googleEmail || 'Conta Google ativa'}`
                : 'Conecte sua conta Google para salvar o banco no Drive'}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Seus dados ficam armazenados no arquivo{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                {DRIVE_DB_FILENAME}
              </code>{' '}
              no seu próprio Google Drive, cobrindo usuários, turmas, notas,
              horários, metas e progresso do Prédio 3D &amp; Interland.{' '}
              {driveFile?.modifiedTime && (
                <span className="font-medium text-foreground">
                  Última sincronização:{' '}
                  {new Date(driveFile.modifiedTime).toLocaleString('pt-BR')}.
                </span>
              )}
            </p>
            {diff.hasChanges && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                Alterações pendentes em: {diff.changedLabels.join(', ')}.
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {!hasToken ? (
              <>
                <GoogleSignInButton
                  onClick={() => void connectGoogleDrive()}
                  loading={authLoading}
                  label="Conectar com o Google"
                  className="sm:w-auto px-5"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={openDriveDialog}
                  className="h-11 gap-2 text-xs"
                >
                  <HardDrive className="h-4 w-4" />
                  <span>Ver coleções</span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  onClick={requestSaveToDrive}
                  className="h-10 bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-xs font-semibold"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>Salvar banco no Drive</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={requestLoadFromDrive}
                  className="h-10 gap-2 text-xs"
                >
                  <CloudDownload className="h-4 w-4" />
                  <span>Carregar do Drive</span>
                </Button>
                {driveFile?.webViewLink && (
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    className="h-10 w-10"
                  >
                    <a
                      href={driveFile.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir codebody-database.json no Google Drive"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleDisconnectGoogle}
                  aria-label="Desconectar conta Google"
                  className="h-10 w-10 text-muted-foreground hover:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Teacher-Selectable Google Tools Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-lg font-bold text-foreground">
              Ferramentas Google selecionáveis pelo professor
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ative ou desative cada ferramenta conforme a rotina da sua escola ({activeCount}{' '}
              de {GOOGLE_INTEGRATIONS.length} ativas).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {GOOGLE_INTEGRATIONS.map((tool) => {
            const Icon = tool.icon;
            const isActive = enabled[tool.id];

            return (
              <Card
                key={tool.id}
                className="flex flex-col justify-between transition-colors"
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-10 w-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor={`toggle-${tool.id}`}
                        className="text-xs text-muted-foreground cursor-pointer"
                      >
                        {isActive ? 'Ativa' : 'Inativa'}
                      </Label>
                      <Switch
                        id={`toggle-${tool.id}`}
                        checked={isActive}
                        onCheckedChange={(checked) =>
                          toggleIntegration(tool.id, checked)
                        }
                        aria-label={`Ativar ${tool.name}`}
                      />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">
                      {tool.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {tool.subtitle}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="flex-grow space-y-3">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tool.description}
                  </p>

                  {tool.id === 'classroom' && classroomCourses.length > 0 && (
                    <div className="rounded-lg border border-border bg-muted/40 p-2.5 space-y-1.5">
                      <p className="text-[11px] font-semibold text-foreground">
                        Turmas encontradas ({classroomCourses.length}):
                      </p>
                      <ul className="space-y-1">
                        {classroomCourses.slice(0, 4).map((course) => (
                          <li
                            key={course.id}
                            className="text-xs text-muted-foreground truncate"
                          >
                            • {course.name}
                            {course.section ? ` (${course.section})` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>

                <CardFooter>
                  <Button
                    type="button"
                    variant={isActive ? 'outline' : 'ghost'}
                    disabled={!isActive || (tool.id === 'classroom' && loadingClassroom)}
                    onClick={() => void handleRunIntegrationAction(tool.id)}
                    className="w-full h-9 text-xs"
                  >
                    {tool.id === 'classroom' && loadingClassroom
                      ? 'Consultando Classroom...'
                      : tool.actionLabel}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Bottom Duo: Gemini AI Connected + Chrome/Google Workspace Extension */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="flex flex-col justify-between">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Sem chave de API
              </span>
            </div>
            <CardTitle className="text-lg font-bold">
              Gemini Direto &amp; Plugin Google Antigravity
            </CardTitle>
            <CardDescription>
              Integre o Codebody diretamente na sua própria conta Gemini ou como
              plugin oficial no Google Antigravity — 100% gratuito.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
            <p>Modos gratuitos sem API disponíveis:</p>
            <ul className="space-y-1 text-foreground">
              <li>• Extensão Chrome direta dentro do gemini.google.com</li>
              <li>• Criador de Gem personalizado da escola + @Google Drive</li>
              <li>• Importador de respostas do Gemini direto para as turmas</li>
              <li>• Plugin Google Antigravity (.ZIP com Skills + MCP local)</li>
            </ul>
          </CardContent>
          <CardFooter>
            <Button
              asChild
              className="w-full h-9 text-xs bg-accent text-accent-foreground hover:bg-accent/90 gap-2"
            >
              <Link href="/dashboard/gemini">
                <Sparkles className="h-4 w-4" />
                <span>Abrir Gemini &amp; Plugin Antigravity</span>
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-lg bg-muted text-foreground flex items-center justify-center">
                <Chrome className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                Extensão Chrome · Side Panel
              </span>
            </div>
            <CardTitle className="text-lg font-bold">
              Extensão Google para Professores e Escolas
            </CardTitle>
            <CardDescription>
              Use o Codebody diretamente na barra lateral do navegador dentro do
              Google Drive, Planilhas e Sala de Aula.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            Gere o pacote completo <code className="font-mono text-foreground">.ZIP</code>{' '}
            (Manifest V3 com Painel Lateral, Popup, ícones e botão rápido no
            Google Drive e Classroom) pronto para instalar no Chrome ou em
            Chromebooks escolares.
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-2">
            <Button
              asChild
              className="w-full h-9 text-xs bg-[#1d4ed8] text-white hover:bg-[#1e40af] gap-2"
            >
              <Link href="/dashboard/extension">
                <Chrome className="h-4 w-4" />
                <span>Abrir Central da Extensão (.ZIP)</span>
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </section>

      <WorkspaceConfirmDialog
        action={confirmAction}
        onClose={() => setConfirmAction(null)}
        busy={confirmBusy}
      />
    </div>
  );
}
