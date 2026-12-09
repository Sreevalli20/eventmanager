import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { eventSchema, EventFormValues } from '@/lib/validation';
import { EventItem, EventCategory, EventStatus } from '@/types';
import { CATEGORY_LABELS } from '@/lib/analytics';
import { toISODateTime, uid, nowISO } from '@/lib/utils';
import { useApp } from '@/context/AppContext';
import * as repo from '@/storage/repo';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea, Select, FieldError } from '@/components/ui/input';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as EventCategory[];
const IMAGES = ['default', 'conference', 'workshop', 'webinar', 'meetup', 'social', 'sports'];

const IMAGE_STYLES: Record<string, string> = {
  default: 'from-indigo-500/80 to-violet-600/80',
  conference: 'from-sky-500/80 to-indigo-600/80',
  workshop: 'from-emerald-500/80 to-teal-600/80',
  webinar: 'from-violet-500/80 to-purple-600/80',
  meetup: 'from-amber-500/80 to-orange-600/80',
  social: 'from-rose-500/80 to-pink-600/80',
  sports: 'from-lime-500/80 to-green-600/80',
};

export function EventThumb({ imageKey, className }: { imageKey: string; className?: string }) {
  return (
    <div
      className={`bg-gradient-to-br ${IMAGE_STYLES[imageKey] ?? IMAGE_STYLES.default} ${className ?? ''}`}
      aria-hidden="true"
    />
  );
}

interface EventFormDialogProps {
  open: boolean;
  onClose: () => void;
  event?: EventItem | null;
}

export function EventFormDialog({ open, onClose, event }: EventFormDialogProps) {
  const { pushToast, logActivity, refresh } = useApp();
  const isEdit = Boolean(event);
  const [saving, setSaving] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'conference',
      venue: '',
      capacity: 50,
      imageKey: 'default',
      startDateTime: '',
      endDateTime: '',
      registrationDeadline: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      if (event) {
        reset({
          title: event.title,
          description: event.description,
          category: event.category,
          venue: event.venue,
          capacity: event.capacity,
          imageKey: event.imageKey,
          startDateTime: event.startDateTime,
          endDateTime: event.endDateTime,
          registrationDeadline: event.registrationDeadline,
        });
      } else {
        const start = new Date();
        start.setDate(start.getDate() + 14);
        start.setHours(18, 0, 0, 0);
        const end = new Date(start);
        end.setHours(end.getHours() + 3);
        const deadline = new Date(start);
        deadline.setDate(deadline.getDate() - 3);
        reset({
          title: '',
          description: '',
          category: 'conference',
          venue: '',
          capacity: 50,
          imageKey: 'default',
          startDateTime: toISODateTime(start),
          endDateTime: toISODateTime(end),
          registrationDeadline: toISODateTime(deadline),
        });
      }
    }
  }, [open, event, reset]);

  const imageKey = watch('imageKey');

  const onSubmit = async (values: EventFormValues) => {
    setSaving(true);
    try {
      const item: EventItem = {
        id: event?.id ?? uid('e'),
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        venue: values.venue.trim(),
        capacity: values.capacity,
        imageKey: values.imageKey,
        startDateTime: values.startDateTime,
        endDateTime: values.endDateTime,
        registrationDeadline: values.registrationDeadline,
        status: (event?.status as EventStatus | undefined) ?? 'draft',
        isDemo: false,
        createdAt: event?.createdAt ?? nowISO(),
        updatedAt: nowISO(),
      };
      await repo.putEvent(item);
      await logActivity(
        isEdit ? 'event-updated' : 'event-created',
        isEdit ? `Event "${item.title}" was updated` : `Event "${item.title}" was created`,
        item.id,
        item.title,
      );
      await refresh();
      pushToast({
        title: isEdit ? 'Event updated' : 'Event created',
        description: `"${item.title}" saved as ${item.status}.`,
        variant: 'success',
      });
      onClose();
    } catch (err) {
      pushToast({
        title: 'Could not save event',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit event' : 'Create event'}
      description={isEdit ? 'Update the details below.' : 'Fill in the details to draft a new event.'}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="event-form" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" {...register('title')} placeholder="e.g. Annual Product Launch" className="mt-1.5" />
          <FieldError message={errors.title?.message} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" {...register('description')} placeholder="What is this event about?" className="mt-1.5" rows={3} />
          <FieldError message={errors.description?.message} />
        </div>
        <div>
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...register('category')} className="mt-1.5">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </Select>
          <FieldError message={errors.category?.message} />
        </div>
        <div>
          <Label htmlFor="venue">Venue</Label>
          <Input id="venue" {...register('venue')} placeholder="Address or online link" className="mt-1.5" />
          <FieldError message={errors.venue?.message} />
        </div>
        <div>
          <Label htmlFor="capacity">Capacity</Label>
          <Input id="capacity" type="number" min={1} {...register('capacity', { setValueAs: (v) => (v === '' || v == null ? NaN : Number(v)) })} className="mt-1.5" />
          <FieldError message={errors.capacity?.message} />
        </div>
        <div>
          <Label htmlFor="imageKey">Cover style</Label>
          <Select id="imageKey" value={imageKey} onChange={(e) => setValue('imageKey', e.target.value)} className="mt-1.5">
            {IMAGES.map((i) => (
              <option key={i} value={i}>{i[0].toUpperCase() + i.slice(1)}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="startDateTime">Start</Label>
          <Input id="startDateTime" type="datetime-local" {...register('startDateTime')} className="mt-1.5" />
          <FieldError message={errors.startDateTime?.message} />
        </div>
        <div>
          <Label htmlFor="endDateTime">End</Label>
          <Input id="endDateTime" type="datetime-local" {...register('endDateTime')} className="mt-1.5" />
          <FieldError message={errors.endDateTime?.message} />
        </div>
        <div>
          <Label htmlFor="registrationDeadline">Registration deadline</Label>
          <Input id="registrationDeadline" type="datetime-local" {...register('registrationDeadline')} className="mt-1.5" />
          <FieldError message={errors.registrationDeadline?.message} />
        </div>
        <div className="sm:col-span-2">
          <Label>Cover preview</Label>
          <div className="mt-1.5 overflow-hidden rounded-lg border">
            <EventThumb imageKey={imageKey} className="h-28 w-full" />
          </div>
        </div>
      </form>
    </Dialog>
  );
}
