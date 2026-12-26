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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Aula } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type EditAulaDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  aula: Aula | null;
  onSave: (aulaData: Omit<Aula, 'id'> | Aula) => void;
};

export function EditAulaDialog({ isOpen, onOpenChange, aula, onSave }: EditAulaDialogProps) {
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<'fast' | 'slow'>('slow');
  const [material, setMaterial] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (aula) {
        setTitulo(aula.titulo);
        setTipo(aula.tipo);
        setMaterial(aula.material || '');
        setObservacoes(aula.observacoes || '');
      } else {
        // Reset for new aula
        setTitulo('');
        setTipo('slow');
        setMaterial('');
        setObservacoes('');
      }
    }
  }, [isOpen, aula]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) {
      toast({
        title: 'Erro de Validação',
        description: 'O título da aula é obrigatório.',
        variant: 'destructive',
      });
      return;
    }

    const aulaData = {
      titulo,
      tipo,
      material: material.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
    };

    if (aula) {
      onSave({ ...aula, ...aulaData });
    } else {
      onSave(aulaData);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{aula ? 'Editar Aula' : 'Adicionar Nova Aula'}</DialogTitle>
            <DialogDescription>
              Preencha os detalhes da aula e defina sua pista.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="titulo">Título da Aula</Label>
              <Input
                id="titulo"
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Ex: Introdução ao React"
              />
            </div>

            <div className="space-y-2">
              <Label>Tipo de Pista</Label>
              <RadioGroup value={tipo} onValueChange={(value: 'fast' | 'slow') => setTipo(value)} className="flex gap-4">
                <Label className="flex items-center gap-2 cursor-pointer rounded-md border p-3 flex-1 has-[:checked]:border-primary">
                  <RadioGroupItem value="fast" id="fast" />
                  <span>🚗 Fast Lane</span>
                </Label>
                <Label className="flex items-center gap-2 cursor-pointer rounded-md border p-3 flex-1 has-[:checked]:border-primary">
                  <RadioGroupItem value="slow" id="slow" />
                  <span>🐢 Slow Lane</span>
                </Label>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="material">Material (Link ou Arquivo)</Label>
              <Input
                id="material"
                value={material}
                onChange={e => setMaterial(e.target.value)}
                placeholder="https://... ou nome_do_arquivo.pdf"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="observacoes">Notas Internas (Opcional)</Label>
              <Textarea
                id="observacoes"
                value={observacoes}
                onChange={e => setObservacoes(e.target.value)}
                placeholder="Observações para o professor..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
