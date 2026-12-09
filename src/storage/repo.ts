import {
  ActivityItem,
  AttendanceRecord,
  DatabaseBackup,
  EventItem,
  Participant,
  Registration,
} from '@/types';
import {
  STORE_ACTIVITIES,
  STORE_ATTENDANCE,
  STORE_EVENTS,
  STORE_META,
  STORE_PARTICIPANTS,
  STORE_REGISTRATIONS,
  getDB,
} from './db';

// ---------- Meta ----------
export async function getMeta(key: string): Promise<string | undefined> {
  const db = await getDB();
  const row = await db.get(STORE_META, key);
  return (row as { key: string; value: string } | undefined)?.value;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.put(STORE_META, { key, value });
}

// ---------- Events ----------
export async function listEvents(): Promise<EventItem[]> {
  const db = await getDB();
  return (await db.getAll(STORE_EVENTS)) as EventItem[];
}

export async function getEvent(id: string): Promise<EventItem | undefined> {
  const db = await getDB();
  return (await db.get(STORE_EVENTS, id)) as EventItem | undefined;
}

export async function putEvent(event: EventItem): Promise<void> {
  const db = await getDB();
  await db.put(STORE_EVENTS, event);
}

export async function deleteEvent(id: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_EVENTS, id);
}

// ---------- Participants ----------
export async function listParticipants(): Promise<Participant[]> {
  const db = await getDB();
  return (await db.getAll(STORE_PARTICIPANTS)) as Participant[];
}

export async function getParticipant(id: string): Promise<Participant | undefined> {
  const db = await getDB();
  return (await db.get(STORE_PARTICIPANTS, id)) as Participant | undefined;
}

export async function findParticipantByEmail(email: string): Promise<Participant | undefined> {
  const db = await getDB();
  const all = (await db.getAll(STORE_PARTICIPANTS)) as Participant[];
  const needle = email.trim().toLowerCase();
  return all.find((p) => p.email.toLowerCase() === needle);
}

export async function putParticipant(p: Participant): Promise<void> {
  const db = await getDB();
  await db.put(STORE_PARTICIPANTS, p);
}

// ---------- Registrations ----------
export async function listRegistrations(eventId?: string): Promise<Registration[]> {
  const db = await getDB();
  if (eventId) {
    return (await db.getAllFromIndex(STORE_REGISTRATIONS, 'byEvent', eventId)) as Registration[];
  }
  return (await db.getAll(STORE_REGISTRATIONS)) as Registration[];
}

export async function getRegistrationFor(
  eventId: string,
  participantId: string,
): Promise<Registration | undefined> {
  const db = await getDB();
  const all = (await db.getAllFromIndex(STORE_REGISTRATIONS, 'byEvent', eventId)) as Registration[];
  return all.find((r) => r.participantId === participantId);
}

export async function putRegistration(r: Registration): Promise<void> {
  const db = await getDB();
  await db.put(STORE_REGISTRATIONS, r);
}

export async function deleteRegistration(id: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_REGISTRATIONS, id);
}

// ---------- Attendance ----------
export async function listAttendance(eventId?: string): Promise<AttendanceRecord[]> {
  const db = await getDB();
  if (eventId) {
    return (await db.getAllFromIndex(STORE_ATTENDANCE, 'byEvent', eventId)) as AttendanceRecord[];
  }
  return (await db.getAll(STORE_ATTENDANCE)) as AttendanceRecord[];
}

export async function getAttendanceFor(
  eventId: string,
  participantId: string,
): Promise<AttendanceRecord | undefined> {
  const db = await getDB();
  const all = (await db.getAllFromIndex(STORE_ATTENDANCE, 'byEvent', eventId)) as AttendanceRecord[];
  return all.find((a) => a.participantId === participantId);
}

export async function putAttendance(a: AttendanceRecord): Promise<void> {
  const db = await getDB();
  await db.put(STORE_ATTENDANCE, a);
}

export async function deleteAttendance(id: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_ATTENDANCE, id);
}

// ---------- Activities ----------
export async function listActivities(limit = 200): Promise<ActivityItem[]> {
  const db = await getDB();
  const all = (await db.getAll(STORE_ACTIVITIES)) as ActivityItem[];
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export async function putActivity(a: ActivityItem): Promise<void> {
  const db = await getDB();
  await db.put(STORE_ACTIVITIES, a);
}

// ---------- Backup / restore ----------
export async function exportBackup(): Promise<DatabaseBackup> {
  const [events, participants, registrations, attendance, activities] = await Promise.all([
    listEvents(),
    listParticipants(),
    listRegistrations(),
    listAttendance(),
    listActivities(1000),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    events,
    participants,
    registrations,
    attendance,
    activities,
  };
}

export async function restoreBackup(data: DatabaseBackup): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    [STORE_EVENTS, STORE_PARTICIPANTS, STORE_REGISTRATIONS, STORE_ATTENDANCE, STORE_ACTIVITIES],
    'readwrite',
  );
  for (const e of data.events) await tx.objectStore(STORE_EVENTS).put(e);
  for (const p of data.participants) await tx.objectStore(STORE_PARTICIPANTS).put(p);
  for (const r of data.registrations) await tx.objectStore(STORE_REGISTRATIONS).put(r);
  for (const a of data.attendance) await tx.objectStore(STORE_ATTENDANCE).put(a);
  for (const act of data.activities) await tx.objectStore(STORE_ACTIVITIES).put(act);
  await tx.done;
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    [STORE_EVENTS, STORE_PARTICIPANTS, STORE_REGISTRATIONS, STORE_ATTENDANCE, STORE_ACTIVITIES],
    'readwrite',
  );
  for (const name of [
    STORE_EVENTS,
    STORE_PARTICIPANTS,
    STORE_REGISTRATIONS,
    STORE_ATTENDANCE,
    STORE_ACTIVITIES,
  ]) {
    await tx.objectStore(name).clear();
  }
  await tx.done;
}

