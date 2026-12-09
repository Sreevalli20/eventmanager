import * as React from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Download, Search, Users } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { AttendanceStatus, EventItem } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { attendanceToCSV, downloadCSV } from '@/storage/export';
import * as repo from '@/storage/repo';
import { uid, nowISO, formatDate, pct } from '@/lib/utils';

const ATT_VARIANT: Record<AttendanceStatus, 'success' | 'destructive' | 'secondary'> = {
  present: 'success',
  absent: 'destructive',
  unmarked: 'secondary',
};

export function AttendancePage() {
  const { events, registrations, participants, attendance, pushToast, logActivity, refresh } = useApp();
  const [eventId, setEventId] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | AttendanceStatus>('all');
  const [bulkStatus, setBulkStatus] = React.useState<AttendanceStatus>('present');
  const [busy, setBusy] = React.useState(false);

  const eligibleEvents = React.useMemo(
    () =>
      events
        .filter((e) => e.status !== 'draft' && e.status !== 'cancelled')
        .sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime()),
    [events],
  );

  const effectiveEventId =
    eventId ||
    eligibleEvents.find((e) => new Date(e.endDateTime) < new Date() || e.status === 'completed')?.id ||
    eligibleEvents[0]?.id ||
    '';

  const event: EventItem | undefined = events.find((e) => e.id === effectiveEventId);
  const eventRegs = registrations.filter((r) => r.eventId === effectiveEventId && r.status !== 'cancelled');
  const eventAtt = attendance.filter((a) => a.eventId === effectiveEventId);

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return eventRegs
      .map((r) => {
        const p = participants.find((x) => x.id === r.participantId);
        const att = eventAtt.find((a) => a.participantId === r.participantId);
        return { reg: r, participant: p, att };
      })
      .filter((row) => {
        const status = row.att?.status ?? 'unmarked';
        if (filter !== 'all' && status !== filter) return false;
        if (q && !`${row.participant?.name ?? ''} ${row.participant?.email ?? ''}`.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [eventRegs, participants, eventAtt, query, filter]);

  const marked = eventAtt.filter((a) => a.status === 'present' || a.status === 'absent');
  const present = eventAtt.filter((a) => a.status === 'present').length;
  const absent = eventAtt.filter((a) => a.status === 'absent').length;
  const attendanceRate = pct(present, marked.length);

  const setAttendance = async (participantId: string, status: AttendanceStatus, bulk = false) => {
    const existing = eventAtt.find((a) => a.participantId === participantId);
    await repo.putAttendance({
      id: existing?.id ?? uid('a'),
      eventId: effectiveEventId,
      participantId,
      status,
      markedAt: status === 'unmarked' ? undefined : nowISO(),
      markedBy: bulk ? 'bulk' : 'user',
    });
    await refresh();
  };

  const markOne = async (participantId: string, status: AttendanceStatus) => {
    await setAttendance(participantId, status);
    const p = participants.find((x) => x.id === participantId);
    if (status !== 'unmarked') {
      await logActivity('attendance-updated', `${p?.name ?? 'Participant'} marked ${status} for "${event?.title}"`, effectiveEventId, event?.title);
    }
  };

  const markAll = async () => {
    setBusy(true);
    try {
      const targets = rows.filter((r) => (r.att?.status ?? 'unmarked') === 'unmarked' || bulkStatus !== 'unmarked');
      for (const row of targets) {
        await repo.putAttendance({
          id: row.att?.id ?? uid('a'),
          eventId: effectiveEventId,
          participantId: row.reg.participantId,
          status: bulkStatus,
          markedAt: nowISO(),
          markedBy: 'bulk',
        });
      }
      await logActivity('attendance-updated', `Bulk-marked ${targets.length} participants as ${bulkStatus} for "${event?.title}"`, effectiveEventId, event?.title);
      await refresh();
      pushToast({ title: 'Attendance updated', description: `${targets.length} participants marked ${bulkStatus}.`, variant: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const exportCSV = () => {
    const data = rows.map((row) => ({
      name: row.participant?.name ?? 'Unknown',
      email: row.participant?.email ?? '',
      status: row.att?.status ?? 'unmarked',
      markedAt: row.att?.markedAt ?? '',
    }));
    downloadCSV(`${(event?.title ?? 'event').replace(/[^a-z0-9]+/gi, '-')}-attendance.csv`, attendanceToCSV(data));
    pushToast({ title: 'Exported', description: `${data.length} attendance records exported.`, variant: 'success' });
  };

  if (!event) {
    return (
      <EmptyState
        title="No events available"
        description="Publish an event first, then record attendance here."
        action={<Button asChild variant="outline"><Link to="/app/events">Go to events</Link></Button>}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Attendance"
        description={`Mark who's present for "${event.title}".`}
        actions={
          <>
            <Select value={effectiveEventId} onChange={(e) => { setEventId(e.target.value); setQuery(''); setFilter('all'); }} className="w-64 max-w-full" aria-label="Select event">
              {eligibleEvents.map((e) => (
                <option key={e.id} value={e.id}>{e.title} — {formatDate(e.startDateTime)}</option>
              ))}
            </Select>
            <Button variant="outline" onClick={exportCSV} disabled={eventRegs.length === 0}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </>
        }
      />

      {/* Summary */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Registered</p>
          <p className="mt-1 font-display text-2xl font-bold">{eventRegs.length}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Present</p>
          <p className="mt-1 font-display text-2xl font-bold text-success">{present}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Absent</p>
          <p className="mt-1 font-display text-2xl font-bold text-destructive">{absent}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Attendance rate</p>
          <p className="mt-1 font-display text-2xl font-bold">{marked.length ? `${attendanceRate}%` : '—'}</p>
          <p className="mt-1 text-xs text-muted-foreground">{marked.length} of {eventRegs.length} marked</p>
        </CardContent></Card>
      </div>

      {eventRegs.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No registered participants"
          description="Register participants for this event first."
          action={<Button asChild variant="outline"><Link to={`/app/events/${event.id}`}>Open event</Link></Button>}
        />
      ) : (
        <Card>
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Roster · {rows.length} shown</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" className="h-9 w-44 pl-9" aria-label="Search roster" />
              </div>
              <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="h-9 w-36" aria-label="Filter attendance">
                <option value="all">All</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="unmarked">Unmarked</option>
              </Select>
              <Select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as AttendanceStatus)} className="h-9 w-32" aria-label="Bulk mark status">
                <option value="present">Mark present</option>
                <option value="absent">Mark absent</option>
                <option value="unmarked">Unmark</option>
              </Select>
              <Button size="sm" variant="secondary" onClick={markAll} disabled={busy}>
                <CheckCheck className="h-4 w-4" /> Apply to shown
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participant</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead className="hidden lg:table-cell">Marked</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const status = row.att?.status ?? 'unmarked';
                  return (
                    <TableRow key={row.reg.id}>
                      <TableCell>
                        <p className="font-medium">{row.participant?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{row.participant?.email}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">{row.participant?.email}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={ATT_VARIANT[status]}>{status}</Badge>
                          <div className="flex gap-1">
                            <Button size="sm" variant={status === 'present' ? 'default' : 'outline'} className="h-7 px-2 text-xs" onClick={() => markOne(row.reg.participantId, 'present')} aria-label={`Mark ${row.participant?.name} present`}>P</Button>
                            <Button size="sm" variant={status === 'absent' ? 'destructive' : 'outline'} className="h-7 px-2 text-xs" onClick={() => markOne(row.reg.participantId, 'absent')} aria-label={`Mark ${row.participant?.name} absent`}>A</Button>
                            {status !== 'unmarked' && (
                              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => markOne(row.reg.participantId, 'unmarked')} aria-label={`Unmark ${row.participant?.name}`}>↺</Button>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-muted-foreground">
                        {row.att?.markedAt ? new Date(row.att.markedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
