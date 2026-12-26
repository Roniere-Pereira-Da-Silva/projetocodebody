import { LoginForm } from '@/components/auth/login-form';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-background">
      {/* Left Architectural Editorial Panel */}
      <aside className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-slate-900 p-10 xl:p-14 text-white">
        <img
          src="/images/hero-auth.jpg"
          alt="Estúdio educacional moderno com mesas de carvalho e luz natural"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/25"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <Logo className="h-9 w-9 bg-white text-slate-950" />
          <span className="font-headline text-xl font-bold tracking-tight text-white">
            Codebody
          </span>
        </div>

        <div className="relative z-10 max-w-xl space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-slate-200/90">
              Gestão Escolar &amp; Pedagógica
            </p>
            <h1 className="font-headline text-4xl xl:text-[2.75rem] font-bold leading-[1.12] tracking-tight text-white">
              Planejamento, frequência e acompanhamento em um só lugar.
            </h1>
            <p className="text-base leading-relaxed text-slate-200/85 max-w-lg">
              Organize turmas, boletins, mapa de competências e rotina docente
              com clareza — do diário de classe ao diagnóstico pedagógico.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <p className="font-headline text-sm font-semibold text-white">
                Diário Integrado
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Chamada via QR Code, notas e entregas sincronizadas.
              </p>
            </div>
            <div>
              <p className="font-headline text-sm font-semibold text-white">
                Visão por Turma
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Ritmo curricular, desempenho e realidade social.
              </p>
            </div>
            <div>
              <p className="font-headline text-sm font-semibold text-white">
                Ambiente Seguro
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Perfis isolados para escolas, docentes e alunos.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Workspace */}
      <main className="relative flex flex-col justify-between lg:col-span-6 xl:col-span-5 px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <Logo className="h-8 w-8" />
            <span className="font-headline text-lg font-bold tracking-tight text-foreground">
              Codebody
            </span>
          </div>
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-[400px] py-8">
          <div className="mb-8 space-y-2">
            <h2 className="font-headline text-3xl font-bold tracking-tight text-foreground">
              Entrar na plataforma
            </h2>
            <p className="text-sm text-muted-foreground">
              Informe suas credenciais institucionais ou acesse com uma conta de
              demonstração.
            </p>
          </div>
          <LoginForm />
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Codebody · Plataforma de Gestão de Sala de Aula
        </p>
      </main>
    </div>
  );
}
