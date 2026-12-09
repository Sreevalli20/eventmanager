import { describe, it, expect } from 'vitest';
import { eventToICS } from './export';
import { eventsToCSV, registrationsToCSV } from './export';

describe('eventToICS', () => {
  it('produces a valid VEVENT', () => {
    const ics = eventToICS({
      title: 'Launch, Party',
      description: 'A test event',
      startDateTime: '2026-07-01T18:00',
      endDateTime: '2026-07-01T21:00',
      venue: 'City Hall',
    });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Launch Party'); // commas stripped
    expect(ics).toContain('LOCATION:City Hall');
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('CSV exports', () => {
  it('eventsToCSV emits header and rows', () => {
    const csv = eventsToCSV([
      {
        title: 'E1', category: 'Conference', status: 'published',
        start: 'Jul 1', end: 'Jul 1', venue: 'Hall', capacity: 10, registrations: 5,
      },
    ]);
    expect(csv.split('\r\n')[0]).toContain('Title');
    expect(csv).toContain('E1');
    expect(csv).toContain('Conference');
  });

  it('registrationsToCSV escapes commas in names', () => {
    const csv = registrationsToCSV([
      { name: 'Doe, John', email: 'j@x.com', organization: 'Acme', status: 'registered', registeredAt: 'Jan 1' },
    ]);
    expect(csv).toContain('"Doe, John"');
  });
});
