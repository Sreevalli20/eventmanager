import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Download,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORY_LABELS } from '@/lib/analytics';
import { EventStatus, Participant } from '@/types';import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Dialog, ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EventFormDialog, EventThumb } from '@/features/events/EventForm';
import { participantSchema } from '@/lib/validation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ParticipantFormValues } from '@/lib/validation';
import * as repo from '@/storage/repo';
import { registrationsToCSV, downloadCSV, eventToICS } from '@/storage/export';
import { canRegister, blockReasonMessage } from '@/lib/registration';
import { uid, nowISO, formatDateTime, formatTime, pct, downloadText } from '@/lib/utils';

const STATUS_VARIANT: Record<EventStatus, 'default' | 'success' | 'warning' | 'secondary' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  published: 'success',
  completed: 'default',
  cancelled: 'destructive',
};

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { events, registrations, participants, attendance, pushToast, logActivity, refresh } = useApp();
  const event = events.find((e) => e.id === id);
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [registerOpen, setRegisterOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const recent = React.useMemo(() => {
    try {
      return JSON.parse(window.localStorage.getItem('eventflow-recent') ?? '[]') as string[];
    } catch {
      return [];
    }
    // Recompute whenever the viewed event changes (storage is updated by the effect below)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.id]);

  React.useEffect(() => {
    if (!event) return;
    const ids = [event.id, ...recent.filter((rid) => rid !== event.id)].slice(0, 8);
    window.localStorage.setItem('eventflow-recent', JSON.stringify(ids));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.id]);

  if (!event) {
    return (
      <EmptyState
        title="Event not found"
        description="This event may have been deleted or the link is incorrect."
        action={<Button asChild variant="outline"><Link to="/app/events"><ArrowLeft className="h-4 w-4" /> Back to events</Link></Button>}
      />
    );
  }

  const regs = registrations.filter((r) => r.eventId === event.id);
  const activeRegs = regs.filter((r) => r.status !== 'cancelled');
  const regCount = activeRegs.length;
  const util = pct(regCount, event.capacity);
  const attRecords = attendance.filter((a) => a.eventId === event.id);
  const marked = attRecords.filter((a) => a.status === 'present' || a.status === 'absent').length;
  const present = attRecords.filter((a) => a.status === 'present').length;

  const participantById = (pid: string) => participants.find((p) => p.id === pid);

  const exportRegs = () => {
    const rows = regs
      .map((r) => {
        const p = participantById(r.participantId);
        return p
          ? {
              name: p.name,
              email: p.email,
              organization: p.organization ?? '',
              status: r.status,
              registeredAt: r.registeredAt,
            }
          : null;
      })
      .filter(Boolean) as { name: string; email: string; organization: string; status: string; registeredAt: string }[];
    downloadCSV(`${event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-registrations.csv`, registrationsToCSV(rows));
    pushToast({ title: 'Exported', description: `${rows.length} registrations exported.`, variant: 'success' });
  };

  const exportICS = () => {
    downloadText(`${event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`, eventToICS(event), 'text/calendar');
    pushToast({ title: 'Calendar file downloaded', variant: 'success' });
  };

  const handleDelete = async () => {
    setBusy(true);
    const deletedRegs = [...regs];
    const deletedAtts = [...attRecords];
    try {
      for (const r of regs) await repo.deleteRegistration(r.id);
      for (const a of attRecords) await repo.deleteAttendance(a.id);
      await repo.deleteEvent(event.id);
      await logActivity('event-deleted', `Event "${event.title}" was deleted`, event.id, event.title);
      await refresh();
      pushToast({
        title: 'Event deleted',
        variant: 'destructive',
        durationMs: 8000,
        action: {
          label: 'Undo',
          onClick: () => {
            void (async () => {
              try {
                await repo.putEvent(event);
                for (const r of deletedRegs) await repo.putRegistration(r);
                for (const a of deletedAtts) await repo.putAttendance(a);
                await logActivity('event-restored', `Event "${event.title}" was restored via undo`, event.id, event.title);
                await refresh();
                pushToast({ title: 'Event restored', description: `"${event.title}" and its records were restored.`, variant: 'success' });
                navigate(`/app/events/${event.id}`);
              } catch {
                pushToast({ title: 'Undo failed', description: 'The event could not be restored.', variant: 'destructive' });
              }
            })();
          },
        },
      });
      navigate('/app/events');
    } finally {
      setBusy(false);
      setDeleteOpen(false);
    }
  };

  const setStatus = async (status: EventStatus) => {
    await repo.putEvent({ ...event, status, updatedAt: nowISO() });
    await logActivity('event-updated', `Event "${event.title}" status changed to ${status}`, event.id, event.title);
    await refresh();
    pushToast({ title: `Status: ${status}`, variant: 'success' });
  };

  const printReport = () => window.print();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/app/events"><ArrowLeft className="h-4 w-4" /> All events</Link>
      </Button>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
        <EventThumb imageKey={event.imageKey} className="h-44 w-full sm:h-56" />
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={STATUS_VARIANT[event.status]}>{event.status}</Badge>
                <Badge variant="secondary">{CATEGORY_LABELS[event.category]}</Badge>
                {event.isDemo && <Badge variant="outline">Demo data</Badge>}
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">{event.title}</h1>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4" /> {formatDateTime(event.startDateTime)} – {formatTime(event.endDateTime)}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {event.venue}</span>
                <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> Capacity {event.capacity}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}><Pencil className="h-4 w-4" /> Edit</Button>
              <Button variant="outline" size="sm" onClick={() => setRegisterOpen(true)}><Plus className="h-4 w-4" /> Register</Button>
              <Button variant="outline" size="sm" onClick={exportRegs} disabled={regs.length === 0}><Download className="h-4 w-4" /> CSV</Button>
              <Button variant="outline" size="sm" onClick={exportICS}><Download className="h-4 w-4" /> .ics</Button>
              <Button variant="outline" size="sm" onClick={printReport}><Printer className="h-4 w-4" /> Print</Button>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">{event.description}</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Registrations</p>
          <p className="mt-1 font-display text-2xl font-bold">{regCount}<span className="text-base font-normal text-muted-foreground"> / {event.capacity}</span></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={`h-full rounded-full ${util >= 100 ? 'bg-destructive' : util >= 80 ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${Math.min(100, util)}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{util}% capacity used</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Registration deadline</p>
          <p className="mt-1 font-display text-lg font-bold">{formatDateTime(event.registrationDeadline)}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {new Date(event.registrationDeadline) > new Date() ? 'Open for registration' : 'Registration closed'}
          </p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Attendance</p>
          <p className="mt-1 font-display text-2xl font-bold">{marked > 0 ? `${pct(present, marked)}%` : '—'}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">{present} present · {marked - present} absent of {marked} marked</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Status actions</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {event.status === 'draft' && <Button size="sm" variant="secondary" onClick={() => setStatus('published')}>Publish</Button>}
            {event.status === 'published' && new Date(event.endDateTime) < new Date() && (
              <Button size="sm" variant="secondary" onClick={() => setStatus('completed')}>Mark completed</Button>
            )}
            {event.status !== 'cancelled' && event.status !== 'completed' && (
              <Button size="sm" variant="outline" onClick={() => setStatus('cancelled')}>Cancel event</Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setDeleteOpen(true)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
          </div>
        </CardContent></Card>
      </div>

      {/* Participants */}
      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Participants ({regs.length})</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportRegs} disabled={regs.length === 0}><Download className="h-4 w-4" /> Export CSV</Button>
            <Button size="sm" onClick={() => setRegisterOpen(true)}><Plus className="h-4 w-4" /> Register participant</Button>
          </div>
        </CardHeader>
        <CardContent>
          {regs.length === 0 ? (
            <EmptyState
              title="No registrations yet"
              description="Register a participant manually or import a CSV from the Registrations page."
              action={<Button size="sm" onClick={() => setRegisterOpen(true)}><Plus className="h-4 w-4" /> Register participant</Button>}
              className="border-0 py-10"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Registered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regs
                  .slice()
                  .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
                  .map((r) => {
                    const p = participantById(r.participantId);
                    return (
                      <TableRow key={r.id}>
                        <TableCell>
                          <p className="font-medium">{p?.name ?? 'Unknown participant'}</p>
                          {p?.organization && <p className="text-xs text-muted-foreground">{p.organization}</p>}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">{p?.email ?? '—'}</TableCell>
                        <TableCell>
                          <Badge variant={r.status === 'cancelled' ? 'destructive' : r.status === 'waitlisted' ? 'warning' : 'success'}>{r.status}</Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-muted-foreground">{formatDateTime(r.registeredAt)}</TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Recently viewed */}
      {recent.filter((rid) => rid !== event.id).length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Recently viewed</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {recent
              .filter((rid) => rid !== event.id)
              .map((rid) => events.find((e) => e.id === rid))
              .filter(Boolean)
              .slice(0, 6)
              .map((e) => (
                <Button key={e!.id} variant="outline" size="sm" asChild>
                  <Link to={`/app/events/${e!.id}`}>{e!.title}</Link>
                </Button>
              ))}
          </CardContent>
        </Card>
      )}

      <EventFormDialog open={editOpen} onClose={() => setEditOpen(false)} event={event} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete event?"
        description={`"${event.title}" and all registrations and attendance records will be permanently removed.`}
        confirmLabel="Delete event"
        destructive
        loading={busy}
      />
      <RegisterDialog open={registerOpen} onClose={() => setRegisterOpen(false)} eventId={event.id} />
    </div>
  );
}

function RegisterDialog({ open, onClose, eventId }: { open: boolean; onClose: () => void; eventId: string }) {
  const { events, registrations, participants, pushToast, logActivity, refresh } = useApp();
  const event = events.find((e) => e.id === eventId);
  const [mode, setMode] = React.useState<'existing' | 'new'>('existing');
  const [selectedId, setSelectedId] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantSchema),
    defaultValues: { name: '', email: '', phone: '', organization: '' },
  });

  const handleClose = () => {
    reset();
    setMode('existing');
    setSelectedId('');
    onClose();
  };

  if (!event) return null;

  const eventRegs = registrations.filter((r) => r.eventId === event.id);

  const submit = async (values?: ParticipantFormValues) => {
    setBusy(true);
    try {
      let participantId = selectedId;
      if (mode === 'new' && values) {
        const existing = participants.find((p) => p.email.toLowerCase() === values.email.toLowerCase());
        if (existing) {
          participantId = existing.id;
          pushToast({ title: 'Existing participant found', description: `${existing.name} already exists — registering them.`, variant: 'default' });
        } else {
          participantId = uid('p');
          await repo.putParticipant({
            id: participantId,
            name: values.name.trim(),
            email: values.email.trim(),
            phone: values.phone || undefined,
            organization: values.organization || undefined,
          });
        }
      }
      if (!participantId) throw new Error('Select a participant');
      const reason = canRegister(event, eventRegs, participantId);
      if (reason) throw new Error(blockReasonMessage(reason));
      const existing = await repo.getRegistrationFor(event.id, participantId);
      if (existing) {
        // Reactivate a previously cancelled registration (unique index prevents duplicates)
        await repo.putRegistration({
          ...existing,
          status: 'registered',
          registeredAt: nowISO(),
          cancelledAt: undefined,
        });
      } else {
        await repo.putRegistration({
          id: uid('r'),
          eventId: event.id,
          participantId,
          status: 'registered',
          registeredAt: nowISO(),
        });
      }
      const p = participants.find((x) => x.id === participantId);
      await logActivity('registration-added', `${p?.name ?? 'Participant'} registered for "${event.title}"`, event.id, event.title);
      await refresh();
      pushToast({ title: 'Registered', description: `${p?.name ?? 'Participant'} added to "${event.title}".`, variant: 'success' });
      handleClose();
    } catch (err) {
      pushToast({ title: 'Registration failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Register participant"
      description={`Add someone to "${event.title}".`}
      footer={
        <>
          <Button variant="outline" onClick={handleClose} disabled={busy}>Cancel</Button>
          {mode === 'existing' ? (
            <Button onClick={() => submit()} disabled={busy || !selectedId}>Register</Button>
          ) : (
            <Button type="submit" form="register-form" disabled={busy}>Register</Button>
          )}
        </>
      }
    >
      <div className="mb-4 flex gap-2">
        <Button size="sm" variant={mode === 'existing' ? 'default' : 'outline'} onClick={() => setMode('existing')}>Existing participant</Button>
        <Button size="sm" variant={mode === 'new' ? 'default' : 'outline'} onClick={() => setMode('new')}>New participant</Button>
      </div>

      {mode === 'existing' ? (
        <div>
          <Label htmlFor="participant-select">Participant</Label>
          <Select id="participant-select" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="mt-1.5">
            <option value="">Select a participant…</option>
            {participants.map((p: Participant) => (
              <option key={p.id} value={p.id}>{p.name} — {p.email}</option>
            ))}
          </Select>
          {participants.length === 0 && (
            <p className="mt-2 text-xs text-muted-foreground">No participants yet — switch to “New participant”.</p>
          )}
        </div>
      ) : (
        <form id="register-form" onSubmit={handleSubmit(submit)} className="grid gap-3" noValidate>
          <div>
            <Label htmlFor="p-name">Full name</Label>
            <Input id="p-name" {...register('name')} className="mt-1.5" />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label htmlFor="p-email">Email</Label>
            <Input id="p-email" type="email" {...register('email')} className="mt-1.5" />
            {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="p-phone">Phone (optional)</Label>
              <Input id="p-phone" {...register('phone')} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="p-org">Organization (optional)</Label>
              <Input id="p-org" {...register('organization')} className="mt-1.5" />
            </div>
          </div>
          <Textarea {...register('notes')} placeholder="Notes (optional)" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      )}
    </Dialog>
  );
}
