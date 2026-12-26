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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import type { Dia } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

type EditDayDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  day: Dia | null;
  onSave: (title: string, date?: string) => void;
};

export function EditDayDialog({ isOpen, onOpenChange, day, onSave }: EditDayDialogProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<Date | undefined>();
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (day) {
        setTitle(day.titulo);
        setDate(day.data ? new Date(day.data.replace(/-/g, '/')) : undefined);
      } else {
        setTitle('');
        setDate(undefined);
      }
    }
  }, [isOpen, day]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: 'Erro de Validação',
        description: 'O título do dia é obrigatório.',
        variant: 'destructive',
      });
      return;
    }

    onSave(title, date ? format(date, 'yyyy-MM-dd') : undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Editar Dia</DialogTitle>
            <DialogDescription>
              Ajuste o título e a data para este dia de aula.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="day-title">Título do Dia</Label>
              <Input
                id="day-title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Ex: Introdução ao React"
              />
            </div>
            <div className="space-y-2">
                <Label htmlFor="day-date">Data</Label>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        id="day-date"
                        variant={'outline'}
                        className={cn(
                        'w-full justify-start text-left font-normal',
                        !date && 'text-muted-foreground'
                        )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, 'PPP', { locale: ptBR }) : <span>Selecione a data</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                        locale={ptBR}
                    />
                    </PopoverContent>
                </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Alterações</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
