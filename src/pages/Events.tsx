import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  CalendarDays,
  Copy,
  Download,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORY_LABELS } from '@/lib/analytics';
import { activeRegCount } from '@/lib/analytics';
import { EventItem, EventCategory, EventStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination, paginate } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EventFormDialog, EventThumb } from '@/features/events/EventForm';
import * as repo from '@/storage/repo';
import { uid, nowISO, formatDate, formatDateTime, pct } from '@/lib/utils';
import { eventsToCSV, downloadCSV } from '@/storage/export';

type SortKey = 'start' | 'title' | 'registrations' | 'capacity';

const STATUS_VARIANT: Record<EventStatus, 'default' | 'success' | 'warning' | 'secondary' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  published: 'success',
  completed: 'default',
  cancelled: 'destructive',
};

export function EventsPage() {
  const { events, registrations, pushToast, logActivity, refresh } = useApp();
  const [params, setParams] = useSearchParams();
  const [formOpenState, setFormOpenState] = React.useState(false);
  const formOpen = formOpenState || params.get('new') === '1';
  const setFormOpen = setFormOpenState;
  const [editing, setEditing] = React.useState<EventItem | null>(null);
  const [deleting, setDeleting] = React.useState<EventItem | null>(null);
  const [menuFor, setMenuFor] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState('');
  const [catFilter, setCatFilter] = React.useState<'all' | EventCategory>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | EventStatus>('all');
  const [sortKey, setSortKey] = React.useState<SortKey>('start');
  const [sortDir, setSortDir] = React.useState<1 | -1>(1);
  const [page, setPage] = React.useState(1);
  const [busy, setBusy] = React.useState(false);
  const pageSize = 8;

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    if (params.get('new')) {
      params.delete('new');
      setParams(params, { replace: true });
    }
  };

  const filtered = React.useMemo(() => {
    let list = [...events];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q),
      );
    }
    if (catFilter !== 'all') list = list.filter((e) => e.category === catFilter);
    if (statusFilter !== 'all') list = list.filter((e) => e.status === statusFilter);
    const regCount = (e: EventItem) =>
      activeRegCount(registrations.filter((r) => r.eventId === e.id));
    list.sort((a, b) => {
      const cmp =
        sortKey === 'start'
          ? a.startDateTime.localeCompare(b.startDateTime)
          : sortKey === 'title'
            ? a.title.localeCompare(b.title)
            : sortKey === 'registrations'
              ? regCount(a) - regCount(b)
              : a.capacity - b.capacity;
      return cmp * sortDir;
    });
    return list;
  }, [events, registrations, query, catFilter, statusFilter, sortKey, sortDir]);

  const pageItems = paginate(filtered, page, pageSize);
  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    setBusy(true);
    try {
      // Snapshot dependents before deletion so the action can be undone.
      const [regs, atts] = await Promise.all([
        repo.listRegistrations(target.id),
        repo.listAttendance(target.id),
      ]);
      await repo.deleteEvent(target.id);
      for (const r of regs) await repo.deleteRegistration(r.id);
      for (const a of atts) await repo.deleteAttendance(a.id);
      await logActivity('event-deleted', `Event "${target.title}" was deleted`, target.id, target.title);
      await refresh();
      pushToast({
        title: 'Event deleted',
        description: `"${target.title}" and its registrations were removed.`,
        variant: 'destructive',
        durationMs: 8000,
        action: {
          label: 'Undo',
          onClick: () => {
            void (async () => {
              try {
                await repo.putEvent(target);
                for (const r of regs) await repo.putRegistration(r);
                for (const a of atts) await repo.putAttendance(a);
                await logActivity('event-restored', `Event "${target.title}" was restored via undo`, target.id, target.title);
                await refresh();
                pushToast({ title: 'Event restored', description: `"${target.title}" and its records were restored.`, variant: 'success' });
              } catch {
                pushToast({ title: 'Undo failed', description: 'The event could not be restored.', variant: 'destructive' });
              }
            })();
          },
        },
      });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  const handleDuplicate = async (e: EventItem) => {
    const copy: EventItem = {
      ...e,
      id: uid('e'),
      title: `${e.title} (copy)`,
      status: 'draft',
      isDemo: false,
      startDateTime: e.startDateTime,
      endDateTime: e.endDateTime,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    await repo.putEvent(copy);
    await logActivity('event-duplicated', `Event "${e.title}" was duplicated as "${copy.title}"`, copy.id, copy.title);
    await refresh();
    pushToast({ title: 'Event duplicated', description: 'A draft copy was created.', variant: 'success' });
    setMenuFor(null);
  };

  const setStatus = async (e: EventItem, status: EventStatus) => {
    await repo.putEvent({ ...e, status, updatedAt: nowISO() });
    await logActivity('event-updated', `Event "${e.title}" status changed to ${status}`, e.id, e.title);
    await refresh();
    pushToast({ title: 'Status updated', description: `"${e.title}" is now ${status}.`, variant: 'success' });
    setMenuFor(null);
  };

  const exportCSV = () => {
    const rows = filtered.map((e) => ({
      title: e.title,
      category: CATEGORY_LABELS[e.category],
      status: e.status,
      start: formatDateTime(e.startDateTime),
      end: formatDateTime(e.endDateTime),
      venue: e.venue,
      capacity: e.capacity,
      registrations: activeRegCount(registrations.filter((r) => r.eventId === e.id)),
    }));
    downloadCSV('eventflow-events.csv', eventsToCSV(rows));
    pushToast({ title: 'Exported', description: `${rows.length} events exported to CSV.`, variant: 'success' });
  };

  return (
    <div>
      <PageHeader
        title="Events"
        description="Create, schedule and manage every event from one place."
        actions={
          <>
            <Button variant="outline" onClick={exportCSV} disabled={events.length === 0}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" /> New event
            </Button>
          </>
        }
      />

      {/* Filters */}
      <Card className="mb-5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => resetPage(setQuery)(e.target.value)}
              placeholder="Search by title, venue or description…"
              className="pl-9"
              aria-label="Search events"
            />
          </div>
          <Select value={catFilter} onChange={(e) => resetPage(setCatFilter)(e.target.value as typeof catFilter)} className="sm:w-44" aria-label="Filter by category">
            <option value="all">All categories</option>
            {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((c) => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => resetPage(setStatusFilter)(e.target.value as typeof statusFilter)} className="sm:w-40" aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Select value={sortKey} onChange={(e) => resetPage(setSortKey)(e.target.value as SortKey)} className="sm:w-44" aria-label="Sort by">
            <option value="start">Sort: date</option>
            <option value="title">Sort: title</option>
            <option value="registrations">Sort: registrations</option>
            <option value="capacity">Sort: capacity</option>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortDir((d) => (d === 1 ? -1 : 1))}
            aria-label={`Sort direction: ${sortDir === 1 ? 'ascending' : 'descending'}`}
            title="Toggle sort direction"
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title={events.length === 0 ? 'No events yet' : 'No events match your filters'}
          description={events.length === 0 ? 'Create your first event to start managing registrations.' : 'Try adjusting your search or filters.'}
          action={events.length === 0 ? <Button onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> New event</Button> : undefined}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pageItems.map((e) => {
              const regs = activeRegCount(registrations.filter((r) => r.eventId === e.id));
              const util = pct(regs, e.capacity);
              return (
                <Card key={e.id} className="group overflow-hidden transition-shadow hover:shadow-pop">
                  <Link to={`/app/events/${e.id}`} className="block">
                    <EventThumb imageKey={e.imageKey} className="h-32 w-full" />
                  </Link>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link to={`/app/events/${e.id}`} className="font-display text-base font-semibold leading-tight hover:text-primary">
                          {e.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDate(e.startDateTime)} · {CATEGORY_LABELS[e.category]}
                        </p>
                      </div>
                      <div className="relative">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMenuFor(menuFor === e.id ? null : e.id)} aria-label={`Actions for ${e.title}`} aria-expanded={menuFor === e.id}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                        {menuFor === e.id && (
                          <div className="absolute right-0 top-9 z-20 w-44 rounded-lg border bg-popover p-1 shadow-pop" role="menu">
                            <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted" onClick={() => { setEditing(e); setFormOpen(true); setMenuFor(null); }}>
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted" onClick={() => handleDuplicate(e)}>
                              <Copy className="h-3.5 w-3.5" /> Duplicate
                            </button>
                            {e.status !== 'published' && e.status !== 'completed' && (
                              <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted" onClick={() => setStatus(e, 'published')}>
                                Publish
                              </button>
                            )}
                            {e.status === 'published' && new Date(e.endDateTime) < new Date() && (
                              <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted" onClick={() => setStatus(e, 'completed')}>
                                Mark completed
                              </button>
                            )}
                            <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-muted" onClick={() => { setDeleting(e); setMenuFor(null); }}>
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{e.venue}</span>
                      <Badge variant={STATUS_VARIANT[e.status]}>{e.status}</Badge>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Capacity</span>
                        <span className="font-medium">{regs}/{e.capacity} · {util}%</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${util >= 100 ? 'bg-destructive' : util >= 80 ? 'bg-amber-500' : 'bg-primary'}`}
                          style={{ width: `${Math.min(100, util)}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <Pagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </>
      )}

      <EventFormDialog open={formOpen} onClose={closeForm} event={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete event?"
        description={deleting ? `"${deleting.title}" and all of its registrations and attendance records will be permanently removed.` : undefined}
        confirmLabel="Delete event"
        destructive
        loading={busy}
      />
      {/* Click-away for row menus */}
      {menuFor && <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden="true" />}
    </div>
  );
}
