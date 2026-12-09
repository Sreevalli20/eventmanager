import { EventItem, Registration } from '@/types';
import { activeRegCount } from './analytics';

export type RegistrationBlockReason =
  | 'event-not-published'
  | 'event-past'
  | 'deadline-passed'
  | 'at-capacity'
  | 'already-registered'
  | null;

export function canRegister(
  event: EventItem,
  regs: Registration[],
  participantId: string,
  now = new Date(),
): RegistrationBlockReason {
  if (event.status !== 'published') return 'event-not-published';
  if (new Date(event.startDateTime) <= now) return 'event-past';
  if (new Date(event.registrationDeadline) <= now) return 'deadline-passed';
  const existing = regs.find((r) => r.eventId === event.id && r.participantId === participantId);
  if (existing && existing.status !== 'cancelled') return 'already-registered';
  if (activeRegCount(regs.filter((r) => r.eventId === event.id)) >= event.capacity)
    return 'at-capacity';
  return null;
}

export function blockReasonMessage(reason: RegistrationBlockReason): string {
  switch (reason) {
    case 'event-not-published':
      return 'This event is not open for registration.';
    case 'event-past':
      return 'This event has already taken place.';
    case 'deadline-passed':
      return 'The registration deadline has passed.';
    case 'at-capacity':
      return 'This event is at full capacity.';
    case 'already-registered':
      return 'This participant is already registered.';
    default:
      return '';
  }
}
