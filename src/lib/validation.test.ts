import { describe, it, expect } from 'vitest';
import { eventSchema, participantSchema } from './validation';

const valid = {
  title: 'Great Event',
  description: 'A sufficiently long description',
  category: 'conference' as const,
  venue: 'City Hall',
  capacity: 100,
  imageKey: 'default',
  startDateTime: '2026-07-01T18:00',
  endDateTime: '2026-07-01T21:00',
  registrationDeadline: '2026-06-28T18:00',
};

describe('eventSchema', () => {
  it('accepts valid data', () => {
    expect(eventSchema.safeParse(valid).success).toBe(true);
  });
  it('rejects short title', () => {
    expect(eventSchema.safeParse({ ...valid, title: 'ab' }).success).toBe(false);
  });
  it('rejects end before start', () => {
    expect(
      eventSchema.safeParse({ ...valid, endDateTime: '2026-07-01T10:00' }).success,
    ).toBe(false);
  });
  it('rejects deadline after start', () => {
    expect(
      eventSchema.safeParse({ ...valid, registrationDeadline: '2026-07-02T18:00' }).success,
    ).toBe(false);
  });
  it('rejects zero/negative capacity', () => {
    expect(eventSchema.safeParse({ ...valid, capacity: 0 }).success).toBe(false);
    expect(eventSchema.safeParse({ ...valid, capacity: -5 }).success).toBe(false);
  });
  it('rejects non-integer capacity', () => {
    expect(eventSchema.safeParse({ ...valid, capacity: 10.5 }).success).toBe(false);
  });
});

describe('participantSchema', () => {
  it('accepts minimal valid participant', () => {
    expect(participantSchema.safeParse({ name: 'Jane Doe', email: 'jane@example.com' }).success).toBe(true);
  });
  it('rejects invalid email', () => {
    expect(participantSchema.safeParse({ name: 'Jane', email: 'not-an-email' }).success).toBe(false);
  });
  it('rejects short name', () => {
    expect(participantSchema.safeParse({ name: 'J', email: 'j@x.com' }).success).toBe(false);
  });
});
