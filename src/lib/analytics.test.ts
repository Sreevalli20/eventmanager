import { describe, it, expect } from 'vitest';
import {
  categoryDistribution,
  computeEventStats,
  eventPerformance,
  participantStats,
  registrationTrends,
} from './analytics';
import { AttendanceRecord, EventItem, Participant, Registration } from '@/types';

function ev(over: Partial<EventItem>): EventItem {
  return {
    id: 'e1',
    title: 'Event',
    description: 'desc',
    category: 'meetup',
    startDateTime: '2026-01-10T10:00',
    endDateTime: '2026-01-10T12:00',
    venue: 'Hall',
    capacity: 10,
    imageKey: 'default',
    status: 'published',
    registrationDeadline: '2026-01-09T10:00',
    isDemo: false,
    createdAt: '2026-01-01T00:00',
    updatedAt: '2026-01-01T00:00',
    ...over,
  };
}

describe('computeEventStats', () => {
  const now = new Date('2026-01-05T00:00');
  it('counts statuses correctly', () => {
    const events = [
      ev({ id: 'a', status: 'published', startDateTime: '2026-01-10T10:00' }),
      ev({ id: 'b', status: 'published', startDateTime: '2026-01-01T10:00' }),
      ev({ id: 'c', status: 'completed' }),
      ev({ id: 'd', status: 'draft' }),
      ev({ id: 'e', status: 'cancelled' }),
    ];
    const stats = computeEventStats(events, [], [], now);
    expect(stats.totalEvents).toBe(5);
    expect(stats.upcomingEvents).toBe(1);
    expect(stats.completedEvents).toBe(1);
    expect(stats.draftEvents).toBe(1);
    expect(stats.cancelledEvents).toBe(1);
  });

  it('computes registration counts and attendance rate', () => {
    const events = [ev({ id: 'c', status: 'completed' }), ev({ id: 'u' })];
    const regs: Registration[] = [
      { id: 'r1', eventId: 'c', participantId: 'p1', status: 'registered', registeredAt: '2026-01-01T00:00' },
      { id: 'r2', eventId: 'c', participantId: 'p2', status: 'cancelled', registeredAt: '2026-01-01T00:00' },
      { id: 'r3', eventId: 'u', participantId: 'p3', status: 'registered', registeredAt: '2026-01-01T00:00' },
    ];
    const att: AttendanceRecord[] = [
      { id: 'a1', eventId: 'c', participantId: 'p1', status: 'present' },
      { id: 'a2', eventId: 'c', participantId: 'p2', status: 'absent' },
      { id: 'a3', eventId: 'u', participantId: 'p3', status: 'present' }, // ignored: not completed
    ];
    const stats = computeEventStats(events, regs, att, now);
    expect(stats.totalRegistrations).toBe(3);
    expect(stats.activeRegistrations).toBe(2);
    // completed event only: 1 present of 2 marked = 50%
    expect(stats.attendanceRate).toBe(50);
  });
});

describe('registrationTrends', () => {
  it('buckets registrations and events by day', () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const events = [ev({ id: 'e1', createdAt: `${today}T10:00:00` })];
    const regs: Registration[] = [
      { id: 'r1', eventId: 'e1', participantId: 'p1', status: 'registered', registeredAt: `${today}T09:00:00` },
      { id: 'r2', eventId: 'e1', participantId: 'p2', status: 'registered', registeredAt: '2020-01-01T00:00:00' },
    ];
    const trends = registrationTrends(events, regs, 7);
    expect(trends).toHaveLength(7);
    const todayBucket = trends.find((t) => t.date === today)!;
    expect(todayBucket.registrations).toBe(1);
    expect(todayBucket.events).toBe(1);
    const total = trends.reduce((s, t) => s + t.registrations, 0);
    expect(total).toBe(1);
  });
});

describe('categoryDistribution', () => {
  it('groups events by category', () => {
    const events = [
      ev({ category: 'conference' }),
      ev({ category: 'conference' }),
      ev({ category: 'sports' }),
    ];
    const dist = categoryDistribution(events);
    expect(dist.find((d) => d.name === 'Conference')?.value).toBe(2);
    expect(dist.find((d) => d.name === 'Sports')?.value).toBe(1);
  });
});

describe('eventPerformance', () => {
  it('computes utilization and attendance', () => {
    const e = ev({ id: 'e1', capacity: 10, status: 'completed' });
    const regs: Registration[] = Array.from({ length: 5 }, (_, i) => ({
      id: `r${i}`, eventId: 'e1', participantId: `p${i}`, status: 'registered' as const, registeredAt: '2026-01-01T00:00',
    }));
    regs.push({ id: 'rx', eventId: 'e1', participantId: 'px', status: 'cancelled', registeredAt: '2026-01-01T00:00' });
    const att: AttendanceRecord[] = [
      { id: 'a1', eventId: 'e1', participantId: 'p0', status: 'present' },
      { id: 'a2', eventId: 'e1', participantId: 'p1', status: 'absent' },
    ];
    const [perf] = eventPerformance([e], regs, att);
    expect(perf.registrations).toBe(5); // cancelled excluded
    expect(perf.utilization).toBe(50);
    expect(perf.attendanceRate).toBe(50);
  });
});

describe('participantStats', () => {
  it('counts registrations and attendance per participant', () => {
    const ps: Participant[] = [{ id: 'p1', name: 'A', email: 'a@x.com' }];
    const regs: Registration[] = [
      { id: 'r1', eventId: 'e1', participantId: 'p1', status: 'registered', registeredAt: '' },
      { id: 'r2', eventId: 'e2', participantId: 'p1', status: 'cancelled', registeredAt: '' },
    ];
    const att: AttendanceRecord[] = [{ id: 'a1', eventId: 'e1', participantId: 'p1', status: 'present' }];
    const [s] = participantStats(ps, regs, att);
    expect(s.registrations).toBe(1);
    expect(s.attended).toBe(1);
  });
});
