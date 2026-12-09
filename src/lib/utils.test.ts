import { describe, it, expect, beforeEach } from 'vitest';
import {
  clamp,
  csvEscape,
  daysUntil,
  formatDate,
  formatDateTime,
  getDateFormatPref,
  getWeekStartPref,
  hashString,
  parseCSVLine,
  pct,
  toCSV,
  toISODateTime,
  uid,
} from './utils';

describe('uid', () => {
  it('generates unique prefixed ids', () => {
    const a = uid('e');
    const b = uid('e');
    expect(a).not.toBe(b);
    expect(a.startsWith('e_')).toBe(true);
  });
});

describe('pct', () => {
  it('computes percentages', () => {
    expect(pct(1, 4)).toBe(25);
    expect(pct(0, 10)).toBe(0);
    expect(pct(5, 0)).toBe(0);
    expect(pct(2, 3)).toBe(67);
  });
});

describe('toISODateTime', () => {
  it('formats local datetime as ISO without timezone', () => {
    const d = new Date(2026, 0, 5, 9, 7);
    expect(toISODateTime(d)).toBe('2026-01-05T09:07');
  });
});

describe('daysUntil', () => {
  it('returns ceil days difference', () => {
    const now = new Date(2026, 0, 1, 12);
    expect(daysUntil('2026-01-03T00:00', now)).toBe(2);
    expect(daysUntil('2026-01-01T13:00', now)).toBe(1);
    expect(daysUntil('2025-12-31T00:00', now)).toBe(-1);
  });
});

describe('clamp', () => {
  it('clamps within bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('csv helpers', () => {
  it('escapes values containing commas, quotes, newlines', () => {
    expect(csvEscape('plain')).toBe('plain');
    expect(csvEscape('a,b')).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
    expect(csvEscape('line\nbreak')).toBe('"line\nbreak"');
    expect(csvEscape(null)).toBe('');
    expect(csvEscape(undefined)).toBe('');
  });

  it('builds CSV with headers', () => {
    const csv = toCSV(['A', 'B'], [['1', 'x,y'], ['2', 'z']]);
    expect(csv).toBe('A,B\r\n1,"x,y"\r\n2,z');
  });

  it('parses quoted CSV lines', () => {
    expect(parseCSVLine('a,b,c')).toEqual(['a', 'b', 'c']);
    expect(parseCSVLine('"a,b",c,"d""e"')).toEqual(['a,b', 'c', 'd"e']);
    expect(parseCSVLine('name,"Doe, John",x')).toEqual(['name', 'Doe, John', 'x']);
  });
});

describe('hashString', () => {
  it('is deterministic', () => {
    expect(hashString('abc')).toBe(hashString('abc'));
    expect(hashString('abc')).not.toBe(hashString('abd'));
  });
});

describe('preference readers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to medium date format and Sunday week start', () => {
    expect(getDateFormatPref()).toBe('medium');
    expect(getWeekStartPref()).toBe(0);
  });

  it('reads JSON-encoded preferences written by useLocalStorage', () => {
    localStorage.setItem('eventflow-date-format', JSON.stringify('short'));
    localStorage.setItem('eventflow-week-start', JSON.stringify('mon'));
    expect(getDateFormatPref()).toBe('short');
    expect(getWeekStartPref()).toBe(1);
  });

  it('falls back on invalid values', () => {
    localStorage.setItem('eventflow-date-format', JSON.stringify('banana'));
    localStorage.setItem('eventflow-week-start', '"tuesday"');
    expect(getDateFormatPref()).toBe('medium');
    expect(getWeekStartPref()).toBe(0);
  });

  it('formatDate honors the stored preference', () => {
    const iso = '2026-12-09T10:00';
    const medium = formatDate(iso);
    const dtMedium = formatDateTime(iso);
    localStorage.setItem('eventflow-date-format', JSON.stringify('short'));
    expect(formatDate(iso)).not.toBe(medium);
    expect(formatDateTime(iso)).not.toBe(dtMedium);
  });
});
