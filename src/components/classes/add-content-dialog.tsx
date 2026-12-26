'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus } from 'lucide-react';
import type { ClassContent } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type AddContentDialogProps = {
  onAddContent: (content: Omit<ClassContent, 'id' | 'uploadDate'>) => void;
};

export function AddContentDialog({ onAddContent }: AddContentDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ClassContent['type'] | ''>('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();

  const handleReset = () => {
    setTitle('');
    setType('');
    setDescription('');
    setFile(null);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      handleReset();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !type) {
      toast({
        title: 'Erro de Validação',
        description: 'Por favor, preencha o título e o tipo do conteúdo.',
        variant: 'destructive',
      });
      return;
    }

    if (type === 'Upload') {
      if (!file) {
        toast({
          title: 'Erro de Validação',
          description: 'Por favor, selecione um arquivo.',
          variant: 'destructive',
        });
        return;
      }
      // For this prototype, we store the filename in the description field.
      // In a real app, you would upload the file and store its URL.
      onAddContent({ title, type, description: file.name });
    } else {
      if (!description.trim()) {
        toast({
          title: 'Erro de Validação',
          description: 'Por favor, preencha a descrição.',
          variant: 'destructive',
        });
        return;
      }
      onAddContent({ title, type, description });
    }

    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="mr-2 h-4 w-4" />
          Adicionar Conteúdo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Adicionar Novo Conteúdo</DialogTitle>
            <DialogDescription>
              Compartilhe um novo material com a turma.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="title" className="text-right">
                Título
              </Label>
              <Input
                id="title"
                placeholder="Título do conteúdo"
                className="col-span-3"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="type" className="text-right">
                Tipo
              </Label>
              <Select
                onValueChange={(value: ClassContent['type']) => setType(value)}
                value={type}
                required
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Document">Documento</SelectItem>
                  <SelectItem value="Link">Link</SelectItem>
                  <SelectItem value="Text">Texto</SelectItem>
                  <SelectItem value="Upload">Upload</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {type === 'Upload' ? (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="file" className="text-right">
                  Arquivo
                </Label>
                <Input
                  id="file"
                  type="file"
                  className="col-span-3"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
              </div>
            ) : (
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="description" className="pt-2 text-right">
                  Descrição
                </Label>
                <Textarea
                  id="description"
                  placeholder="Descreva o conteúdo..."
                  className="col-span-3 min-h-[120px]"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required={type !== 'Upload'}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              Compartilhar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
