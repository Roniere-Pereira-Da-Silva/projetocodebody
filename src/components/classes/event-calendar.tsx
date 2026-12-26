
'use client';

import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import type { EventInput, DateSelectArg, EventClickArg, DatesSetArg } from '@fullcalendar/core';
import ptBrLocale from '@fullcalendar/core/locales/pt-br';

interface EventCalendarProps {
  events: EventInput[];
  onDateSelect: (selectInfo: DateSelectArg) => void;
  onEventClick: (clickInfo: EventClickArg) => void;
  onDatesSet: (arg: DatesSetArg) => void;
}

export function EventCalendar({
  events,
  onDateSelect,
  onEventClick,
  onDatesSet,
}: EventCalendarProps) {
  return (
    <div className="calendar-container text-sm">
      <style jsx global>{`
        .fc {
          --fc-border-color: hsl(var(--border));
          --fc-daygrid-event-dot-width: 8px;
          --fc-list-event-dot-width: 10px;
          --fc-event-bg-color: hsl(var(--primary));
          --fc-event-border-color: hsl(var(--primary));
          --fc-event-text-color: hsl(var(--primary-foreground));
          --fc-button-bg-color: hsl(var(--primary));
          --fc-button-text-color: hsl(var(--primary-foreground));
          --fc-button-border-color: hsl(var(--primary));
          --fc-button-hover-bg-color: hsl(var(--primary) / 0.9);
          --fc-button-hover-border-color: hsl(var(--primary) / 0.9);
          --fc-button-active-bg-color: hsl(var(--primary) / 0.9);
          --fc-button-active-border-color: hsl(var(--primary) / 0.9);
          --fc-today-bg-color: hsl(var(--accent) / 0.1);
          --fc-page-bg-color: hsl(var(--background));
          --fc-neutral-bg-color: hsl(var(--muted));
        }
        .fc .fc-bg-event {
            opacity: 0.5;
        }
        .fc .fc-button-primary:not(:disabled).fc-button-active,
        .fc .fc-button-primary:not(:disabled):active {
          background-color: hsl(var(--accent));
          border-color: hsl(var(--accent));
          color: hsl(var(--accent-foreground));
        }
        .fc .fc-toolbar-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: hsl(var(--primary));
        }
      `}</style>
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
        }}
        initialView="dayGridMonth"
        weekends={true}
        events={events}
        selectable={true}
        selectMirror={true}
        dayMaxEvents={true}
        select={onDateSelect}
        eventClick={onEventClick}
        datesSet={onDatesSet}
        locale={ptBrLocale}
        buttonText={{
          today:    'Hoje',
          month:    'Mês',
          week:     'Semana',
          day:      'Dia',
          list:     'Lista'
        }}
      />
    </div>
  );
}
