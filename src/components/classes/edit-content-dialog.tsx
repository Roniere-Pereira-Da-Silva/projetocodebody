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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ClassContent } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type EditContentDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  content: ClassContent;
  onSave: (updatedContent: ClassContent) => void;
};

export function EditContentDialog({
  isOpen,
  onOpenChange,
  content,
  onSave,
}: EditContentDialogProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ClassContent['type'] | ''>('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && content) {
      setTitle(content.title);
      setType(content.type);
      if (content.type === 'Upload') {
        setFileName(content.description);
        setDescription('');
      } else {
        setDescription(content.description);
        setFileName('');
      }
      setFile(null);
    }
  }, [isOpen, content]);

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

    let updatedDescription = description;
    if (type === 'Upload') {
      // If a new file is selected, use its name. Otherwise, keep the old one.
      updatedDescription = file ? file.name : fileName;
      if (!updatedDescription) {
        toast({
          title: 'Erro de Validação',
          description: 'Por favor, selecione um arquivo.',
          variant: 'destructive',
        });
        return;
      }
    } else {
      if (!description.trim()) {
        toast({
          title: 'Erro de Validação',
          description: 'Por favor, preencha a descrição.',
          variant: 'destructive',
        });
        return;
      }
    }

    onSave({ ...content, title, type, description: updatedDescription });
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Editar Conteúdo</DialogTitle>
            <DialogDescription>
              Atualize as informações do material compartilhado.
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
                <div className="col-span-3">
                  <Input
                    id="file"
                    type="file"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  {fileName && !file && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Arquivo atual: {fileName}
                    </p>
                  )}
                </div>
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
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              Salvar Alterações
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
