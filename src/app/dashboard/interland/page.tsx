'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  HeartHandshake,
  Lock,
  Mountain,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Waves,
  XCircle,
} from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import type { User } from '@/lib/types';
import {
  INTERLAND_MAIN_URL,
  INTERLAND_WORLDS,
  type InterlandProgressMap,
  type InterlandWorld,
} from '@/lib/student-building';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const WORLD_ICONS: Record<InterlandWorld['id'], React.ElementType> = {
  'reality-river': Waves,
  'mindful-mountain': Mountain,
  'tower-of-treasure': Lock,
  'kind-kingdom': HeartHandshake,
};

interface RealmChallenge {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const INTERLAND_CHALLENGES: Record<InterlandWorld['id'], RealmChallenge[]> = {
  'reality-river': [
    {
      question:
        'Você recebe uma mensagem dizendo que ganhou um celular grátis, mas precisa digitar sua senha escolar em um link desconhecido. O que fazer?',
      options: [
        'Desconfiar, não clicar no link e verificar a fonte com um adulto ou professor',
        'Digitar a senha rapidamente antes que o prêmio expire',
        'Encaminhar o link para todos os colegas da turma',
      ],
      correctIndex: 0,
      explanation:
        'Ofertas urgentes pedindo senhas ou dados pessoais são sinais clássicos de phishing.',
    },
    {
      question:
        'Antes de compartilhar uma notícia surpreendente no grupo da escola, qual é a atitude mais segura?',
      options: [
        'Checar se veículos confiáveis e fontes oficiais confirmam a informação',
        'Compartilhar logo porque tem muitas curtidas',
        'Ler apenas o título chamativo',
      ],
      correctIndex: 0,
      explanation:
        'Verificar a fonte original e cruzar informações ajuda a combater fake news.',
    },
  ],
  'mindful-mountain': [
    {
      question:
        'Você tirou uma foto divertida na escola com outros colegas ao fundo. Qual é o melhor passo antes de postar publicamente?',
      options: [
        'Pedir permissão aos colegas e evitar mostrar endereço ou crachás visíveis',
        'Postar imediatamente com a localização exata em tempo real',
        'Publicar em perfil aberto para ganhar mais seguidores',
      ],
      correctIndex: 0,
      explanation:
        'Respeitar a privacidade dos outros e proteger dados pessoais mantém todos seguros.',
    },
    {
      question:
        'O que acontece com conteúdos enviados em redes sociais mesmo depois de apagados?',
      options: [
        'Podem ter sido salvos ou capturados por outras pessoas',
        'Desaparecem instantaneamente da internet inteira',
        'Só ficam visíveis para quem tem o mesmo celular',
      ],
      correctIndex: 0,
      explanation:
        'Tudo o que é compartilhado online pode deixar rastros permanentes.',
    },
  ],
  'tower-of-treasure': [
    {
      question:
        'Qual destas opções representa uma senha realmente forte para proteger sua conta?',
      options: [
        'Uma frase única com letras maiúsculas, minúsculas, números e símbolos',
        'Sua data de nascimento seguida de 1234',
        'A mesma palavra curta usada em todos os sites',
      ],
      correctIndex: 0,
      explanation:
        'Senhas longas, únicas e combinando diferentes caracteres dificultam invasões.',
    },
    {
      question:
        'Por que ativar a verificação em duas etapas (2FA) aumenta muito a segurança?',
      options: [
        'Exige uma segunda confirmação além da senha para liberar o acesso',
        'Deixa a internet mais rápida no navegador',
        'Elimina a necessidade de ter uma senha forte',
      ],
      correctIndex: 0,
      explanation:
        'Mesmo que alguém descubra sua senha, ainda precisará do segundo fator de verificação.',
    },
  ],
  'kind-kingdom': [
    {
      question:
        'Você percebe um colega recebendo comentários maldosos em um jogo ou chat da turma. Como agir?',
      options: [
        'Apoiar o colega, não espalhar o ataque e reportar a um responsável ou professor',
        'Curtir o comentário para não se envolver',
        'Responder com xingamentos ainda piores',
      ],
      correctIndex: 0,
      explanation:
        'Ser um aliado positivo quebra o ciclo do cyberbullying e protege a comunidade.',
    },
    {
      question:
        'Qual hábito torna os chats e trabalhos em grupo online mais colaborativos?',
      options: [
        'Usar comunicação respeitosa, ouvir opiniões e dar feedbacks construtivos',
        'Escrever tudo em letras maiúsculas para chamar atenção',
        'Ignorar dúvidas de quem está começando',
      ],
      correctIndex: 0,
      explanation:
        'Empatia e netiqueta constroem ambientes digitais saudáveis para toda a turma.',
    },
  ],
};

export default function StudentInterlandPage() {
  const [interlandMap, setInterlandMap] = useLocalStorage<InterlandProgressMap>(
    'studentInterlandProgress',
    {}
  );
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeWorldId, setActiveWorldId] =
    React.useState<InterlandWorld['id']>('reality-river');
  const [stepIndex, setStepIndex] = React.useState(0);
  const [selectedOption, setSelectedOption] = React.useState<number | null>(
    null
  );
  const [score, setScore] = React.useState(0);
  const [finishedQuiz, setFinishedQuiz] = React.useState(false);

  const router = useRouter();
  const { toast } = useToast();

  React.useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    const user = JSON.parse(userJson) as User;
    setCurrentUser(user);
    setLoading(false);
  }, [router]);

  const completedIds = React.useMemo(() => {
    if (!currentUser) return [];
    return interlandMap[currentUser.id] ?? [];
  }, [interlandMap, currentUser]);

  const activeWorld = React.useMemo(
    () =>
      INTERLAND_WORLDS.find((w) => w.id === activeWorldId) ??
      INTERLAND_WORLDS[0],
    [activeWorldId]
  );

  const challenges = INTERLAND_CHALLENGES[activeWorld.id];
  const currentChallenge = challenges[stepIndex];
  const ActiveIcon = WORLD_ICONS[activeWorld.id];
  const isActiveWorldCompleted = completedIds.includes(activeWorld.id);

  const handleSelectWorld = (worldId: InterlandWorld['id']) => {
    setActiveWorldId(worldId);
    setStepIndex(0);
    setSelectedOption(null);
    setScore(0);
    setFinishedQuiz(false);
  };

  const markWorldCompleted = React.useCallback(
    (world: InterlandWorld, announce = true) => {
      if (!currentUser) return;
      const alreadyDone = (interlandMap[currentUser.id] ?? []).includes(
        world.id
      );
      if (alreadyDone) return;

      setInterlandMap((prev) => {
        const current = prev[currentUser.id] ?? [];
        return {
          ...prev,
          [currentUser.id]: Array.from(new Set([...current, world.id])),
        };
      });

      if (announce) {
        toast({
          title: `Reino "${world.name}" concluído!`,
          description: `Você ganhou +${world.xpReward} XP e construiu +1 Andar Interland no seu Prédio 3D.`,
        });
      }
    },
    [currentUser, interlandMap, setInterlandMap, toast]
  );

  const handleToggleWorldComplete = (world: InterlandWorld) => {
    if (!currentUser) return;
    const isAlreadyDone = completedIds.includes(world.id);

    setInterlandMap((prev) => {
      const current = prev[currentUser.id] ?? [];
      const updated = isAlreadyDone
        ? current.filter((id) => id !== world.id)
        : Array.from(new Set([...current, world.id]));
      return {
        ...prev,
        [currentUser.id]: updated,
      };
    });

    if (!isAlreadyDone) {
      toast({
        title: `Reino "${world.name}" concluído!`,
        description: `Você ganhou +${world.xpReward} XP e construiu +1 Andar Interland no seu Prédio 3D.`,
      });
    } else {
      toast({
        title: `Missão "${world.name}" desmarcada`,
        description: 'Seu progresso no prédio 3D foi atualizado.',
      });
    }
  };

  const handleAnswerOption = (optionIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    if (optionIdx === currentChallenge.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextStep = () => {
    if (stepIndex + 1 < challenges.length) {
      setStepIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }
    setFinishedQuiz(true);
    const finalScore =
      score + (selectedOption === currentChallenge.correctIndex ? 0 : 0);
    if (finalScore >= challenges.length) {
      markWorldCompleted(activeWorld, true);
    }
  };

  if (loading || !currentUser) {
    return (
      <div className="mx-auto max-w-7xl p-6 sm:p-8 space-y-6">
        <Skeleton className="h-12 w-80 rounded-xl" />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Cidadania Digital · Google Seja Incrível na Internet
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Gamepad2 className="h-7 w-7 text-[#1d4ed8]" />
            Interland na Plataforma
          </h1>
          <p className="text-sm text-muted-foreground">
            Jogue o Interland oficial do Google ou complete o desafio interativo
            de cada reino abaixo para erguer andares especiais no seu Prédio 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentUser.role === 'student' && (
            <Button
              variant="outline"
              asChild
              className="h-9 text-xs font-medium"
            >
              <Link href="/dashboard/my-building">
                <Building2 className="mr-1.5 h-3.5 w-3.5 text-[#1d4ed8]" />
                Ver Meu Prédio ({completedIds.length}/{INTERLAND_WORLDS.length}{' '}
                bônus)
              </Link>
            </Button>
          )}
          <Button
            asChild
            className="h-9 text-xs font-medium bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
          >
            <a
              href={INTERLAND_MAIN_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Jogar Interland Oficial
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </header>

      {/* Interactive Interland Arena + Direct Launch Stage (Zero CSP iframe errors) */}
      <section className="rounded-2xl border-2 border-[#1d4ed8]/20 bg-[#faf7ee] overflow-hidden shadow-sm">
        {/* Realm Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d4ed8]/15 bg-[#f4efe1] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {INTERLAND_WORLDS.map((world) => {
              const done = completedIds.includes(world.id);
              return (
                <button
                  key={world.id}
                  type="button"
                  onClick={() => handleSelectWorld(world.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    activeWorld.id === world.id
                      ? 'bg-[#1d4ed8] text-white'
                      : 'text-[#1e3a8a] hover:bg-white/80'
                  )}
                >
                  <span>{world.name}</span>
                  {done && (
                    <CheckCircle2
                      className={cn(
                        'h-3.5 w-3.5',
                        activeWorld.id === world.id
                          ? 'text-emerald-200'
                          : 'text-emerald-600'
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <a
            href={activeWorld.playUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e40af] transition-colors"
          >
            Abrir {activeWorld.name} no Google Interland
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Two-Column Arena: Left = World Brief & Official Launch | Right = Interactive Mission Challenge */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6">
          {/* World Showcase Column */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-xl border border-[#1d4ed8]/20 bg-white p-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: activeWorld.accentHex }}
                >
                  <ActiveIcon className="h-6 w-6" />
                </div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#1e3a8a] bg-[#eff6ff] border border-[#1d4ed8]/20 rounded-md px-2.5 py-1">
                  {activeWorld.pillar}
                </span>
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Disciplina vinculada: {activeWorld.discipline}
                </p>
                <h2 className="font-headline text-2xl font-bold text-foreground mt-0.5">
                  {activeWorld.name}
                </h2>
                <p className="text-sm font-medium text-[#1d4ed8]">
                  {activeWorld.subtitle}
                </p>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">
                {activeWorld.description}
              </p>

              <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Trophy className="h-4 w-4 text-[#d97706]" />
                  Recompensa no Prédio 3D
                </span>
                <span className="font-mono font-bold text-[#1d4ed8]">
                  +1 Andar · +{activeWorld.xpReward} XP
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <Button
                asChild
                className="w-full h-10 text-xs font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
              >
                <a
                  href={activeWorld.playUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Gamepad2 className="mr-2 h-4 w-4" />
                  Jogar {activeWorld.name} em Tela Cheia
                  <ExternalLink className="ml-2 h-3.5 w-3.5" />
                </a>
              </Button>
              <p className="text-[11px] text-muted-foreground text-center">
                O jogo 3D oficial do Google abre em nova aba segura; você também
                pode validar o desafio aqui ao lado.
              </p>
            </div>
          </div>

          {/* Interactive Playable Mission Column */}
          <div className="lg:col-span-7 rounded-xl border border-[#1d4ed8]/20 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1d4ed8]" />
                <h3 className="font-headline text-base font-semibold text-foreground">
                  Desafio Interativo do Reino
                </h3>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {finishedQuiz
                  ? `Resultado: ${score}/${challenges.length}`
                  : `Etapa ${stepIndex + 1} de ${challenges.length}`}
              </span>
            </div>

            {!finishedQuiz ? (
              <div className="space-y-4">
                <p className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                  {currentChallenge.question}
                </p>

                <div className="space-y-2.5">
                  {currentChallenge.options.map((option, idx) => {
                    const isPicked = selectedOption === idx;
                    const isCorrect = idx === currentChallenge.correctIndex;
                    const reveal = selectedOption !== null;

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleAnswerOption(idx)}
                        disabled={reveal}
                        className={cn(
                          'w-full text-left rounded-xl border p-3.5 text-xs sm:text-sm transition-colors flex items-start justify-between gap-3',
                          !reveal &&
                            'border-border hover:border-[#1d4ed8] hover:bg-[#eff6ff]/60',
                          reveal &&
                            isCorrect &&
                            'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium',
                          reveal &&
                            isPicked &&
                            !isCorrect &&
                            'border-red-400 bg-red-50 text-red-950',
                          reveal &&
                            !isPicked &&
                            !isCorrect &&
                            'border-border opacity-60'
                        )}
                      >
                        <span>{option}</span>
                        {reveal && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                        {reveal && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-lg border border-[#1d4ed8]/20 bg-[#eff6ff]/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#1e3a8a] leading-relaxed">
                      {currentChallenge.explanation}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleNextStep}
                      className="shrink-0 h-8 text-xs bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
                    >
                      {stepIndex + 1 < challenges.length
                        ? 'Próxima Pergunta'
                        : 'Finalizar Reino'}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <Trophy className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-headline text-xl font-bold text-foreground">
                    {score === challenges.length
                      ? `Reino ${activeWorld.name} dominado!`
                      : `Você acertou ${score} de ${challenges.length}`}
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    {score === challenges.length
                      ? `Selo "${activeWorld.badgeTitle}" desbloqueado e +1 Andar Interland adicionado ao seu Prédio 3D!`
                      : 'Tente novamente acertar todas as etapas ou conclua o reino jogando o Interland oficial.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectWorld(activeWorld.id)}
                    className="h-9 text-xs"
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Refazer Desafio
                  </Button>
                  {isActiveWorldCompleted && currentUser.role === 'student' && (
                    <Button
                      asChild
                      size="sm"
                      className="h-9 text-xs bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
                    >
                      <Link href="/dashboard/my-building">
                        <Building2 className="mr-1.5 h-3.5 w-3.5" />
                        Ver Novo Andar no Prédio 3D
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-muted-foreground">
              <span>
                Selo do reino:{' '}
                <strong className="text-foreground">
                  {activeWorld.badgeTitle}
                </strong>
              </span>
              <span className="font-mono font-semibold text-foreground">
                {completedIds.length}/{INTERLAND_WORLDS.length} reinos vencidos
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Interland Worlds Mission Cards */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-lg font-semibold text-foreground">
              Missões dos 4 Reinos de Interland
            </h2>
            <p className="text-xs text-muted-foreground">
              Jogue no Interland oficial ou conclua o desafio acima e registre
              cada conquista para erguer um andar de Cidadania Digital na sua
              torre 3D.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1d4ed8]">
            <Trophy className="h-4 w-4 text-[#d97706]" />
            <span>+15 XP e +1 Andar 3D por reino</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INTERLAND_WORLDS.map((world) => {
            const Icon = WORLD_ICONS[world.id];
            const isCompleted = completedIds.includes(world.id);
            const isSelected = activeWorld.id === world.id;

            return (
              <article
                key={world.id}
                data-testid={`interland-world-${world.id}`}
                className={cn(
                  'rounded-xl border bg-card p-5 flex flex-col justify-between gap-4 transition-colors',
                  isCompleted
                    ? 'border-emerald-500/40 bg-emerald-50/20'
                    : isSelected
                      ? 'border-[#1d4ed8]/50'
                      : 'border-border'
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-white shrink-0"
                        style={{ backgroundColor: world.accentHex }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {world.pillar} · {world.discipline}
                        </p>
                        <h3 className="font-headline text-base font-bold text-foreground">
                          {world.name}
                        </h3>
                      </div>
                    </div>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800 shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Concluído
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 font-mono text-[11px] font-semibold text-muted-foreground shrink-0">
                        +{world.xpReward} XP
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {world.description}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] font-medium text-foreground/80">
                    <Sparkles
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: world.accentHex }}
                    />
                    <span>Selo desbloqueável: {world.badgeTitle}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectWorld(world.id)}
                    className="h-8 text-xs"
                  >
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                    Abrir Desafio
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="h-8 text-xs"
                  >
                    <a
                      href={world.playUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Jogar no Google
                      <ExternalLink className="ml-1.5 h-3 w-3" />
                    </a>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleToggleWorldComplete(world)}
                    className={cn(
                      'ml-auto h-8 text-xs font-semibold',
                      isCompleted
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                    )}
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {isCompleted
                      ? 'Andar Construído'
                      : 'Concluir Missão (+1 Andar)'}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
