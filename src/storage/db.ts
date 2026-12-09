import { openDB, type IDBPDatabase } from 'idb';
import { DB_VERSION } from '@/types';

export const STORE_EVENTS = 'events';
export const STORE_PARTICIPANTS = 'participants';
export const STORE_REGISTRATIONS = 'registrations';
export const STORE_ATTENDANCE = 'attendance';
export const STORE_ACTIVITIES = 'activities';
export const STORE_META = 'meta';

export interface EventDB {
  events: { key: string; value: unknown };
  participants: { key: string; value: unknown };
  registrations: { key: string; value: unknown };
  attendance: { key: string; value: unknown };
  activities: { key: string; value: unknown };
  meta: { key: string; value: unknown };
}

let dbPromise: Promise<IDBPDatabase<EventDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<EventDB>> {
  if (!dbPromise) {
    dbPromise = openDB<EventDB>('eventflow-db', DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          db.createObjectStore(STORE_EVENTS, { keyPath: 'id' });
          db.createObjectStore(STORE_PARTICIPANTS, { keyPath: 'id' });
          const reg = db.createObjectStore(STORE_REGISTRATIONS, { keyPath: 'id' });
          reg.createIndex('byEvent', 'eventId');
          reg.createIndex('byParticipant', 'participantId');
          reg.createIndex('byEventParticipant', ['eventId', 'participantId'], {
            unique: true,
          });
          const att = db.createObjectStore(STORE_ATTENDANCE, { keyPath: 'id' });
          att.createIndex('byEvent', 'eventId');
          att.createIndex('byEventParticipant', ['eventId', 'participantId'], {
            unique: true,
          });
          const act = db.createObjectStore(STORE_ACTIVITIES, { keyPath: 'id' });
          act.createIndex('byTime', 'createdAt');
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

/** For tests: reset cached connection. */
export function resetDBCache() {
  dbPromise = null;
}

export async function storageUsage(): Promise<number | null> {
  try {
    if ('storage' in navigator && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return est.usage ?? null;
    }
  } catch {
    /* unsupported */
  }
  return null;
}
