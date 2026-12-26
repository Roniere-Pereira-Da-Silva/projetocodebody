
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import type { ClassContent } from '@/lib/types';
import { EventCalendar } from './event-calendar';
import { EventDialog } from './event-dialog';
import type {
  DateSelectArg,
  EventClickArg,
  EventInput,
  DatesSetArg,
} from '@fullcalendar/core';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getHolidays } from '@/ai/flows/get-holidays-flow';
import { Loader2, Calendar } from 'lucide-react';

type ContentTabProps = {
  contents: ClassContent[];
  onAddContent: (content: Omit<ClassContent, 'id'>) => void;
  onEditContent: (updatedContent: ClassContent) => void;
  onDeleteContent: (contentId: string) => void;
  classId?: string;
};

export function ContentTab({
  contents,
  onAddContent,
  onEditContent,
  onDeleteContent,
  classId,
}: ContentTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventInput | null>(null);
  const { toast } = useToast();
  
  const [holidays, setHolidays] = useState<EventInput[]>([]);
  const [isLoadingHolidays, setIsLoadingHolidays] = useState(false);
  const [currentDateRange, setCurrentDateRange] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  });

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


  const events: EventInput[] = useMemo(() => {
    const classEvents = contents.map((c) => ({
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
  }, [contents, holidays]);


  const handleDateSelect = (selectInfo: DateSelectArg) => {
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

  const handleSave = (
    eventData: Omit<ClassContent, 'id'>,
    id: string | undefined
  ) => {
    if (id) {
      onEditContent({ ...eventData, id });
    } else {
      onAddContent(eventData);
    }
    setDialogOpen(false);
    setSelectedEvent(null);
  };

  const handleDelete = (id: string) => {
    onDeleteContent(id);
    setDialogOpen(false);
    setSelectedEvent(null);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedEvent(null);
  };

  return (
    <>
      <Card className="border-none shadow-none bg-transparent">
        <CardHeader className="px-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                    <Calendar className="h-5 w-5 text-primary" />
                </div>
                <div>
                    <CardTitle className="text-xl">Agenda da Turma</CardTitle>
                    <CardDescription>
                    Gerencie os conteúdos e aulas específicas para este grupo de alunos.
                    </CardDescription>
                </div>
            </div>
            {isLoadingHolidays && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <div className="bg-card p-6 rounded-2xl border shadow-sm">
            <EventCalendar
                events={events}
                onDateSelect={handleDateSelect}
                onEventClick={handleEventClick}
                onDatesSet={handleDatesSet}
            />
          </div>
        </CardContent>
      </Card>
      <EventDialog
        isOpen={dialogOpen}
        onOpenChange={handleDialogClose}
        event={selectedEvent}
        onSave={handleSave}
        onDelete={handleDelete}
        classId={classId}
      />
    </>
  );
}
