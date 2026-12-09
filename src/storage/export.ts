import { toCSV, downloadText } from '@/lib/utils';
import { formatDateTime } from '@/lib/utils';

export function eventsToCSV(
  rows: { title: string; category: string; status: string; start: string; end: string; venue: string; capacity: number; registrations: number }[],
) {
  return toCSV(
    ['Title', 'Category', 'Status', 'Start', 'End', 'Venue', 'Capacity', 'Registrations'],
    rows.map((r) => [r.title, r.category, r.status, r.start, r.end, r.venue, r.capacity, r.registrations]),
  );
}

export function registrationsToCSV(
  rows: { name: string; email: string; organization: string; status: string; registeredAt: string }[],
) {
  return toCSV(
    ['Name', 'Email', 'Organization', 'Status', 'Registered At'],
    rows.map((r) => [r.name, r.email, r.organization, r.status, formatDateTime(r.registeredAt)]),
  );
}

export function attendanceToCSV(
  rows: { name: string; email: string; status: string; markedAt: string }[],
) {
  return toCSV(
    ['Name', 'Email', 'Attendance', 'Marked At'],
    rows.map((r) => [r.name, r.email, r.status, r.markedAt ? formatDateTime(r.markedAt) : '']),
  );
}

export function participantsToCSV(
  rows: { name: string; email: string; phone: string; organization: string; registrations: number }[],
) {
  return toCSV(
    ['Name', 'Email', 'Phone', 'Organization', 'Registrations'],
    rows.map((r) => [r.name, r.email, r.phone, r.organization, r.registrations]),
  );
}

export function downloadCSV(filename: string, csv: string) {
  downloadText(filename, csv, 'text/csv');
}

export function eventToICS(event: {
  title: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
  venue: string;
}): string {
  const fmt = (iso: string) => iso.replace(/[-:]/g, '').replace('T', 'T').slice(0, 15) + 'Z';
  // Local naive ISO -> treat as UTC for portability
  const toICS = (s: string) => {
    const d = new Date(s);
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };
  void fmt;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventFlow//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@eventflow`,
    `DTSTAMP:${toICS(new Date().toISOString())}`,
    `DTSTART:${toICS(event.startDateTime)}`,
    `DTEND:${toICS(event.endDateTime)}`,
    `SUMMARY:${event.title.replace(/[,;]/g, '')}`,
    `DESCRIPTION:${event.description.replace(/\n/g, ' ').slice(0, 200)}`,
    `LOCATION:${event.venue.replace(/[,;]/g, '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
