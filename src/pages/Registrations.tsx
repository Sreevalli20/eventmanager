import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Plus,
  Search,
  Upload,
  UserX,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { canRegister } from '@/lib/registration';
import { Participant, Registration, RegistrationStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination, paginate } from '@/components/ui/pagination';
import { Dialog, ConfirmDialog } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { participantSchema } from '@/lib/validation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ParticipantFormValues } from '@/lib/validation';
import * as repo from '@/storage/repo';
import { participantsToCSV, registrationsToCSV, downloadCSV } from '@/storage/export';
import { uid, nowISO, formatDateTime, parseCSVLine } from '@/lib/utils';
import { activeRegCount, participantStats } from '@/lib/analytics';

const REG_STATUS_VARIANT: Record<RegistrationStatus, 'default' | 'success' | 'warning' | 'secondary' | 'destructive' | 'outline'> = {
  registered: 'success',
  cancelled: 'destructive',
  waitlisted: 'warning',
  attended: 'default',
  'no-show': 'secondary',
};

interface RegRow {
  registration: Registration;
  participant: Participant | undefined;
  eventTitle: string;
}

export function RegistrationsPage() {
  const { events, registrations, participants, attendance, pushToast, logActivity, refresh } = useApp();
  const [tab, setTab] = React.useState<'participants' | 'registrations'>('participants');
  const [query, setQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | RegistrationStatus>('all');
  const [eventFilter, setEventFilter] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const pageSize = 10;
  const [addOpen, setAddOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [cancelling, setCancelling] = React.useState<RegRow | null>(null);
  const [busy, setBusy] = React.useState(false);

  const stats = React.useMemo(
    () => participantStats(participants, registrations, attendance),
    [participants, registrations, attendance],
  );

  const regRows: RegRow[] = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations
      .map((r) => ({
        registration: r,
        participant: participants.find((p) => p.id === r.participantId),
        eventTitle: events.find((e) => e.id === r.eventId)?.title ?? 'Unknown event',
      }))
      .filter((row) => {
        if (statusFilter !== 'all' && row.registration.status !== statusFilter) return false;
        if (eventFilter !== 'all' && row.registration.eventId !== eventFilter) return false;
        if (q) {
          const hay = `${row.participant?.name ?? ''} ${row.participant?.email ?? ''} ${row.eventTitle}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.registration.registeredAt.localeCompare(a.registration.registeredAt));
  }, [registrations, participants, events, query, statusFilter, eventFilter]);

  const filteredParticipants = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return stats.filter((p) => {
      if (q && !`${p.name} ${p.email} ${p.organization ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [stats, query]);

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const handleCancel = async () => {
    if (!cancelling) return;
    const original = cancelling.registration;
    setBusy(true);
    try {
      await repo.putRegistration({
        ...original,
        status: 'cancelled',
        cancelledAt: nowISO(),
      });
      await logActivity(
        'registration-cancelled',
        `${cancelling.participant?.name ?? 'Participant'} cancelled registration for "${cancelling.eventTitle}"`,
        cancelling.registration.eventId,
        cancelling.eventTitle,
      );
      await refresh();
      pushToast({
        title: 'Registration cancelled',
        variant: 'default',
        durationMs: 8000,
        action: {
          label: 'Undo',
          onClick: () => {
            void (async () => {
              try {
                const event = events.find((e) => e.id === original.eventId);
                const isActive = original.status === 'registered' || original.status === 'attended' || original.status === 'no-show';
                if (event && isActive) {
                  const others = registrations.filter(
                    (r) => r.eventId === original.eventId && r.id !== original.id && r.status !== 'cancelled',
                  );
                  if (activeRegCount(others) >= event.capacity) {
                    pushToast({
                      title: 'Cannot undo',
                      description: `"${cancelling.eventTitle}" is now at full capacity.`,
                      variant: 'destructive',
                    });
                    return;
                  }
                }
                await repo.putRegistration(original);
                await logActivity(
                  'registration-added',
                  `${cancelling.participant?.name ?? 'Participant'} registration for "${cancelling.eventTitle}" was restored`,
                  original.eventId,
                  cancelling.eventTitle,
                );
                await refresh();
                pushToast({ title: 'Registration restored', variant: 'success' });
              } catch {
                pushToast({ title: 'Undo failed', description: 'The registration could not be restored.', variant: 'destructive' });
              }
            })();
          },
        },
      });
    } finally {
      setBusy(false);
      setCancelling(null);
    }
  };

  const exportParticipants = () => {
    downloadCSV(
      'eventflow-participants.csv',
      participantsToCSV(
        stats.map((p) => ({
          name: p.name,
          email: p.email,
          phone: p.phone ?? '',
          organization: p.organization ?? '',
          registrations: p.registrations,
        })),
      ),
    );
    pushToast({ title: 'Exported', description: `${stats.length} participants exported.`, variant: 'success' });
  };

  const exportRegistrations = () => {
    downloadCSV(
      'eventflow-registrations.csv',
      registrationsToCSV(
        regRows.map((r) => ({
          name: r.participant?.name ?? 'Unknown',
          email: r.participant?.email ?? '',
          organization: r.participant?.organization ?? '',
          status: r.registration.status,
          registeredAt: r.registration.registeredAt,
        })),
      ),
    );
    pushToast({ title: 'Exported', description: `${regRows.length} registrations exported.`, variant: 'success' });
  };

  return (
    <div>
      <PageHeader
        title="Registrations"
        description="Manage participants, registrations and cancellations."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" /> Import CSV
            </Button>
            <Button variant="outline" onClick={tab === 'participants' ? exportParticipants : exportRegistrations} disabled={tab === 'participants' ? stats.length === 0 : regRows.length === 0}>
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add participant
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border bg-card p-1" role="tablist" aria-label="Registration views">
          <button
            role="tab"
            aria-selected={tab === 'participants'}
            onClick={() => resetPage(setTab)('participants')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${tab === 'participants' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Participants ({participants.length})
          </button>
          <button
            role="tab"
            aria-selected={tab === 'registrations'}
            onClick={() => resetPage(setTab)('registrations')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${tab === 'registrations' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            All registrations ({registrations.length})
          </button>
        </div>
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => resetPage(setQuery)(e.target.value)} placeholder="Search name, email, event…" className="pl-9" aria-label="Search registrations" />
        </div>
        {tab === 'registrations' && (
          <>
            <Select value={statusFilter} onChange={(e) => resetPage(setStatusFilter)(e.target.value as typeof statusFilter)} className="w-40" aria-label="Filter by status">
              <option value="all">All statuses</option>
              {Object.keys(REG_STATUS_VARIANT).map((s) => (
                <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
              ))}
            </Select>
            <Select value={eventFilter} onChange={(e) => resetPage(setEventFilter)(e.target.value)} className="w-52" aria-label="Filter by event">
              <option value="all">All events</option>
              {events.map((e) => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </Select>
          </>
        )}
      </div>

      {tab === 'participants' ? (
        filteredParticipants.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={participants.length === 0 ? 'No participants yet' : 'No matches'}
            description={participants.length === 0 ? 'Add participants manually or import a CSV to get started.' : 'Try a different search.'}
            action={participants.length === 0 ? <Button onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add participant</Button> : undefined}
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Email</TableHead>
                    <TableHead className="hidden lg:table-cell">Organization</TableHead>
                    <TableHead>Events</TableHead>
                    <TableHead>Attended</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginate(filteredParticipants, page, pageSize).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{p.email}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">{p.email}</TableCell>
                      <TableCell className="hidden lg:table-cell text-muted-foreground">{p.organization || '—'}</TableCell>
                      <TableCell><Badge variant="secondary">{p.registrations}</Badge></TableCell>
                      <TableCell><Badge variant="success">{p.attended}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )
      ) : regRows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No registrations match"
          description="Adjust filters or register participants from an event page."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participant</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginate(regRows, page, pageSize).map((row) => (
                  <TableRow key={row.registration.id}>
                    <TableCell>
                      <p className="font-medium">{row.participant?.name ?? 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{row.participant?.email}</p>
                    </TableCell>
                    <TableCell>
                      <Link to={`/app/events/${row.registration.eventId}`} className="text-sm font-medium hover:text-primary">
                        {row.eventTitle}
                      </Link>
                    </TableCell>
                    <TableCell><Badge variant={REG_STATUS_VARIANT[row.registration.status]}>{row.registration.status}</Badge></TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{formatDateTime(row.registration.registeredAt)}</TableCell>
                    <TableCell className="text-right">
                      {row.registration.status !== 'cancelled' && row.registration.status !== 'attended' && (
                        <Button variant="ghost" size="sm" onClick={() => setCancelling(row)}>
                          <UserX className="h-3.5 w-3.5" /> Cancel
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {(tab === 'participants' ? filteredParticipants.length : regRows.length) > pageSize && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={tab === 'participants' ? filteredParticipants.length : regRows.length}
          onPageChange={setPage}
        />
      )}

      <AddParticipantDialog open={addOpen} onClose={() => setAddOpen(false)} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
      <ConfirmDialog
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        onConfirm={handleCancel}
        title="Cancel registration?"
        description={cancelling ? `${cancelling.participant?.name ?? 'This participant'} will be unregistered from "${cancelling.eventTitle}". This frees a capacity slot.` : undefined}
        confirmLabel="Cancel registration"
        destructive
        loading={busy}
      />
    </div>
  );
}

function AddParticipantDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pushToast, refresh } = useApp();
  const [busy, setBusy] = React.useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantSchema),
    defaultValues: { name: '', email: '', phone: '', organization: '' },
  });

  React.useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  const submit = async (values: ParticipantFormValues) => {
    setBusy(true);
    try {
      await repo.putParticipant({
        id: uid('p'),
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone || undefined,
        organization: values.organization || undefined,
      });
      await refresh();
      pushToast({ title: 'Participant added', variant: 'success' });
      onClose();
    } catch (err) {
      pushToast({ title: 'Could not add participant', description: String(err), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add participant"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="add-participant-form" disabled={busy}>Add participant</Button>
        </>
      }
    >
      <form id="add-participant-form" onSubmit={handleSubmit(submit)} className="grid gap-3" noValidate>
        <div>
          <Label htmlFor="np-name">Full name</Label>
          <Input id="np-name" {...register('name')} className="mt-1.5" />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div>
          <Label htmlFor="np-email">Email</Label>
          <Input id="np-email" type="email" {...register('email')} className="mt-1.5" />
          {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="np-phone">Phone (optional)</Label>
            <Input id="np-phone" {...register('phone')} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="np-org">Organization (optional)</Label>
            <Input id="np-org" {...register('organization')} className="mt-1.5" />
          </div>
        </div>
      </form>
    </Dialog>
  );
}

interface ImportResult {
  imported: number;
  skipped: { row: number; reason: string }[];
}

function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { participants, events, registrations, pushToast, logActivity, refresh } = useApp();
  const [file, setFile] = React.useState<File | null>(null);
  const [result, setResult] = React.useState<ImportResult | null>(null);
  const [busy, setBusy] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setFile(null);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
    onClose();
  };

  const handleFile = async () => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      pushToast({ title: 'File too large', description: 'CSV must be under 2 MB.', variant: 'destructive' });
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) throw new Error('CSV must include a header row and at least one data row.');
      const header = parseCSVLine(lines[0]).map((h) => h.trim().toLowerCase());
      const idx = {
        name: header.findIndex((h) => h === 'name' || h === 'full name'),
        email: header.findIndex((h) => h === 'email' || h === 'e-mail'),
        phone: header.findIndex((h) => h === 'phone' || h === 'phone number'),
        org: header.findIndex((h) => h === 'organization' || h === 'org' || h === 'company'),
        event: header.findIndex((h) => h === 'event' || h === 'event title'),
      };
      if (idx.name === -1 || idx.email === -1) {
        throw new Error('CSV must include "name" and "email" columns.');
      }
      const skipped: { row: number; reason: string }[] = [];
      let imported = 0;
      const existingEmails = new Set(participants.map((p) => p.email.toLowerCase()));

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        const name = cols[idx.name]?.trim() ?? '';
        const email = cols[idx.email]?.trim() ?? '';
        if (!name || !email) {
          skipped.push({ row: i + 1, reason: 'Missing name or email' });
          continue;
        }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          skipped.push({ row: i + 1, reason: `Invalid email "${email}"` });
          continue;
        }
        let participantId = participants.find((p) => p.email.toLowerCase() === email.toLowerCase())?.id;
        if (!participantId) {
          if (existingEmails.has(email.toLowerCase())) {
            skipped.push({ row: i + 1, reason: 'Duplicate email in file' });
            continue;
          }
          participantId = uid('p');
          await repo.putParticipant({
            id: participantId,
            name,
            email,
            phone: idx.phone >= 0 ? cols[idx.phone]?.trim() || undefined : undefined,
            organization: idx.org >= 0 ? cols[idx.org]?.trim() || undefined : undefined,
          });
          existingEmails.add(email.toLowerCase());
        }
        // Optional: register to event if column present and matches
        if (idx.event >= 0) {
          const evTitle = cols[idx.event]?.trim().toLowerCase();
          const ev = events.find((e) => e.title.toLowerCase() === evTitle);
          if (ev) {
            const already = registrations.some(
              (r) => r.eventId === ev.id && r.participantId === participantId && r.status !== 'cancelled',
            );
            if (!already) {
              const reason = canRegister(ev, registrations.filter((r) => r.eventId === ev.id), participantId!);
              if (!reason) {
                const existing = await repo.getRegistrationFor(ev.id, participantId!);
                if (existing) {
                  await repo.putRegistration({
                    ...existing,
                    status: 'registered',
                    registeredAt: nowISO(),
                    cancelledAt: undefined,
                  });
                } else {
                  await repo.putRegistration({
                    id: uid('r'),
                    eventId: ev.id,
                    participantId: participantId!,
                    status: 'registered',
                    registeredAt: nowISO(),
                  });
                }
              }
            }
          }
        }
        imported++;
      }
      await logActivity('data-imported', `Imported ${imported} participants from CSV (${skipped.length} skipped)`);
      await refresh();
      setResult({ imported, skipped });
      pushToast({
        title: `Imported ${imported} rows`,
        description: skipped.length ? `${skipped.length} rows skipped — see details.` : 'All rows imported successfully.',
        variant: skipped.length ? 'default' : 'success',
      });
    } catch (err) {
      pushToast({ title: 'Import failed', description: err instanceof Error ? err.message : 'Could not parse CSV', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Import participants from CSV"
      description='CSV must include "name" and "email" columns. Optional: "phone", "organization", "event" (exact event title).'
      className="max-w-xl"
      footer={
        <>
          <Button variant="outline" onClick={handleClose}>Close</Button>
          <Button onClick={handleFile} disabled={!file || busy}>
            {busy ? 'Importing…' : 'Import'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label htmlFor="csv-file">CSV file</Label>
          <Input
            id="csv-file"
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1.5"
          />
          {file && <p className="mt-1.5 text-xs text-muted-foreground">{file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
        </div>
        <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Expected format</p>
          <pre className="mt-1 overflow-x-auto">name,email,phone,organization,event{`\n`}Jane Doe,jane@example.com,+91… ,Acme,React Summit 2026</pre>
          <p className="mt-2">Rows with invalid emails, missing fields or duplicate emails are skipped and reported. Max file size: 2 MB.</p>
        </div>
        {result && (
          <div className="rounded-lg border p-3 text-sm">
            <p className="font-medium text-success">{result.imported} participants imported</p>
            {result.skipped.length > 0 && (
              <div className="mt-2 max-h-40 overflow-y-auto">
                <p className="text-xs font-medium text-muted-foreground">Skipped rows:</p>
                <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                  {result.skipped.map((s) => (
                    <li key={s.row}>Row {s.row}: {s.reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
