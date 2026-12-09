export type EventCategory =
  | 'conference'
  | 'workshop'
  | 'webinar'
  | 'meetup'
  | 'social'
  | 'sports'
  | 'other';

export type EventStatus = 'draft' | 'published' | 'completed' | 'cancelled';

export type RegistrationStatus = 'registered' | 'cancelled' | 'waitlisted' | 'attended' | 'no-show';

export type AttendanceStatus = 'present' | 'absent' | 'unmarked';

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  /** ISO datetime, local-naive handling via date-fns */
  startDateTime: string;
  endDateTime: string;
  venue: string;
  capacity: number;
  imageKey: string;
  status: EventStatus;
  registrationDeadline: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  notes?: string;
}

export interface Registration {
  id: string;
  eventId: string;
  participantId: string;
  status: RegistrationStatus;
  registeredAt: string;
  cancelledAt?: string;
}

export interface AttendanceRecord {
  id: string;
  eventId: string;
  participantId: string;
  status: AttendanceStatus;
  markedAt?: string;
  markedBy?: 'user' | 'bulk';
}

export type ActivityType =
  | 'event-created'
  | 'event-updated'
  | 'event-deleted'
  | 'event-restored'
  | 'event-duplicated'
  | 'registration-added'
  | 'registration-cancelled'
  | 'attendance-updated'
  | 'data-reset'
  | 'data-imported';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  message: string;
  entityId?: string;
  entityLabel?: string;
  createdAt: string;
}

export interface StoreMeta {
  key: string;
  value: string;
}

export interface DatabaseBackup {
  version: number;
  exportedAt: string;
  events: EventItem[];
  participants: Participant[];
  registrations: Registration[];
  attendance: AttendanceRecord[];
  activities: ActivityItem[];
}

export const APP_VERSION = '1.0.0';
export const DB_VERSION = 1;
