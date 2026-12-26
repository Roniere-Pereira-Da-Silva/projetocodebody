import { SignupForm } from '@/components/auth/signup-form';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import Link from 'next/link';

export default function SignupPage() {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-background">
      {/* Left Architectural Panel */}
      <aside className="relative hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col justify-between overflow-hidden bg-slate-900 p-10 xl:p-14 text-white">
        <img
          src="/images/hero-auth.jpg"
          alt="Estúdio educacional moderno com luz natural"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/25"
          aria-hidden="true"
        />

        <Link href="/" className="relative z-10 flex items-center gap-3 w-fit">
          <Logo className="h-9 w-9 bg-white text-slate-950" />
          <span className="font-headline text-xl font-bold tracking-tight text-white">
            Codebody
          </span>
        </Link>

        <div className="relative z-10 max-w-lg space-y-4">
          <p className="text-xs font-medium tracking-wide text-slate-200/90">
            Comece em poucos minutos
          </p>
          <h1 className="font-headline text-4xl font-bold leading-[1.12] tracking-tight text-white">
            Configure sua escola ou ambiente docente individual.
          </h1>
          <p className="text-sm leading-relaxed text-slate-200/85">
            Cada instituição conta com isolamento completo de turmas,
            professores, alunos e históricos de avaliação.
          </p>
        </div>
      </aside>

      {/* Right Signup Form */}
      <main className="flex flex-col justify-between lg:col-span-7 xl:col-span-6 px-6 py-8 sm:px-12 lg:px-16 overflow-y-auto">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 lg:invisible">
            <Logo className="h-8 w-8" />
            <span className="font-headline text-lg font-bold tracking-tight text-foreground">
              Codebody
            </span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md py-6">
          <div className="mb-6 space-y-1.5">
            <h2 className="font-headline text-3xl font-bold tracking-tight text-foreground">
              Criar conta
            </h2>
            <p className="text-sm text-muted-foreground">
              Escolha o formato de uso e preencha seus dados para iniciar.
            </p>
          </div>
          <SignupForm />
        </div>

        <p className="text-center text-xs text-muted-foreground pt-4">
          Codebody · Plataforma de Gestão de Sala de Aula
        </p>
      </main>
    </div>
  );
}
