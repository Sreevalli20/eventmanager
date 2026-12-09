import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '@/lib/analytics';
import { EventItem, EventCategory } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { EventThumb } from '@/features/events/EventForm';
import { eventToICS } from '@/storage/export';
import { downloadText, formatTime, getWeekStartPref, pct } from '@/lib/utils';
import { activeRegCount } from '@/lib/analytics';

const WEEKDAYS_SUN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarPage() {
  const { events, registrations, pushToast } = useApp();
  const [cursor, setCursor] = React.useState(() => new Date());
  const [catFilter, setCatFilter] = React.useState<'all' | EventCategory>('all');
  const [selectedDay, setSelectedDay] = React.useState<Date | null>(null);
  const [selectedEvent, setSelectedEvent] = React.useState<EventItem | null>(null);
  const weekStartsOn = getWeekStartPref();
  const weekdays = weekStartsOn === 1 ? WEEKDAYS_MON : WEEKDAYS_SUN;

  const monthStart = startOfMonth(cursor);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn }),
    end: endOfWeek(endOfMonth(monthStart), { weekStartsOn }),
  });

  const filtered = events.filter((e) => catFilter === 'all' || e.category === catFilter);
  const eventsOn = (day: Date) =>
    filtered.filter((e) => isSameDay(new Date(e.startDateTime), day));

  const exportAllICS = () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//EventFlow//EN',
      ...filtered
        .filter((e) => e.status !== 'cancelled')
        .flatMap((e) => {
          const toICS = (s: string) => new Date(s).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
          return [
            'BEGIN:VEVENT',
            `UID:${e.id}@eventflow`,
            `DTSTAMP:${toICS(new Date().toISOString())}`,
            `DTSTART:${toICS(e.startDateTime)}`,
            `DTEND:${toICS(e.endDateTime)}`,
            `SUMMARY:${e.title.replace(/[,;]/g, '')}`,
            `LOCATION:${e.venue.replace(/[,;]/g, '')}`,
            'END:VEVENT',
          ];
        }),
      'END:VCALENDAR',
    ].join('\r\n');
    downloadText('eventflow-calendar.ics', ics, 'text/calendar');
    pushToast({ title: 'Calendar exported', description: `${filtered.length} events in .ics file.`, variant: 'success' });
  };

  const selectedEvents = selectedDay ? eventsOn(selectedDay) : [];

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Your events across months — click a day to see details."
        actions={
          <>
            <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value as typeof catFilter)} className="w-44" aria-label="Filter by category">
              <option value="all">All categories</option>
              {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </Select>
            <Button variant="outline" onClick={exportAllICS} disabled={filtered.length === 0}>
              <Download className="h-4 w-4" /> Export .ics
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">{format(cursor, 'MMMM yyyy')}</h2>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" onClick={() => setCursor(subMonths(cursor, 1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>Today</Button>
              <Button variant="outline" size="icon" onClick={() => setCursor(addMonths(cursor, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekdays.map((d) => (
              <div key={d} className="py-1 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">{d}</div>
            ))}
            {days.map((day) => {
              const dayEvents = eventsOn(day);
              const inMonth = isSameMonth(day, cursor);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDay(day)}
                  className={`flex min-h-[64px] flex-col items-start gap-1 rounded-lg border p-1.5 text-left transition-colors sm:min-h-[88px] ${
                    isToday(day)
                      ? 'border-primary bg-primary/5'
                      : selectedDay && isSameDay(day, selectedDay)
                        ? 'border-primary/60 bg-accent'
                        : inMonth
                          ? 'border-transparent bg-card hover:border-border hover:bg-muted/50'
                          : 'border-transparent bg-muted/30 text-muted-foreground'
                  }`}
                  aria-label={`${format(day, 'MMMM d, yyyy')}${dayEvents.length ? `, ${dayEvents.length} event(s)` : ''}`}
                  aria-pressed={selectedDay ? isSameDay(day, selectedDay) : false}
                >
                  <span className={`text-xs font-medium ${isToday(day) ? 'text-primary' : ''}`}>{format(day, 'd')}</span>
                  <div className="flex w-full flex-col gap-0.5">
                    {dayEvents.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        className="truncate rounded px-1 py-0.5 text-[10px] font-medium text-white"
                        style={{ background: CATEGORY_COLORS[e.category] }}
                      >
                        {format(new Date(e.startDateTime), 'h:mm a')} {e.title}
                      </span>
                    ))}
                    {dayEvents.length > 3 && (
                      <span className="px-1 text-[10px] text-muted-foreground">+{dayEvents.length - 3} more</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-3 border-t pt-3">
            {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((c) => (
              <span key={c} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CATEGORY_COLORS[c] }} />
                {CATEGORY_LABELS[c]}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Day detail dialog */}
      <Dialog
        open={Boolean(selectedDay)}
        onClose={() => setSelectedDay(null)}
        title={selectedDay ? format(selectedDay, 'EEEE, MMMM d, yyyy') : ''}
        description={selectedEvents.length ? `${selectedEvents.length} event(s) on this day` : 'No events scheduled'}
      >
        <div className="space-y-3">
          {selectedEvents.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing scheduled — enjoy the free day.</p>
          )}
          {selectedEvents.map((e) => {
            const regs = activeRegCount(registrations.filter((r) => r.eventId === e.id));
            return (
              <button
                key={e.id}
                onClick={() => { setSelectedEvent(e); setSelectedDay(null); }}
                className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
              >
                <EventThumb imageKey={e.imageKey} className="h-12 w-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{e.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatTime(e.startDateTime)} · {CATEGORY_LABELS[e.category]} · {regs}/{e.capacity}
                  </p>
                </div>
                <Badge variant={e.status === 'published' ? 'success' : e.status === 'completed' ? 'default' : e.status === 'cancelled' ? 'destructive' : 'secondary'}>
                  {e.status}
                </Badge>
              </button>
            );
          })}
        </div>
      </Dialog>

      {/* Event quick view */}
      <Dialog
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title ?? ''}
        description={selectedEvent ? `${CATEGORY_LABELS[selectedEvent.category]} · ${format(new Date(selectedEvent.startDateTime), 'PPP p')}` : undefined}
        footer={
          selectedEvent ? (
            <>
              <Button variant="outline" onClick={() => {
                if (selectedEvent) downloadText(`${selectedEvent.title}.ics`, eventToICS(selectedEvent), 'text/calendar');
                pushToast({ title: '.ics downloaded', variant: 'success' });
              }}>
                <Download className="h-4 w-4" /> Add to calendar
              </Button>
              <Button asChild><Link to={`/app/events/${selectedEvent.id}`}>Open event</Link></Button>
            </>
          ) : undefined
        }
      >
        {selectedEvent && (
          <div className="space-y-3 text-sm">
            <EventThumb imageKey={selectedEvent.imageKey} className="h-32 w-full rounded-lg" />
            <p className="text-muted-foreground">{selectedEvent.description.slice(0, 300)}{selectedEvent.description.length > 300 ? '…' : ''}</p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><p className="text-muted-foreground">Venue</p><p className="font-medium">{selectedEvent.venue}</p></div>
              <div><p className="text-muted-foreground">Capacity used</p><p className="font-medium">{pct(activeRegCount(registrations.filter((r) => r.eventId === selectedEvent.id)), selectedEvent.capacity)}%</p></div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
