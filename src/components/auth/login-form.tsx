'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { User } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockUsers } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, ArrowRight, HardDrive } from 'lucide-react';
import { GoogleSignInButton } from '@/components/google/google-signin-button';
import { setInitialSyncedDriveState } from '@/components/google/drive-database-provider';
import { signInWithGoogleWorkspace } from '@/lib/google-workspace';
import {
  applyCodebodyDatabaseSnapshot,
  DRIVE_DB_FILENAME,
  isValidCodebodySnapshot,
  loadDatabaseFromDrive,
  mergeUserIntoSnapshot,
} from '@/lib/google-drive-db';

const DEMO_ACCOUNTS = [
  {
    label: 'Coordenação',
    email: 'admin@codebody.com',
    password: 'admin',
  },
  {
    label: 'Professor',
    email: 'professor@codebody.com',
    password: '123',
  },
  {
    label: 'Aluno',
    email: 'aluno@codebody.com',
    password: '123',
  },
] as const;

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [users, setUsers] = useLocalStorage<User[]>('users', mockUsers);

  const signInWithCredentials = (targetEmail: string, targetPassword: string) => {
    const user = users.find(
      (u) => u.email.toLowerCase() === targetEmail.toLowerCase()
    );

    if (user && user.password === targetPassword) {
      localStorage.setItem('currentUser', JSON.stringify(user));
      router.push('/dashboard');
      return true;
    }
    return false;
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    if (!signInWithCredentials(email, password)) {
      toast({
        title: 'Falha no login',
        description: 'Email ou senha inválidos. Verifique e tente novamente.',
        variant: 'destructive',
      });
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      const { user: gUser, accessToken } = await signInWithGoogleWorkspace();
      const gEmail = (gUser.email || '').toLowerCase();

      const fallbackUser: User = {
        id: `google-${gUser.uid}`,
        name: gUser.displayName || 'Coordenador Google',
        email: gUser.email || 'usuario@google.com',
        accountType: 'organization',
        role: 'admin',
        avatar: gUser.photoURL || '/images/avatar-admin.jpg',
        schoolId: 'org-1',
        schoolName: 'Escola Estadual Genkit',
      };

      // Read-only lookup: automatically restore the user's codebody-database.json from Google Drive if it exists
      let restoredFromDrive = false;
      let activeUser: User = fallbackUser;

      try {
        const remote = await loadDatabaseFromDrive(accessToken);
        if (remote && isValidCodebodySnapshot(remote.snapshot)) {
          const merged = mergeUserIntoSnapshot(remote.snapshot, fallbackUser);
          applyCodebodyDatabaseSnapshot(merged.snapshot);
          setInitialSyncedDriveState(remote.file, merged.snapshot);
          activeUser = merged.resolvedUser;
          restoredFromDrive = true;
        }
      } catch {
        // Non-blocking fallback to local browser storage if Drive read fails
      }

      if (!restoredFromDrive) {
        const matched = users.find((u) => u.email.toLowerCase() === gEmail);
        if (matched) {
          activeUser = {
            ...matched,
            avatar: gUser.photoURL || matched.avatar,
          };
        } else {
          setUsers((prev) => [...prev, fallbackUser]);
        }
      }

      localStorage.setItem('currentUser', JSON.stringify(activeUser));
      toast({
        title: restoredFromDrive
          ? 'Banco carregado do seu Google Drive'
          : 'Conta Google conectada',
        description: restoredFromDrive
          ? `Seus dados de ${DRIVE_DB_FILENAME} foram restaurados automaticamente.`
          : 'Clique em "Google Drive DB" no topo do painel para salvar seu banco inicial no Drive.',
      });
      router.push('/dashboard');
    } catch (err: unknown) {
      toast({
        title: 'Não foi possível entrar com o Google',
        description:
          err instanceof Error
            ? err.message
            : 'Verifique se os popups estão liberados.',
        variant: 'destructive',
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  const applyDemoCredentials = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    signInWithCredentials(demoEmail, demoPassword);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <GoogleSignInButton
          onClick={handleGoogleLogin}
          loading={googleLoading}
          label="Entrar com o Google Drive"
        />
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground text-center">
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span>
            Usa o seu Google Drive (
            <code className="font-mono text-foreground">{DRIVE_DB_FILENAME}</code>
            ) como banco de dados gratuito.
          </span>
        </p>
        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-border" />
          <span className="bg-background px-3 text-xs text-muted-foreground shrink-0">
            ou entre com email
          </span>
          <div className="w-full border-t border-border" />
        </div>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium text-foreground">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="nome@escola.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 bg-card border-input px-3.5 text-sm"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-medium text-foreground">
            Senha
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Digite sua senha"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 bg-card border-input px-3.5 pr-11 text-sm"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span className="sr-only">
                {showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              </span>
            </Button>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-medium text-sm shadow-sm transition-colors"
        >
          <span>Entrar no painel</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      {/* Quick Demo Account Selector */}
      <div className="pt-5 border-t border-border space-y-2.5">
        <p className="text-xs font-medium text-muted-foreground">
          Entrar rapidamente (demonstração)
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => {
            const isSelected = email === account.email;
            return (
              <button
                key={account.label}
                type="button"
                onClick={() => applyDemoCredentials(account.email, account.password)}
                className={`h-9 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap px-2 ${
                  isSelected
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                {account.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Ainda não possui conta?{' '}
        <Link
          href="/signup"
          className="font-semibold text-foreground hover:text-accent underline-offset-4 hover:underline transition-colors"
        >
          Criar conta
        </Link>
      </p>
    </div>
  );
}
