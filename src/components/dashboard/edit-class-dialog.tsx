
'use client';

import { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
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
import type { ClassData } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { mockCourses } from '@/lib/data';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

type EditClassDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  classData: ClassData;
  onSave: (updatedClass: ClassData) => void;
};

export function EditClassDialog({
  isOpen,
  onOpenChange,
  classData,
  onSave,
}: EditClassDialogProps) {
  const [name, setName] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [customSubjectInput, setCustomSubjectInput] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const { toast } = useToast();

  const availableSubjects = useMemo(() => {
    const base = mockCourses.map((c) => c.titulo);
    const extras = [...(classData?.subjects || []), ...selectedSubjects];
    return Array.from(new Set([...base, ...extras].filter(Boolean)));
  }, [classData, selectedSubjects]);

  useEffect(() => {
    if (isOpen && classData) {
      setName(classData.name || '');
      setSelectedSubjects(classData.subjects || []);
      setCustomSubjectInput('');
      setSchoolName(classData.schoolName || '');
      const parsedStart = classData.startDate
        ? new Date(classData.startDate.replace(/-/g, '/'))
        : undefined;
      const parsedEnd = classData.endDate
        ? new Date(classData.endDate.replace(/-/g, '/'))
        : undefined;
      setStartDate(
        parsedStart && !Number.isNaN(parsedStart.getTime())
          ? parsedStart
          : undefined
      );
      setEndDate(
        parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? parsedEnd : undefined
      );
    }
  }, [isOpen, classData]);

  const handleSubjectToggle = (subjectTitle: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subjectTitle)
        ? prev.filter((s) => s !== subjectTitle)
        : [...prev, subjectTitle]
    );
  };

  const handleAddCustomSubject = () => {
    const trimmed = customSubjectInput.trim();
    if (!trimmed) return;
    if (!selectedSubjects.includes(trimmed)) {
      setSelectedSubjects((prev) => [...prev, trimmed]);
    }
    setCustomSubjectInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || selectedSubjects.length === 0 || !schoolName || !startDate || !endDate) {
      toast({
        title: 'Campos Incompletos',
        description: 'Por favor, preencha todos os detalhes.',
        variant: 'destructive',
      });
      return;
    }

    const updatedClass = {
      ...classData,
      name,
      subjects: selectedSubjects,
      schoolName,
      startDate: format(startDate, 'yyyy-MM-dd'),
      endDate: format(endDate, 'yyyy-MM-dd'),
    };

    onSave(updatedClass);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Editar Turma</DialogTitle>
            <DialogDescription>
              Atualize o nome ou o vínculo de disciplinas desta turma.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="school" className="text-right">
                Escola
              </Label>
              <Input
                id="school"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Nome da Escola"
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Nome
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Matemática 101"
                className="col-span-3"
                required
              />
            </div>

            <div className="grid grid-cols-4 items-start gap-4">
              <Label className="text-right pt-2">
                Disciplinas
              </Label>
              <div className="col-span-3 space-y-2">
                 <ScrollArea className="h-[160px] w-full rounded-md border p-3">
                    <div className="space-y-2.5">
                        {availableSubjects.map((subjectTitle, idx) => (
                            <div key={subjectTitle} className="flex items-center space-x-2">
                                <Checkbox 
                                    id={`edit-subject-${idx}`} 
                                    checked={selectedSubjects.includes(subjectTitle)}
                                    onCheckedChange={() => handleSubjectToggle(subjectTitle)}
                                />
                                <label
                                    htmlFor={`edit-subject-${idx}`}
                                    className="text-sm font-medium leading-none cursor-pointer"
                                >
                                    {subjectTitle}
                                </label>
                            </div>
                        ))}
                    </div>
                 </ScrollArea>
                 <div className="flex items-center gap-2">
                   <Input
                     value={customSubjectInput}
                     onChange={(e) => setCustomSubjectInput(e.target.value)}
                     onKeyDown={(e) => {
                       if (e.key === 'Enter') {
                         e.preventDefault();
                         handleAddCustomSubject();
                       }
                     }}
                     placeholder="Adicionar outra disciplina..."
                     className="h-8 text-xs"
                   />
                   <Button
                     type="button"
                     variant="outline"
                     size="sm"
                     onClick={handleAddCustomSubject}
                     className="h-8 px-2.5 text-xs gap-1 shrink-0"
                   >
                     <Plus className="h-3.5 w-3.5" />
                     Adicionar
                   </Button>
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-date">Início</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="start-date"
                        type="button"
                        variant={'outline'}
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !startDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate ? (
                          format(startDate, 'P', { locale: ptBR })
                        ) : (
                          <span>Selecione</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={setStartDate}
                        initialFocus
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-date">Fim</Label>
                   <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="end-date"
                        type="button"
                        variant={'outline'}
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !endDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {endDate ? (
                          format(endDate, 'P', { locale: ptBR })
                        ) : (
                          <span>Selecione</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={setEndDate}
                        disabled={(date) =>
                          startDate ? date < startDate : false
                        }
                        initialFocus
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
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
            >
              Salvar Alterações
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
