import { z } from 'zod';

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
    category: z.enum(['conference', 'workshop', 'webinar', 'meetup', 'social', 'sports', 'other']),
    venue: z.string().trim().min(2, 'Venue is required').max(200),
    capacity: z.number('Capacity must be a number').int('Capacity must be a whole number').min(1, 'Capacity must be at least 1').max(100000),
    imageKey: z.string(),
    registrationDeadline: z.string().min(1, 'Registration deadline is required'),
    startDateTime: z.string().min(1, 'Start date & time is required'),
    endDateTime: z.string().min(1, 'End date & time is required'),
  })
  .refine((v) => new Date(v.endDateTime) > new Date(v.startDateTime), {
    message: 'End time must be after start time',
    path: ['endDateTime'],
  })
  .refine((v) => new Date(v.registrationDeadline) <= new Date(v.startDateTime), {
    message: 'Registration deadline must be before the event starts',
    path: ['registrationDeadline'],
  });

export type EventFormValues = z.infer<typeof eventSchema>;

export const participantSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Enter a valid email address').max(200),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  organization: z.string().trim().max(120).optional().or(z.literal('')),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

export type ParticipantFormValues = z.infer<typeof participantSchema>;

export const csvParticipantRowSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().optional().or(z.literal('')),
  organization: z.string().trim().optional().or(z.literal('')),
});
