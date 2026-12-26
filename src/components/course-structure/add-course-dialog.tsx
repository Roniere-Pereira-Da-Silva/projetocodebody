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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Curso } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type AddCourseDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (courseData: Omit<Curso, 'id' | 'dias'> | Curso) => void;
  course: Curso | null;
};

export function AddCourseDialog({ isOpen, onOpenChange, onSave, course }: AddCourseDialogProps) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (course) {
        setTitulo(course.titulo);
        setDescricao(course.descricao);
      } else {
        setTitulo('');
        setDescricao('');
      }
    }
  }, [isOpen, course]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) {
      toast({
        title: 'Erro de Validação',
        description: 'O título do curso é obrigatório.',
        variant: 'destructive',
      });
      return;
    }

    if (course) {
      onSave({ ...course, titulo, descricao });
    } else {
      onSave({ titulo, descricao });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{course ? 'Editar Curso' : 'Adicionar Novo Curso'}</DialogTitle>
            <DialogDescription>
              Preencha os detalhes do seu curso.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="titulo">Título do Curso</Label>
              <Input
                id="titulo"
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Ex: Desenvolvimento Web Moderno"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
                placeholder="Uma breve descrição sobre o curso..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Curso</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
