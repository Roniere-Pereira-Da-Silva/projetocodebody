
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import type {
  DateSelectArg,
  EventClickArg,
  EventInput,
  DatesSetArg,
} from '@fullcalendar/core';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { EventCalendar } from '@/components/classes/event-calendar';
import { EventDialog } from '@/components/classes/event-dialog';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User, ClassContent } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { getHolidays } from '@/ai/flows/get-holidays-flow';
import { Loader2, CalendarDays } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SchedulePage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventInput | null>(null);
  const { toast } = useToast();

  const [holidays, setHolidays] = useState<EventInput[]>([]);
  const [isLoadingHolidays, setIsLoadingHolidays] = useState(false);
  const [currentDateRange, setCurrentDateRange] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  });

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
    setLoading(false);
  }, []);
  
  const availableClasses = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin' || currentUser.accountType === 'individual') {
      return classes;
    }
    return classes.filter(c => c.teacherId === currentUser.id);
  }, [classes, currentUser]);

  useEffect(() => {
    if (availableClasses.length > 0 && !selectedClassId) {
      setSelectedClassId(availableClasses[0].id);
    }
  }, [availableClasses, selectedClassId]);


  const fetchHolidays = useCallback(async (year: number, month: number) => {
    setIsLoadingHolidays(true);
    try {
      const result = await getHolidays({ year, month });
      const holidayEvents = result.holidays.map(h => ({
        id: `holiday-${h.date}`,
        title: h.name,
        start: h.date,
        allDay: true,
        display: 'background',
        color: 'hsl(var(--muted))',
        extendedProps: { type: 'Holiday' }
      }));
      setHolidays(holidayEvents);
    } catch (error) {
      console.error("Failed to fetch holidays:", error);
    } finally {
      setIsLoadingHolidays(false);
    }
  }, []);

  useEffect(() => {
    fetchHolidays(currentDateRange.year, currentDateRange.month);
  }, [currentDateRange, fetchHolidays]);

  const handleDatesSet = (arg: DatesSetArg) => {
    const newDate = arg.view.currentStart;
    const newYear = newDate.getFullYear();
    const newMonth = newDate.getMonth() + 1;
    if (newYear !== currentDateRange.year || newMonth !== currentDateRange.month) {
      setCurrentDateRange({ year: newYear, month: newMonth });
    }
  };

  const selectedClassContents = useMemo(() => {
    const sClass = classes.find(c => c.id === selectedClassId);
    return sClass ? sClass.contents : [];
  }, [classes, selectedClassId]);

  const events: EventInput[] = useMemo(() => {
    const classEvents = selectedClassContents.map((c) => ({
      id: c.id,
      title: c.title,
      start: c.start,
      end: c.end,
      color: c.color,
      extendedProps: {
        description: c.description,
        type: c.type,
        lane: c.lane,
        schoolYear: c.schoolYear,
        subject: c.subject,
        theme: c.theme,
        knowledgeObject: c.knowledgeObject,
        learningExpectation: c.learningExpectation,
        strategies: c.strategies,
        methodology: c.methodology,
        materialsUsed: c.materialsUsed,
        activityStructure: c.activityStructure,
        evaluation: c.evaluation,
      },
    }));
    return [...classEvents, ...holidays];
  }, [selectedClassContents, holidays]);

  const handleDateSelect = (selectInfo: DateSelectArg) => {
    if (!selectedClassId) {
       toast({ title: 'Selecione uma turma', description: 'Por favor, selecione uma turma antes de adicionar um evento.', variant: 'destructive' });
       return;
    }
    setSelectedEvent({
      start: selectInfo.startStr,
      end: selectInfo.endStr,
    });
    setDialogOpen(true);
  };

  const handleEventClick = (clickInfo: EventClickArg) => {
    if (clickInfo.event.extendedProps.type === 'Holiday') {
      clickInfo.jsEvent.preventDefault();
      return;
    }
    setSelectedEvent({
      id: clickInfo.event.id,
      title: clickInfo.event.title,
      start: clickInfo.event.startStr,
      end: clickInfo.event.endStr,
      color: clickInfo.event.backgroundColor,
      extendedProps: { ...clickInfo.event.extendedProps },
    });
    setDialogOpen(true);
  };

  const handleSave = (eventData: Omit<ClassContent, 'id'>, id?: string) => {
    setClasses(prevClasses => prevClasses.map(c => {
        if (c.id === selectedClassId) {
            let newContents;
            if (id) {
                newContents = c.contents.map(cont => cont.id === id ? { ...cont, ...eventData, id } : cont);
            } else {
                const newContent = { ...eventData, id: `content-${Date.now()}` };
                newContents = [...c.contents, newContent];
            }
            return { ...c, contents: newContents };
        }
        return c;
    }));

    toast({
      title: 'Planejamento Salvo!',
      description: `"${eventData.title}" foi adicionado à agenda da turma.`,
    });
    setDialogOpen(false);
    setSelectedEvent(null);
  };

  const handleDelete = (id: string) => {
     setClasses(prevClasses => prevClasses.map(c => {
        if (c.id === selectedClassId) {
            return { ...c, contents: c.contents.filter(cont => cont.id !== id) };
        }
        return c;
    }));
    setDialogOpen(false);
    setSelectedEvent(null);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedEvent(null);
  };

  if (loading) {
     return <div className="container mx-auto p-8"><Skeleton className="h-[600px] w-full" /></div>;
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8 flex flex-col h-full space-y-6">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between bg-card p-6 rounded-2xl border shadow-sm">
          <div className="flex items-center gap-4">
              <div className="bg-primary/10 p-3 rounded-xl">
                  <CalendarDays className="h-8 w-8 text-primary" />
              </div>
              <div>
                  <h1 className="font-headline text-3xl font-bold text-primary">Agenda Pedagógica</h1>
                  <p className="text-muted-foreground text-sm">Planeje suas aulas usando os tópicos oficiais da disciplina.</p>
              </div>
          </div>
          
          <div className="flex items-center gap-4">
              {isLoadingHolidays && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
              <div className="w-[320px]">
                <Label htmlFor="class-selector" className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Turma Selecionada</Label>
                <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                  <SelectTrigger id="class-selector" className="h-10 bg-background">
                    <SelectValue placeholder="Escolha uma turma..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableClasses.map((c) => {
                      const subjects = c.subjects || [];
                      return (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} {subjects.length > 0 ? `• ${subjects.join(', ')}` : ''}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
          </div>
      </header>

      <Card className="flex-1 overflow-hidden border-none shadow-none bg-transparent">
        <CardContent className="p-0 h-full bg-card rounded-2xl border shadow-sm overflow-hidden">
          {availableClasses.length > 0 ? (
              <div className="p-6 h-full">
                <EventCalendar
                    events={events}
                    onDateSelect={handleDateSelect}
                    onEventClick={handleEventClick}
                    onDatesSet={handleDatesSet}
                />
              </div>
          ): (
              <div className="flex h-96 flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-card text-center m-6">
                  <h2 className="text-xl font-semibold">Nenhuma turma para planejar</h2>
                  <p className="mt-1 text-muted-foreground">Adicione uma turma para liberar o calendário.</p>
              </div>
          )}
        </CardContent>
      </Card>
      
      <EventDialog
        isOpen={dialogOpen}
        onOpenChange={handleDialogClose}
        event={selectedEvent}
        onSave={handleSave}
        onDelete={handleDelete}
        classId={selectedClassId}
      />
    </div>
  );
}
