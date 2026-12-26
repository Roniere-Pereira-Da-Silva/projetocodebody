'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { User, ClassData, Organization } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockUsers, mockClasses, mockOrganizations } from '@/lib/data';
import { Eye, EyeOff, Building2, User as UserIcon, HardDrive } from 'lucide-react';
import { cn } from '@/lib/utils';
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

export function SignupForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<User['role'] | ''>('');
  const [accountType, setAccountType] =
    useState<User['accountType']>('organization');
  const [schoolId, setSchoolId] = useState<string>('');
  const [newOrgName, setNewOrgName] = useState('');
  const [classId, setClassId] = useState<string>('none');
  const [googleLoading, setGoogleLoading] = useState(false);

  const [users, setUsers] = useLocalStorage<User[]>('users', mockUsers);
  const [classes] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [organizations, setOrganizations] = useLocalStorage<Organization[]>(
    'organizations',
    mockOrganizations
  );

  const handleGoogleSignup = async () => {
    setGoogleLoading(true);
    try {
      const { user: gUser, accessToken } = await signInWithGoogleWorkspace();
      const selectedRole: User['role'] =
        (role as User['role']) ||
        (accountType === 'individual' ? 'teacher' : 'admin');

      const avatarByRole: Record<User['role'], string> = {
        admin: '/images/avatar-admin.jpg',
        teacher: '/images/avatar-teacher.jpg',
        student: '/images/avatar-student-ana.jpg',
      };

      const defaultSchool =
        organizations.find((o) => o.id === schoolId) || organizations[0];

      const newGoogleUser: User = {
        id: `google-${gUser.uid}`,
        name: gUser.displayName || name.trim() || 'Usuário Google',
        email: gUser.email || 'usuario@google.com',
        accountType,
        role: selectedRole,
        avatar: gUser.photoURL || avatarByRole[selectedRole],
        schoolId:
          accountType === 'organization' ? defaultSchool?.id || 'org-1' : undefined,
        schoolName:
          accountType === 'organization'
            ? newOrgName.trim() || defaultSchool?.name || 'Minha Escola'
            : undefined,
        classId:
          selectedRole === 'student' && classId !== 'none' ? classId : undefined,
      };

      let restoredFromDrive = false;
      let activeUser = newGoogleUser;

      try {
        const remote = await loadDatabaseFromDrive(accessToken);
        if (remote && isValidCodebodySnapshot(remote.snapshot)) {
          const merged = mergeUserIntoSnapshot(remote.snapshot, newGoogleUser);
          applyCodebodyDatabaseSnapshot(merged.snapshot);
          setInitialSyncedDriveState(remote.file, merged.snapshot);
          activeUser = merged.resolvedUser;
          restoredFromDrive = true;
        }
      } catch {
        // Proceed with local profile if Drive read is unavailable
      }

      if (!restoredFromDrive) {
        const alreadyExists = users.some(
          (u) => u.email.toLowerCase() === newGoogleUser.email.toLowerCase()
        );
        if (!alreadyExists) {
          setUsers((prev) => [...prev, newGoogleUser]);
        }
      }

      localStorage.setItem('currentUser', JSON.stringify(activeUser));
      toast({
        title: restoredFromDrive
          ? 'Conta vinculada e banco restaurado do Drive'
          : 'Conta criada com Google Drive',
        description: restoredFromDrive
          ? `Seus dados de ${DRIVE_DB_FILENAME} foram carregados automaticamente.`
          : 'Use o botão "Google Drive DB" no topo do painel para salvar seu banco inicial na nuvem.',
      });
      router.push('/dashboard');
    } catch (err: unknown) {
      toast({
        title: 'Não foi possível criar conta com o Google',
        description:
          err instanceof Error
            ? err.message
            : 'Verifique se os popups estão permitidos.',
        variant: 'destructive',
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password.trim()) {
      toast({
        title: 'Campos incompletos',
        description: 'Preencha nome, email e senha.',
        variant: 'destructive',
      });
      return;
    }

    const finalRole = role || (accountType === 'individual' ? 'teacher' : '');

    if (!finalRole) {
      toast({
        title: 'Selecione sua função',
        description: 'Você é Administrador, Professor ou Aluno?',
        variant: 'destructive',
      });
      return;
    }

    if (accountType === 'organization') {
      if (finalRole === 'admin' && !newOrgName.trim()) {
        toast({
          title: 'Nome da Organização',
          description: 'Informe o nome da escola que deseja gerenciar.',
          variant: 'destructive',
        });
        return;
      }
      if (finalRole !== 'admin' && !schoolId) {
        toast({
          title: 'Selecione sua escola',
          description: 'Escolha a instituição à qual você pertence.',
          variant: 'destructive',
        });
        return;
      }
    }

    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      toast({
        title: 'Email já cadastrado',
        description: 'Use outro email ou faça login na sua conta.',
        variant: 'destructive',
      });
      return;
    }

    let finalSchoolId: string | undefined = undefined;
    let finalSchoolName: string | undefined = undefined;

    if (accountType === 'organization') {
      if (finalRole === 'admin') {
        const newOrg: Organization = {
          id: `org-${Date.now()}`,
          name: newOrgName,
          createdAt: new Date().toISOString(),
        };
        setOrganizations((prev) => [...prev, newOrg]);
        finalSchoolId = newOrg.id;
        finalSchoolName = newOrg.name;
      } else {
        const selectedOrg = organizations.find((o) => o.id === schoolId);
        finalSchoolId = schoolId;
        finalSchoolName = selectedOrg?.name;
      }
    }

    const avatarByRole: Record<User['role'], string> = {
      admin: '/images/avatar-admin.jpg',
      teacher: '/images/avatar-teacher.jpg',
      student: '/images/avatar-student-ana.jpg',
    };

    const newUser: User = {
      id: `${finalRole}-${Date.now()}`,
      name,
      email,
      password,
      accountType,
      role: finalRole as User['role'],
      avatar: avatarByRole[finalRole as User['role']],
      schoolId: finalSchoolId,
      schoolName: finalSchoolName,
      classId:
        finalRole === 'student' && classId !== 'none' ? classId : undefined,
    };

    setUsers((prevUsers) => [...prevUsers, newUser]);

    setTimeout(() => {
      localStorage.setItem('currentUser', JSON.stringify(newUser));
      toast({
        title: 'Bem-vindo ao Codebody',
        description: 'Seu ambiente foi configurado com sucesso.',
      });
      router.push('/dashboard');
    }, 100);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <GoogleSignInButton
          onClick={handleGoogleSignup}
          loading={googleLoading}
          label="Criar conta com Google Drive"
        />
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground text-center">
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span>
            Salva seu perfil e seus dados gratuitamente no seu próprio Google Drive.
          </span>
        </p>
        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-border" />
          <span className="bg-background px-3 text-xs text-muted-foreground shrink-0">
            ou cadastre com email
          </span>
          <div className="w-full border-t border-border" />
        </div>
      </div>

      <form onSubmit={handleSignup} className="space-y-5">
        <div className="space-y-2.5">
          <Label className="text-sm font-medium text-foreground">
            Tipo de conta
          </Label>
          <RadioGroup
            value={accountType}
            onValueChange={(v: User['accountType']) => setAccountType(v)}
            className="grid grid-cols-2 gap-3"
          >
            <Label
              className={cn(
                'flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors',
                accountType === 'organization'
                  ? 'border-accent bg-accent/10 text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
              )}
            >
              <RadioGroupItem value="organization" className="sr-only" />
              <Building2
                className={cn(
                  'h-5 w-5 shrink-0',
                  accountType === 'organization'
                    ? 'text-accent'
                    : 'text-muted-foreground'
                )}
              />
              <div>
                <p className="text-sm font-semibold text-foreground leading-tight">
                  Instituição
                </p>
                <p className="text-xs text-muted-foreground">Escola ou rede</p>
              </div>
            </Label>
            <Label
              className={cn(
                'flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors',
                accountType === 'individual'
                  ? 'border-accent bg-accent/10 text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
              )}
            >
              <RadioGroupItem value="individual" className="sr-only" />
              <UserIcon
                className={cn(
                  'h-5 w-5 shrink-0',
                  accountType === 'individual'
                    ? 'text-accent'
                    : 'text-muted-foreground'
                )}
              />
              <div>
                <p className="text-sm font-semibold text-foreground leading-tight">
                  Individual
                </p>
                <p className="text-xs text-muted-foreground">Uso autônomo</p>
              </div>
            </Label>
          </RadioGroup>
        </div>

        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="full-name" className="text-sm font-medium">
              Nome completo
            </Label>
            <Input
              id="full-name"
              placeholder="Seu nome"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 bg-card border-input"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm font-medium">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 bg-card border-input"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-sm font-medium">
              Senha
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Crie uma senha"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 bg-card border-input pr-11"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                <span className="sr-only">
                  {showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                </span>
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="role" className="text-sm font-medium">
              Função
            </Label>
            <Select
              required={accountType === 'organization'}
              value={role}
              onValueChange={(value) => setRole(value as User['role'])}
            >
              <SelectTrigger id="role" className="h-11 bg-card border-input">
                <SelectValue
                  placeholder={
                    accountType === 'individual'
                      ? 'Professor(a) (Padrão)'
                      : 'Selecione sua função'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador(a)</SelectItem>
                <SelectItem value="teacher">Professor(a)</SelectItem>
                <SelectItem value="student">Aluno(a)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {accountType === 'organization' && (
            <>
              {role === 'admin' ? (
                <div className="space-y-1.5">
                  <Label htmlFor="new-org-name" className="text-sm font-medium">
                    Nome da instituição
                  </Label>
                  <Input
                    id="new-org-name"
                    placeholder="Ex: Escola Estadual Genkit"
                    required
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    className="h-11 bg-card border-input"
                  />
                  <p className="text-xs text-muted-foreground">
                    Como administrador, você criará um novo ambiente dedicado.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="org-select" className="text-sm font-medium">
                    Instituição de ensino
                  </Label>
                  <Select value={schoolId} onValueChange={setSchoolId} required>
                    <SelectTrigger
                      id="org-select"
                      className="h-11 bg-card border-input"
                    >
                      <SelectValue placeholder="Selecione sua escola" />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name}
                        </SelectItem>
                      ))}
                      {organizations.length === 0 && (
                        <SelectItem value="none" disabled>
                          Nenhuma escola cadastrada
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </>
          )}

          {role === 'student' && accountType === 'organization' && (
            <div className="space-y-1.5">
              <Label htmlFor="class-select" className="text-sm font-medium">
                Turma
              </Label>
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger
                  id="class-select"
                  className="h-11 bg-card border-input"
                >
                  <SelectValue placeholder="Selecione sua turma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Ainda não matriculado</SelectItem>
                  {classes
                    .filter((c) => c.schoolId === schoolId)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <Button
          type="submit"
          className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-medium text-sm shadow-sm"
        >
          Criar conta
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Já possui uma conta?{' '}
        <Link
          href="/"
          className="font-semibold text-foreground hover:text-accent underline-offset-4 hover:underline transition-colors"
        >
          Entrar agora
        </Link>
      </p>
    </div>
  );
}
