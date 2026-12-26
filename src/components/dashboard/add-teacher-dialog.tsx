'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { UserPlus } from 'lucide-react';

type AddTeacherDialogProps = {
  onAddTeacher: (newTeacher: User) => void;
};

export function AddTeacherDialog({ onAddTeacher }: AddTeacherDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const { toast } = useToast();

  const handleReset = () => {
    setName('');
    setEmail('');
    setPassword('');
    setDiscipline('');
    setSchoolName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !email || !password) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Nome, email e senha são necessários para criar a conta.',
        variant: 'destructive',
      });
      return;
    }

    const newTeacher: User = {
      id: `teacher-${Date.now()}`,
      name,
      email,
      password,
      role: 'teacher',
      accountType: 'individual',
      avatar: '/images/avatar-teacher.jpg',
      discipline,
      schoolName,
    };

    onAddTeacher(newTeacher);
    setIsOpen(false);
    handleReset();

    toast({
      title: 'Professor adicionado',
      description: `${name} agora pode acessar o sistema com as credenciais cadastradas.`,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 shrink-0">
          <UserPlus className="h-4 w-4" />
          <span>Adicionar professor</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px] rounded-xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="font-headline text-xl font-bold">
              Novo professor
            </DialogTitle>
            <DialogDescription>
              Cadastre um docente e defina suas credenciais de acesso.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="teacher-name">Nome completo</Label>
              <Input
                id="teacher-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Prof. João Silva"
                className="h-10 bg-background"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="teacher-email">Email institucional</Label>
                <Input
                  id="teacher-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@escola.com"
                  className="h-10 bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="teacher-pass">Senha inicial</Label>
                <Input
                  id="teacher-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Senha provisória"
                  className="h-10 bg-background"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="teacher-school">Unidade escolar</Label>
              <Input
                id="teacher-school"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Nome da escola"
                className="h-10 bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="teacher-discipline">Disciplina de atuação</Label>
              <Input
                id="teacher-discipline"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value)}
                placeholder="Ex: Robótica, Programação"
                className="h-10 bg-background"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              Criar conta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
