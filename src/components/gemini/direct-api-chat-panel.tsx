'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Check,
  Chrome,
  ClipboardCheck,
  Copy,
  Inbox,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { GeminiInboxItem, GeminiInboxSource } from '@/lib/gemini-inbox';
import type { ClassContent, ClassData, User } from '@/lib/types';

interface DirectChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  savedAs?: string;
}

interface DirectApiChatPanelProps {
  schoolName: string;
  teachers: User[];
  classes: ClassData[];
  timetableLessonCount: number;
  selectedClassId: string;
  onChangeClassId: (classId: string) => void;
  selectedSubject: string;
  onChangeSubject: (subject: string) => void;
  onSaveToClass: (payload: {
    classId: string;
    subject: string;
    title?: string;
    content: string;
    type: ClassContent['type'];
  }) => boolean;
  onSwitchToGeminiWeb: () => void;
}

const SOURCE_LABELS: Record<GeminiInboxSource, string> = {
  'chrome-extension': 'Extensão Chrome',
  'antigravity-plugin': 'Google Antigravity',
  'direct-api': 'API Direta',
  webhook: 'Webhook / API',
};

const QUICK_PROMPTS = [
  {
    id: 'lesson-plan',
    label: 'Plano de aula 50 min',
    prompt:
      'Monte um plano de aula de 50 minutos alinhado à BNCC com objetivo, desenvolvimento prático em etapas e avaliação rápida.',
  },
  {
    id: 'activity',
    label: 'Atividade com gabarito',
    prompt:
      'Crie uma atividade avaliativa de 5 questões contextualizadas com gabarito comentado para aplicar nesta turma.',
  },
  {
    id: 'engagement',
    label: 'Dinâmica de revisão',
    prompt:
      'Sugira uma dinâmica de revisão em equipe de 20 minutos para reforçar os conteúdos da semana e engajar alunos com dificuldades.',
  },
];

export function DirectApiChatPanel({
  schoolName,
  teachers,
  classes,
  timetableLessonCount,
  selectedClassId,
  onChangeClassId,
  selectedSubject,
  onChangeSubject,
  onSaveToClass,
  onSwitchToGeminiWeb,
}: DirectApiChatPanelProps) {
  const { toast } = useToast();

  // Direct API chat state
  const [messages, setMessages] = React.useState<DirectChatMessage[]>([]);
  const [promptInput, setPromptInput] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Automatic Receive Inbox state
  const [inboxItems, setInboxItems] = React.useState<GeminiInboxItem[]>([]);
  const [loadingInbox, setLoadingInbox] = React.useState(false);
  const [testingPush, setTestingPush] = React.useState(false);
  const [appOrigin, setAppOrigin] = React.useState('https://seu-codebody.run.app');

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setAppOrigin(window.location.origin);
    }
  }, []);

  const selectedClass = React.useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  const availableSubjects = React.useMemo(() => {
    const subs = selectedClass?.subjects || [];
    return subs.length > 0 ? subs : ['Disciplina Geral'];
  }, [selectedClass]);

  const inboxEndpointUrl = `${appOrigin}/api/gemini/inbox/`;

  const fetchInbox = React.useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingInbox(true);
    try {
      const res = await fetch('/api/gemini/inbox/', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.items)) {
        setInboxItems(data.items);
      }
    } catch {
      // Transient polling errors are ignored silently until next tick
    } finally {
      if (showSpinner) setLoadingInbox(false);
    }
  }, []);

  React.useEffect(() => {
    fetchInbox(true);
    const interval = window.setInterval(() => {
      fetchInbox(false);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [fetchInbox]);

  const handleCopyText = async (key: string, text: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1800);
      toast({
        title: label || 'Copiado para a área de transferência',
      });
    } catch {
      toast({
        title: 'Não foi possível copiar automaticamente',
        variant: 'destructive',
      });
    }
  };

  const handleSendDirectPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promptInput.trim();
    if (!clean || sending) return;

    setApiError(null);
    const userMessage: DirectChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextHistory = messages.slice(-10).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMessage]);
    setPromptInput('');
    setSending(true);

    try {
      const res = await fetch('/api/gemini/assistant/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: clean,
          history: nextHistory,
          schoolContext: {
            schoolName,
            teachers: teachers.slice(0, 40).map((t) => ({
              name: t.name,
              discipline: t.discipline,
            })),
            classes: classes.slice(0, 40).map((c) => ({
              name: c.name,
              subjects: c.subjects || [],
              studentCount: c.studentIds?.length ?? 0,
            })),
            timetableLessonCount,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setApiError(
          data.error ||
            'Não foi possível receber resposta direta da API do Gemini no momento.'
        );
        return;
      }

      const replyText = String(data.reply || '').trim();
      if (!replyText) {
        setApiError('O Gemini retornou uma resposta vazia. Tente reformular o pedido.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: replyText,
        },
      ]);
    } catch {
      setApiError(
        'Falha de conexão com a API do servidor. Você pode tentar novamente ou usar seu Gemini Web sem API.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSaveReplyMessage = (
    message: DirectChatMessage,
    type: ClassContent['type'],
    label: string
  ) => {
    if (!selectedClassId) {
      toast({
        title: 'Selecione uma turma de destino no topo',
        variant: 'destructive',
      });
      return;
    }

    const ok = onSaveToClass({
      classId: selectedClassId,
      subject: selectedSubject || availableSubjects[0],
      content: message.text,
      type,
    });

    if (ok) {
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? { ...m, savedAs: label } : m))
      );
    }
  };

  const handleTestInboxPush = async () => {
    setTestingPush(true);
    try {
      const res = await fetch('/api/gemini/inbox/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Roteiro Prático — Pensamento Computacional',
          content: [
            'Roteiro Prático — Pensamento Computacional (50 min)',
            '',
            '1. Aquecimento (10 min): Decompor uma rotina diária da escola em passos ordenados.',
            '2. Prática guiada (25 min): Criar fluxograma em duplas para resolver um problema real da turma.',
            '3. Fechamento e rubrica (15 min): Apresentação rápida e autoavaliação de lógica e clareza.',
          ].join('\n'),
          source: 'chrome-extension',
          sourceUrl: 'https://gemini.google.com/app',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: 'Erro ao testar recebimento na API',
          description: data.error || 'Tente novamente.',
          variant: 'destructive',
        });
        return;
      }

      if (data.item) {
        setInboxItems((prev) => [
          data.item,
          ...prev.filter((i) => i.id !== data.item.id),
        ]);
      } else {
        await fetchInbox(false);
      }

      toast({
        title: 'Resposta recebida automaticamente pela API',
        description:
          'Agora clique em "Plano de Aula" ou "Atividade (+5 pts)" para aplicar direto na turma.',
      });
    } finally {
      setTestingPush(false);
    }
  };

  const handleDeleteInboxItem = async (id: string) => {
    setInboxItems((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/gemini/inbox/?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  const handleApplyInboxItem = async (
    item: GeminiInboxItem,
    type: ClassContent['type']
  ) => {
    if (!selectedClassId) {
      toast({
        title: 'Selecione uma turma de destino no topo',
        variant: 'destructive',
      });
      return;
    }

    const ok = onSaveToClass({
      classId: selectedClassId,
      subject: selectedSubject || availableSubjects[0],
      title: item.title,
      content: item.content,
      type,
    });

    if (ok) {
      await handleDeleteInboxItem(item.id);
    }
  };

  return (
    <div className="space-y-5">
      {/* Shared Destination Class & Subject Bar */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="space-y-1.5 md:col-span-4">
            <Label htmlFor="hybrid-class-select" className="text-xs font-medium">
              Turma de destino
            </Label>
            <Select value={selectedClassId} onValueChange={onChangeClassId}>
              <SelectTrigger id="hybrid-class-select">
                <SelectValue placeholder="Selecione uma turma..." />
              </SelectTrigger>
              <SelectContent>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-4">
            <Label htmlFor="hybrid-subject-select" className="text-xs font-medium">
              Disciplina de destino
            </Label>
            <Select value={selectedSubject} onValueChange={onChangeSubject}>
              <SelectTrigger id="hybrid-subject-select">
                <SelectValue placeholder="Selecione a disciplina..." />
              </SelectTrigger>
              <SelectContent>
                {availableSubjects.map((sub) => (
                  <SelectItem key={sub} value={sub}>
                    {sub}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-4 text-xs text-muted-foreground leading-relaxed">
            Respostas geradas no Chat Direto ou recebidas na Caixa de Entrada são aplicadas
            com 1 clique em{' '}
            <span className="font-semibold text-foreground">
              {selectedClass?.name || 'sua turma'}
            </span>
            .
          </div>
        </div>
      </div>

      {/* Main 2-Column Hybrid Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Direct Server Gemini API Chat */}
        <section className="flex flex-col rounded-xl border border-border bg-card lg:col-span-7">
          <div className="border-b border-border px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  Chat Direto (API do Gemini no sistema)
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Resposta instantânea + salvar em 1 clique
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Converse direto dentro do Codebody com o contexto real da escola ({schoolName}) e
              transforme cada resposta em plano de aula ou atividade.
            </p>
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/20 px-5 py-2.5">
            {QUICK_PROMPTS.map((qp) => (
              <Button
                key={qp.id}
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setPromptInput(qp.prompt)}
              >
                {qp.label}
              </Button>
            ))}
          </div>

          {/* Messages area */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5 min-h-[280px] max-h-[430px]">
            {messages.length === 0 && !apiError && (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/15 p-6 text-center">
                <Sparkles className="h-6 w-6 text-primary/70 mb-2" />
                <p className="text-sm font-medium text-foreground">
                  Peça um plano de aula, atividade ou diagnóstico pedagógico
                </p>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">
                  A resposta volta direto para esta tela com botões prontos para salvar na
                  turma selecionada acima.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.role === 'user'
                    ? 'ml-auto max-w-[88%] rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground'
                    : 'mr-auto w-full rounded-xl border border-border bg-muted/25 p-4 text-sm text-foreground space-y-3'
                }
              >
                <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>

                {msg.role === 'model' && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-2.5">
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 gap-1.5 text-xs"
                      onClick={() =>
                        handleSaveReplyMessage(msg, 'Event', 'Plano de Aula')
                      }
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Salvar como Plano de Aula
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1.5 text-xs"
                      onClick={() =>
                        handleSaveReplyMessage(msg, 'Atividade', 'Atividade (+5 pts)')
                      }
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Criar Atividade (+5 pts)
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1.5 text-xs"
                      onClick={() => handleCopyText(msg.id, msg.text)}
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copiar
                    </Button>
                    {msg.savedAs && (
                      <span className="ml-auto text-xs font-medium text-emerald-600">
                        Salvo ({msg.savedAs})
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Gerando resposta direta pelo Gemini...
              </div>
            )}

            {apiError && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-foreground">
                      API direta indisponível neste momento
                    </p>
                    <p className="text-muted-foreground">{apiError}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-6">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={onSwitchToGeminiWeb}
                  >
                    Usar meu Gemini Web sem API
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Prompt Composer */}
          <form
            onSubmit={handleSendDirectPrompt}
            className="border-t border-border p-4 space-y-3"
          >
            <Label htmlFor="direct-gemini-input" className="sr-only">
              Mensagem para o Gemini
            </Label>
            <Textarea
              id="direct-gemini-input"
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Escreva o que deseja criar para esta turma (ex.: Plano de aula prático de robótica com rubrica)..."
              disabled={sending}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">
                Usa o contexto escolar de {classes.length} turmas automaticamente
              </span>
              <Button
                type="submit"
                size="sm"
                disabled={sending || !promptInput.trim()}
                className="gap-2 whitespace-nowrap"
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Enviar ao Gemini
              </Button>
            </div>
          </form>
        </section>

        {/* Right: Automatic Receive Inbox API */}
        <section className="flex flex-col rounded-xl border border-border bg-card lg:col-span-5">
          <div className="border-b border-border px-5 py-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  Caixa de Entrada Automática
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {inboxItems.length}{' '}
                  {inboxItems.length === 1 ? 'recebida' : 'recebidas'}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="Atualizar caixa de entrada"
                  onClick={() => fetchInbox(true)}
                  disabled={loadingInbox}
                >
                  <RefreshCw
                    className={
                      loadingInbox ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'
                    }
                  />
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Recebe respostas enviadas com 1 clique pelo botão{' '}
              <strong className="text-foreground">Enviar resposta ao Codebody</strong> na
              Extensão Chrome (em <code className="font-mono">gemini.google.com</code>),
              pelo Google Antigravity ou via API.
            </p>
          </div>

          {/* Endpoint + Test bar */}
          <div className="border-b border-border bg-muted/20 px-5 py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Endpoint de recebimento (POST)
                </p>
                <p className="truncate font-mono text-xs text-foreground">
                  {inboxEndpointUrl}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 shrink-0 gap-1.5 text-xs"
                onClick={() =>
                  handleCopyText(
                    'inbox-url',
                    inboxEndpointUrl,
                    'URL da API de recebimento copiada'
                  )
                }
              >
                {copiedId === 'inbox-url' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copiar URL
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                onClick={handleTestInboxPush}
                disabled={testingPush}
              >
                {testingPush ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5 text-primary" />
                )}
                Testar recebimento direto na API
              </Button>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 text-xs"
              >
                <Link href="/dashboard/extension">
                  <Chrome className="h-3.5 w-3.5" />
                  Baixar Extensão atualizada
                </Link>
              </Button>
            </div>
          </div>

          {/* Received Items Feed */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 min-h-[260px] max-h-[430px]">
            {inboxItems.length === 0 ? (
              <div className="flex h-full min-h-[210px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/15 p-5 text-center">
                <Inbox className="h-6 w-6 text-muted-foreground/70 mb-2" />
                <p className="text-sm font-medium text-foreground">
                  Aguardando respostas do seu Gemini
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  No seu <code className="font-mono">gemini.google.com</code>, clique em{' '}
                  <strong>Enviar resposta ao Codebody</strong> ou clique em{' '}
                  <strong>Testar recebimento direto na API</strong> acima.
                </p>
              </div>
            ) : (
              inboxItems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-border bg-background p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        {SOURCE_LABELS[item.source] || 'API'} ·{' '}
                        {new Date(item.receivedAt).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label={`Descartar ${item.title}`}
                      onClick={() => handleDeleteInboxItem(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <p className="line-clamp-4 whitespace-pre-wrap text-xs text-muted-foreground leading-relaxed">
                    {item.content}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 gap-1.5 text-xs"
                      onClick={() => handleApplyInboxItem(item, 'Event')}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Plano de Aula
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1.5 text-xs"
                      onClick={() => handleApplyInboxItem(item, 'Atividade')}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Atividade (+5 pts)
                    </Button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
