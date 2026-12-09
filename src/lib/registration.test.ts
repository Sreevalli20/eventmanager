import { describe, it, expect } from 'vitest';
import { canRegister, blockReasonMessage } from './registration';
import { EventItem, Registration } from '@/types';

const now = new Date('2026-06-01T00:00');
const baseEvent: EventItem = {
  id: 'e1',
  title: 'E',
  description: 'd',
  category: 'meetup',
  startDateTime: '2026-06-10T10:00',
  endDateTime: '2026-06-10T12:00',
  venue: 'V',
  capacity: 2,
  imageKey: 'default',
  status: 'published',
  registrationDeadline: '2026-06-05T10:00',
  isDemo: false,
  createdAt: '',
  updatedAt: '',
};

const reg = (over: Partial<Registration>): Registration => ({
  id: 'r', eventId: 'e1', participantId: 'p1', status: 'registered', registeredAt: '', ...over,
});

describe('canRegister', () => {
  it('allows valid registration', () => {
    expect(canRegister(baseEvent, [], 'p1', now)).toBeNull();
  });
  it('blocks drafts', () => {
    expect(canRegister({ ...baseEvent, status: 'draft' }, [], 'p1', now)).toBe('event-not-published');
  });
  it('blocks past events', () => {
    expect(canRegister({ ...baseEvent, startDateTime: '2026-05-01T10:00' }, [], 'p1', now)).toBe('event-past');
  });
  it('blocks expired deadlines', () => {
    expect(canRegister({ ...baseEvent, registrationDeadline: '2026-05-30T10:00' }, [], 'p1', now)).toBe('deadline-passed');
  });
  it('blocks duplicates', () => {
    const regs = [reg({ participantId: 'p1' })];
    expect(canRegister(baseEvent, regs, 'p1', now)).toBe('already-registered');
  });
  it('allows re-registration after cancellation', () => {
    const regs = [reg({ participantId: 'p1', status: 'cancelled' })];
    expect(canRegister(baseEvent, regs, 'p1', now)).toBeNull();
  });
  it('blocks at capacity', () => {
    const regs = [reg({ id: 'r1', participantId: 'p1' }), reg({ id: 'r2', participantId: 'p2' })];
    expect(canRegister(baseEvent, regs, 'p3', now)).toBe('at-capacity');
  });
  it('does not count cancelled toward capacity', () => {
    const regs = [
      reg({ id: 'r1', participantId: 'p1' }),
      reg({ id: 'r2', participantId: 'p2', status: 'cancelled' }),
    ];
    expect(canRegister(baseEvent, regs, 'p3', now)).toBeNull();
  });
});

describe('blockReasonMessage', () => {
  it('returns messages for each reason', () => {
    expect(blockReasonMessage('at-capacity')).toContain('capacity');
    expect(blockReasonMessage(null)).toBe('');
  });
});
