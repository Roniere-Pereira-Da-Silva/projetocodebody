'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ClassData, User as UserType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { mockCourses } from '@/lib/data';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

type AddClassDialogProps = {
  onAddClass: (
    newClass: Omit<
      ClassData,
      'id' | 'students' | 'contents' | 'attendance' | 'teacherId'
    > & { teacherId?: string }
  ) => void;
  teachers?: UserType[];
};

export function AddClassDialog({
  onAddClass,
  teachers = [],
}: AddClassDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [schoolName, setSchoolName] = useState('');
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const { toast } = useToast();

  const handleSubjectToggle = (subjectTitle: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subjectTitle)
        ? prev.filter((s) => s !== subjectTitle)
        : [...prev, subjectTitle]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !name ||
      selectedSubjects.length === 0 ||
      !schoolName ||
      !startDate ||
      !endDate
    ) {
      toast({
        title: 'Campos incompletos',
        description:
          'Preencha todos os campos e selecione ao menos uma disciplina.',
        variant: 'destructive',
      });
      return;
    }
    onAddClass({
      name,
      subjects: selectedSubjects,
      schoolName,
      startDate: format(startDate, 'yyyy-MM-dd'),
      endDate: format(endDate, 'yyyy-MM-dd'),
      teacherId: selectedTeacherId || undefined,
    });
    setIsOpen(false);
    setName('');
    setSelectedSubjects([]);
    setSchoolName('');
    setStartDate(undefined);
    setEndDate(undefined);
    setSelectedTeacherId('');
  };

  const isAdmin = teachers.length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          <span>Nova turma</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[540px] rounded-xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="font-headline text-xl font-bold">
              Nova turma
            </DialogTitle>
            <DialogDescription>
              Vincule as disciplinas e defina o período letivo da turma.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="school">Unidade escolar</Label>
                <Input
                  id="school"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Nome da escola"
                  className="h-10 bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome da turma</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: 9º Ano A — Tecnologia"
                  className="h-10 bg-background"
                  required
                />
              </div>
            </div>

            {isAdmin && (
              <div className="space-y-1.5">
                <Label htmlFor="teacher">Professor responsável</Label>
                <Select
                  value={selectedTeacherId}
                  onValueChange={setSelectedTeacherId}
                  required
                >
                  <SelectTrigger id="teacher" className="h-10 bg-background">
                    <SelectValue placeholder="Selecione o docente responsável" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} ({t.discipline || 'Geral'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Disciplinas</Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {selectedSubjects.length}{' '}
                  {selectedSubjects.length === 1
                    ? 'selecionada'
                    : 'selecionadas'}
                </span>
              </div>
              <ScrollArea className="h-[144px] w-full rounded-lg border border-border bg-muted/30 p-3">
                <div className="space-y-2.5">
                  {mockCourses.map((course) => (
                    <div
                      key={course.id}
                      className="flex items-center space-x-2.5"
                    >
                      <Checkbox
                        id={`subject-${course.id}`}
                        checked={selectedSubjects.includes(course.titulo)}
                        onCheckedChange={() =>
                          handleSubjectToggle(course.titulo)
                        }
                      />
                      <label
                        htmlFor={`subject-${course.id}`}
                        className="text-sm leading-none cursor-pointer text-foreground"
                      >
                        {course.titulo}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="start-date">Data de início</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="start-date"
                      type="button"
                      variant="outline"
                      className={cn(
                        'w-full h-10 justify-start text-left font-normal bg-background',
                        !startDate && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? (
                        format(startDate, 'dd/MM/yyyy', { locale: ptBR })
                      ) : (
                        <span>Selecionar</span>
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
              <div className="space-y-1.5">
                <Label htmlFor="end-date">Data de término</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="end-date"
                      type="button"
                      variant="outline"
                      className={cn(
                        'w-full h-10 justify-start text-left font-normal bg-background',
                        !endDate && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? (
                        format(endDate, 'dd/MM/yyyy', { locale: ptBR })
                      ) : (
                        <span>Selecionar</span>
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
              Criar turma
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
