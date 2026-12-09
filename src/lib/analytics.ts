import {
  ActivityItem,
  AttendanceRecord,
  EventItem,
  EventCategory,
  Participant,
  Registration,
} from '@/types';
import { localDateKey, pct } from './utils';

export interface EventStats {
  totalEvents: number;
  upcomingEvents: number;
  completedEvents: number;
  draftEvents: number;
  cancelledEvents: number;
  totalRegistrations: number;
  activeRegistrations: number;
  attendanceRate: number; // present / marked across completed events
}

export function activeRegCount(regs: Registration[]): number {
  return regs.filter((r) => r.status === 'registered' || r.status === 'attended' || r.status === 'no-show').length;
}

export function computeEventStats(
  events: EventItem[],
  registrations: Registration[],
  attendance: AttendanceRecord[],
  now = new Date(),
): EventStats {
  const totalEvents = events.length;
  const upcomingEvents = events.filter(
    (e) => e.status === 'published' && new Date(e.startDateTime) > now,
  ).length;
  const completedEvents = events.filter((e) => e.status === 'completed').length;
  const draftEvents = events.filter((e) => e.status === 'draft').length;
  const cancelledEvents = events.filter((e) => e.status === 'cancelled').length;
  const totalRegistrations = registrations.length;
  const activeRegistrations = activeRegCount(registrations);
  const completedIds = new Set(events.filter((e) => e.status === 'completed').map((e) => e.id));
  const relevantAtt = attendance.filter((a) => completedIds.has(a.eventId));
  const marked = relevantAtt.filter((a) => a.status === 'present' || a.status === 'absent').length;
  const present = relevantAtt.filter((a) => a.status === 'present').length;
  const attendanceRate = pct(present, marked);
  return {
    totalEvents,
    upcomingEvents,
    completedEvents,
    draftEvents,
    cancelledEvents,
    totalRegistrations,
    activeRegistrations,
    attendanceRate,
  };
}

export interface RegistrationTrendPoint {
  date: string;
  label: string;
  registrations: number;
  events: number;
}

export function registrationTrends(
  events: EventItem[],
  registrations: Registration[],
  days = 30,
): RegistrationTrendPoint[] {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const buckets: RegistrationTrendPoint[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    buckets.push({
      date: localDateKey(d),
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      registrations: 0,
      events: 0,
    });
  }
  const index = new Map(buckets.map((b) => [b.date, b]));
  for (const r of registrations) {
    const b = index.get(localDateKey(r.registeredAt));
    if (b) b.registrations++;
  }
  for (const e of events) {
    const b = index.get(localDateKey(e.createdAt));
    if (b) b.events++;
  }
  return buckets;
}

export interface CategorySlice {
  name: string;
  value: number;
  fill: string;
}

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  conference: '#6366f1',
  workshop: '#0ea5e9',
  webinar: '#8b5cf6',
  meetup: '#10b981',
  social: '#f59e0b',
  sports: '#ef4444',
  other: '#64748b',
};

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  conference: 'Conference',
  workshop: 'Workshop',
  webinar: 'Webinar',
  meetup: 'Meetup',
  social: 'Social',
  sports: 'Sports',
  other: 'Other',
};

export function categoryDistribution(events: EventItem[]): CategorySlice[] {
  const counts = new Map<EventCategory, number>();
  for (const e of events) counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
  return (Object.keys(CATEGORY_LABELS) as EventCategory[])
    .filter((c) => counts.has(c))
    .map((c) => ({
      name: CATEGORY_LABELS[c],
      value: counts.get(c)!,
      fill: CATEGORY_COLORS[c],
    }));
}

export interface EventPerformance {
  event: EventItem;
  registrations: number;
  capacity: number;
  utilization: number;
  attendanceRate: number | null;
}

export function eventPerformance(
  events: EventItem[],
  registrations: Registration[],
  attendance: AttendanceRecord[],
): EventPerformance[] {
  return events
    .map((e) => {
      const regs = registrations.filter(
        (r) => r.eventId === e.id && r.status !== 'cancelled',
      ).length;
      const att = attendance.filter((a) => a.eventId === e.id);
      const marked = att.filter((a) => a.status === 'present' || a.status === 'absent').length;
      const present = att.filter((a) => a.status === 'present').length;
      return {
        event: e,
        registrations: regs,
        capacity: e.capacity,
        utilization: pct(regs, e.capacity),
        attendanceRate: marked > 0 ? pct(present, marked) : null,
      };
    })
    .sort((a, b) => new Date(b.event.startDateTime).getTime() - new Date(a.event.startDateTime).getTime());
}

export function capacityUtilization(e: EventItem, registrations: Registration[]): number {
  const regs = registrations.filter((r) => r.eventId === e.id && r.status !== 'cancelled').length;
  return pct(regs, e.capacity);
}

export function recentActivities(activities: ActivityItem[], limit = 10): ActivityItem[] {
  return [...activities]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export interface ParticipantWithStats extends Participant {
  registrations: number;
  attended: number;
}

export function participantStats(
  participants: Participant[],
  registrations: Registration[],
  attendance: AttendanceRecord[],
): ParticipantWithStats[] {
  return participants.map((p) => ({
    ...p,
    registrations: registrations.filter((r) => r.participantId === p.id && r.status !== 'cancelled').length,
    attended: attendance.filter((a) => a.participantId === p.id && a.status === 'present').length,
  }));
}

export function upcomingDeadlineReminders(events: EventItem[], registrations: Registration[]): {
  event: EventItem;
  registered: number;
  deadline: Date;
  daysLeft: number;
}[] {
  const now = new Date();
  return events
    .filter((e) => e.status === 'published' && new Date(e.registrationDeadline) > now)
    .map((e) => {
      const registered = registrations.filter(
        (r) => r.eventId === e.id && r.status !== 'cancelled',
      ).length;
      return {
        event: e,
        registered,
        deadline: new Date(e.registrationDeadline),
        daysLeft: Math.ceil((new Date(e.registrationDeadline).getTime() - now.getTime()) / 86_400_000),
      };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}
