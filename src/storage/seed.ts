import {
  ActivityItem,
  AttendanceRecord,
  AttendanceStatus,
  EventItem,
  EventCategory,
  Participant,
  Registration,
} from '@/types';
import { toISODateTime, uid } from '@/lib/utils';
import {
  clearAllData,
  getMeta,
  listEvents,
  putActivity,
  putAttendance,
  putEvent,
  putParticipant,
  putRegistration,
  setMeta,
} from './repo';

const FIRST = [
  'Aarav', 'Meera', 'Rohan', 'Priya', 'Karan', 'Ananya', 'Vikram', 'Sneha',
  'Arjun', 'Isha', 'Dev', 'Kavya', 'Nikhil', 'Pooja', 'Rahul', 'Divya',
  'Sanjay', 'Neha', 'Amit', 'Shreya', 'Varun', 'Tanvi', 'Manish', 'Riya',
  'Kunal', 'Simran', 'Aditya', 'Nisha', 'Harsh', 'Lakshmi', 'Sameer', 'Aditi',
];
const LAST = [
  'Sharma', 'Patel', 'Verma', 'Iyer', 'Reddy', 'Nair', 'Gupta', 'Singh',
  'Khan', 'Das', 'Mehta', 'Joshi', 'Kulkarni', 'Chopra', 'Menon', 'Rao',
];
const ORGS = [
  'TechNova Labs', 'BrightPath Edu', 'UrbanFit Co', 'GreenLeaf NGO',
  'DataSprint Inc', 'CraftWorks Studio', 'IndieHackers IN', 'Campus Connect',
  '', '', '',
];
const VENUES = [
  'TechNova Convention Center, Baner', 'Innov8 coworking, Koregaon Park',
  'City Central Auditorium', 'Zoom (online)', 'Google Meet (online)',
  'Riverside Community Hall', 'Startup Hub, Hinjewadi', 'City Library, Main Branch',
];
const IMAGES = ['conference', 'workshop', 'webinar', 'meetup', 'social', 'sports', 'default'];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

export function buildDemoDataset(): {
  events: EventItem[];
  participants: Participant[];
  registrations: Registration[];
  attendance: AttendanceRecord[];
  activities: ActivityItem[];
} {
  const now = new Date();
  const participants: Participant[] = FIRST.map((f, i) => ({
    id: uid('p'),
    name: `${f} ${pick(LAST, i * 3 + 1)}`,
    email: `${f.toLowerCase()}.${pick(LAST, i * 3 + 1).toLowerCase().replace(/[^a-z]/g, '')}@example.com`,
    phone: `+91 98${String(10000000 + i * 137).slice(0, 8)}`,
    organization: pick(ORGS, i),
    isDemo: true,
  } as Participant & { isDemo?: boolean }));

  const defs: {
    title: string;
    category: EventCategory;
    offsetDays: number;
    durHours: number;
    capacity: number;
    venue: string;
    status: EventItem['status'];
    regRatio: number;
    attendRatio?: number;
  }[] = [
    { title: 'React Summit 2026', category: 'conference', offsetDays: 6, durHours: 8, capacity: 250, venue: VENUES[0], status: 'published', regRatio: 0.72 },
    { title: 'UI Design Systems Workshop', category: 'workshop', offsetDays: 12, durHours: 4, capacity: 40, venue: VENUES[1], status: 'published', regRatio: 0.5 },
    { title: 'Founder Fireside Chat', category: 'webinar', offsetDays: 20, durHours: 2, capacity: 500, venue: VENUES[3], status: 'published', regRatio: 0.9 },
    { title: 'Weekend Hikers Meetup', category: 'meetup', offsetDays: 9, durHours: 5, capacity: 30, venue: VENUES[5], status: 'published', regRatio: 0.4 },
    { title: 'Indie Hackers Demo Night', category: 'social', offsetDays: 15, durHours: 3, capacity: 80, venue: VENUES[6], status: 'draft', regRatio: 0 },
    { title: 'City Marathon 10K', category: 'sports', offsetDays: 30, durHours: 4, capacity: 600, venue: VENUES[2], status: 'draft', regRatio: 0 },
    { title: 'DevOps in Practice', category: 'conference', offsetDays: -45, durHours: 6, capacity: 180, venue: VENUES[0], status: 'completed', regRatio: 0.85, attendRatio: 0.78 },
    { title: 'Intro to Public Speaking', category: 'workshop', offsetDays: -30, durHours: 3, capacity: 25, venue: VENUES[7], status: 'completed', regRatio: 1.0, attendRatio: 0.9 },
    { title: 'AI Tooling Webinar', category: 'webinar', offsetDays: -18, durHours: 1.5, capacity: 400, venue: VENUES[4], status: 'completed', regRatio: 0.6, attendRatio: 0.55 },
    { title: 'Book Club: Deep Work', category: 'social', offsetDays: -10, durHours: 2, capacity: 20, venue: VENUES[7], status: 'completed', regRatio: 0.75, attendRatio: 0.7 },
    { title: 'Winter Music Night', category: 'social', offsetDays: -5, durHours: 4, capacity: 120, venue: VENUES[5], status: 'completed', regRatio: 0.65, attendRatio: 0.6 },
    { title: 'Cloud Native Conference', category: 'conference', offsetDays: -90, durHours: 8, capacity: 300, venue: VENUES[0], status: 'completed', regRatio: 0.9, attendRatio: 0.82 },
    { title: 'Cancelled: Outdoor Screening', category: 'social', offsetDays: -20, durHours: 3, capacity: 150, venue: VENUES[5], status: 'cancelled', regRatio: 0.4 },
    { title: 'Data Engineering Bootcamp', category: 'workshop', offsetDays: 3, durHours: 6, capacity: 50, venue: VENUES[1], status: 'published', regRatio: 1.0 },
  ];

  const events: EventItem[] = defs.map((d, i) => {
    const start = new Date(now);
    start.setDate(start.getDate() + d.offsetDays);
    start.setHours(9 + (i % 3) * 3, 30, 0, 0);
    const end = new Date(start);
    end.setHours(end.getHours() + d.durHours);
    const deadline = new Date(start);
    deadline.setDate(deadline.getDate() - 2);
    return {
      id: uid('e'),
      title: d.title,
      description:
        `${d.title} is part of the EventFlow demo dataset. ` +
        `A ${d.category} event ${d.status === 'completed' ? 'that already took place' : 'planned for ' + start.toDateString()}. ` +
        'Use it to explore dashboards, registrations, attendance and analytics.',
      category: d.category,
      startDateTime: toISODateTime(start),
      endDateTime: toISODateTime(end),
      venue: d.venue,
      capacity: d.capacity,
      imageKey: pick(IMAGES, i),
      status: d.status,
      registrationDeadline: toISODateTime(deadline),
      isDemo: true,
      createdAt: toISODateTime(new Date(now.getTime() - (90 - i * 5) * 86_400_000)),
      updatedAt: now.toISOString(),
    };
  });

  const registrations: Registration[] = [];
  const attendance: AttendanceRecord[] = [];
  events.forEach((ev, ei) => {
    const def = defs[ei];
    if (def.regRatio === 0) return;
    const count = Math.min(
      def.capacity,
      Math.round(def.capacity * def.regRatio) + (ei % 3 === 0 ? 3 : 0),
    );
    const usedParticipants = new Set<string>();
    for (let j = 0; j < participants.length * 3 && usedParticipants.size < count; j++) {
      const pIdx = (ei * 5 + j * 3) % participants.length;
      if (usedParticipants.has(participants[pIdx].id)) continue;
      usedParticipants.add(participants[pIdx].id);
      const seq = usedParticipants.size;
      const reg: Registration = {
        id: uid('r'),
        eventId: ev.id,
        participantId: participants[pIdx].id,
        status: 'registered',
        registeredAt: new Date(
          new Date(ev.startDateTime).getTime() - (20 + seq * 7) * 3_600_000,
        ).toISOString(),
      };
      registrations.push(reg);
      if (ev.status === 'completed' && def.attendRatio !== undefined) {
        const attStatus: AttendanceStatus =
          (seq / count) < def.attendRatio
            ? 'present'
            : seq / count < def.attendRatio + 0.12
              ? 'absent'
              : 'unmarked';
        attendance.push({
          id: uid('a'),
          eventId: ev.id,
          participantId: participants[pIdx].id,
          status: attStatus,
          markedAt: ev.endDateTime,
          markedBy: 'user',
        });
      }
    }
  });
  // A couple of cancelled registrations and a waitlisted one for realism.
  if (registrations.length > 10) {
    registrations[2].status = 'cancelled';
    registrations[2].cancelledAt = new Date().toISOString();
    registrations[7].status = 'waitlisted';
  }

  const activities: ActivityItem[] = events.slice(0, 8).map((e, i) => ({
    id: uid('act'),
    type: i % 2 === 0 ? 'event-created' : 'registration-added',
    message:
      i % 2 === 0
        ? `Event "${e.title}" was created (demo data)`
        : `${Math.round(e.capacity * 0.6)} registrations added to "${e.title}" (demo data)`,
    entityId: e.id,
    entityLabel: e.title,
    createdAt: new Date(Date.now() - i * 2 * 3_600_000).toISOString(),
  }));

  return { events, participants, registrations, attendance, activities };
}

export async function seedDemoData(): Promise<void> {
  await clearAllData();
  const data = buildDemoDataset();
  for (const e of data.events) await putEvent(e);
  for (const p of data.participants) await putParticipant(p);
  for (const r of data.registrations) await putRegistration(r);
  for (const a of data.attendance) await putAttendance(a);
  for (const act of data.activities) await putActivity(act);
  await setMeta('seeded', 'true');
  await setMeta('seededAt', new Date().toISOString());
}

export async function ensureSeeded(): Promise<void> {
  const events = await listEvents();
  const seeded = await getMeta('seeded');
  if (seeded !== 'true' || events.length === 0) {
    await seedDemoData();
  }
}
