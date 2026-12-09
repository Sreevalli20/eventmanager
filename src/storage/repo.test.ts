import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearAllData,
  deleteAttendance,
  deleteEvent,
  deleteRegistration,
  exportBackup,
  findParticipantByEmail,
  getAttendanceFor,
  getEvent,
  getMeta,
  getParticipant,
  getRegistrationFor,
  listActivities,
  listAttendance,
  listEvents,
  listRegistrations,
  putActivity,
  putAttendance,
  putEvent,
  putParticipant,
  putRegistration,
  restoreBackup,
  setMeta,
} from './repo';
import { resetDBCache } from './db';
import type { EventItem, Participant, Registration, AttendanceRecord, ActivityItem } from '@/types';

const ev = (id: string, over: Partial<EventItem> = {}): EventItem => ({
  id,
  title: `Event ${id}`,
  description: 'desc',
  category: 'meetup',
  startDateTime: '2026-07-01T10:00',
  endDateTime: '2026-07-01T12:00',
  venue: 'Hall',
  capacity: 10,
  imageKey: 'default',
  status: 'published',
  registrationDeadline: '2026-06-30T10:00',
  isDemo: false,
  createdAt: '2026-01-01T00:00',
  updatedAt: '2026-01-01T00:00',
  ...over,
});

const p = (id: string): Participant => ({ id, name: `P${id}`, email: `${id}@x.com` });
const reg = (id: string, eventId: string, participantId: string, status: Registration['status'] = 'registered'): Registration => ({
  id, eventId, participantId, status, registeredAt: '2026-01-01T00:00',
});
const att = (id: string, eventId: string, participantId: string): AttendanceRecord => ({
  id, eventId, participantId, status: 'present',
});
const act = (id: string): ActivityItem => ({ id, type: 'event-created', message: 'm', createdAt: '2026-01-01T00:00' });

beforeEach(async () => {
  resetDBCache();
  await clearAllData();
});

describe('events CRUD', () => {
  it('puts, gets, lists, deletes', async () => {
    await putEvent(ev('e1'));
    await putEvent(ev('e2', { title: 'Second' }));
    expect((await getEvent('e1'))?.title).toBe('Event e1');
    expect(await listEvents()).toHaveLength(2);
    await putEvent(ev('e1', { title: 'Updated' }));
    expect((await getEvent('e1'))?.title).toBe('Updated');
    await deleteEvent('e1');
    expect(await getEvent('e1')).toBeUndefined();
    expect(await listEvents()).toHaveLength(1);
  });
});

describe('participants', () => {
  it('finds by email case-insensitively', async () => {
    await putParticipant(p('p1'));
    const found = await findParticipantByEmail('P1@X.COM');
    expect(found?.id).toBe('p1');
    expect(await getParticipant('p1')).toBeDefined();
  });
});

describe('registrations', () => {
  it('supports event and participant lookups', async () => {
    await putRegistration(reg('r1', 'e1', 'p1'));
    await putRegistration(reg('r2', 'e1', 'p2'));
    await putRegistration(reg('r3', 'e2', 'p1'));
    expect(await listRegistrations('e1')).toHaveLength(2);
    expect((await getRegistrationFor('e1', 'p2'))?.id).toBe('r2');
    expect(await getRegistrationFor('e2', 'p2')).toBeUndefined();
    // unique index prevents duplicates
    await expect(putRegistration(reg('r4', 'e1', 'p1'))).rejects.toThrow();
    await deleteRegistration('r1');
    expect(await listRegistrations('e1')).toHaveLength(1);
  });
});

describe('attendance', () => {
  it('upserts per event+participant', async () => {
    await putAttendance(att('a1', 'e1', 'p1'));
    const first = await getAttendanceFor('e1', 'p1');
    await putAttendance({ ...first!, status: 'absent' });
    expect((await getAttendanceFor('e1', 'p1'))?.status).toBe('absent');
    await deleteAttendance('a1');
    expect(await listAttendance('e1')).toHaveLength(0);
  });
});

describe('activities & meta', () => {
  it('lists newest first and stores meta', async () => {
    await putActivity(act('a1'));
    await putActivity({ ...act('a2'), createdAt: '2026-02-01T00:00' });
    const acts = await listActivities();
    expect(acts[0].id).toBe('a2');
    await setMeta('k', 'v');
    expect(await getMeta('k')).toBe('v');
  });
});

describe('backup/restore', () => {
  it('exports and restores all stores', async () => {
    await putEvent(ev('e1'));
    await putParticipant(p('p1'));
    await putRegistration(reg('r1', 'e1', 'p1'));
    await putAttendance(att('a1', 'e1', 'p1'));
    await putActivity(act('act1'));

    const backup = await exportBackup();
    expect(backup.events).toHaveLength(1);
    expect(backup.registrations).toHaveLength(1);

    await clearAllData();
    expect(await listEvents()).toHaveLength(0);

    await restoreBackup(backup);
    expect(await listEvents()).toHaveLength(1);
    expect(await listRegistrations()).toHaveLength(1);
    expect(await listAttendance()).toHaveLength(1);
    expect(await listActivities()).toHaveLength(1);
  });
});
