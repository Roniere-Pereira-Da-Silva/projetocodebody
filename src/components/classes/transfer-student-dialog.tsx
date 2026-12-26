'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Student, ClassData, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Info } from 'lucide-react';

type TransferStudentDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  student: Student | null;
  classes: ClassData[];
  users: User[];
  currentClassId: string;
  onSave: (newClassId: string) => void;
};

export function TransferStudentDialog({
  isOpen,
  onOpenChange,
  student,
  classes,
  users,
  currentClassId,
  onSave,
}: TransferStudentDialogProps) {
  const [newClassId, setNewClassId] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen) {
      setNewClassId('');
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassId) {
      toast({
        title: 'Seleção Inválida',
        description: 'Por favor, selecione uma turma de destino.',
        variant: 'destructive',
      });
      return;
    }
    onSave(newClassId);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const availableClasses = classes.filter((c) => {
    if (c.id === currentClassId) {
      return false;
    }
    if (!c.endDate) return true;
    const endDate = new Date(c.endDate.replace(/-/g, '/'));
    if (Number.isNaN(endDate.getTime())) return true;
    return endDate >= today;
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Transferir Aluno para outra Turma</DialogTitle>
            <DialogDescription>
              Selecione a turma de destino para transferir "{student?.name}".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Como funciona a transferência?</AlertTitle>
              <AlertDescription>
                O aluno será movido para a nova turma e removido da turma atual.
                Todo o seu histórico de frequência será transferido junto.
              </AlertDescription>
            </Alert>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="destination-class" className="text-right">
                Destino
              </Label>
              <Select onValueChange={setNewClassId} value={newClassId} required>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione a turma" />
                </SelectTrigger>
                <SelectContent>
                  {availableClasses.length > 0 ? (
                    availableClasses.map((c) => {
                      const teacher = users.find((u) => u.id === c.teacherId);
                      return (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} ({teacher ? teacher.name : 'Sem professor'})
                        </SelectItem>
                      );
                    })
                  ) : (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      Nenhuma outra turma ativa disponível.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
              disabled={!newClassId}
            >
              Transferir Aluno
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
