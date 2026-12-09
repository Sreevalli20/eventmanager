import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Plus,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useMemo } from 'react';
import {
  CATEGORY_LABELS,
  categoryDistribution,
  computeEventStats,
  eventPerformance,
  recentActivities,
  registrationTrends,
  upcomingDeadlineReminders,
} from '@/lib/analytics';
import { EventStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatCard, PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { EventThumb } from '@/features/events/EventForm';
import { formatDate, formatDateTime, pct } from '@/lib/utils';

const STATUS_BADGE: Record<EventStatus, 'default' | 'success' | 'warning' | 'secondary' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  published: 'success',
  completed: 'default',
  cancelled: 'destructive',
};

export function DashboardPage() {
  const { events, registrations, attendance, activities } = useApp();
  const stats = useMemo(
    () => computeEventStats(events, registrations, attendance),
    [events, registrations, attendance],
  );
  const trends = useMemo(() => registrationTrends(events, registrations, 30), [events, registrations]);
  const catDist = useMemo(() => categoryDistribution(events), [events]);
  const reminders = useMemo(() => upcomingDeadlineReminders(events, registrations), [events, registrations]);
  const upcoming = useMemo(
    () =>
      events
        .filter((e) => e.status === 'published' && new Date(e.startDateTime) > new Date())
        .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))
        .slice(0, 5),
    [events],
  );
  const perf = useMemo(
    () => eventPerformance(events, registrations, attendance).slice(0, 5),
    [events, registrations, attendance],
  );
  const acts = useMemo(() => recentActivities(activities, 8), [activities]);

  if (stats.totalEvents === 0) {
    return (
      <div>
        <PageHeader title="Dashboard" description="Your event overview at a glance." />
        <EmptyState
          title="No events yet"
          description="Create your first event or load the demo dataset from Settings to explore the dashboard."
          action={
            <Button asChild>
              <Link to="/app/events">Create an event <Plus className="h-4 w-4" /></Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Live overview computed from your events, registrations and attendance."
        actions={
          <Button asChild>
            <Link to="/app/events?new=1"><Plus className="h-4 w-4" /> New event</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total events" value={stats.totalEvents} icon={<CalendarDays className="h-4 w-4" />} hint={`${stats.upcomingEvents} upcoming · ${stats.completedEvents} completed`} />
        <StatCard label="Registrations" value={stats.activeRegistrations} icon={<Users className="h-4 w-4" />} hint={`${stats.totalRegistrations} total incl. cancelled`} />
        <StatCard label="Attendance rate" value={`${stats.attendanceRate}%`} icon={<ClipboardList className="h-4 w-4" />} hint="Present ÷ marked, completed events" />
        <StatCard label="Drafts" value={stats.draftEvents} icon={<TrendingUp className="h-4 w-4" />} hint={`${stats.cancelledEvents} cancelled events`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Registration trends · last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ left: -18, right: 8, top: 4 }}>
                  <defs>
                    <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} interval={6} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                  <Area type="monotone" dataKey="registrations" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#regFill)" name="Registrations" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Events by category</CardTitle>
          </CardHeader>
          <CardContent>
            {catDist.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No events yet.</p>
            ) : (
              <>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={catDist} dataKey="value" nameKey="name" innerRadius={48} outerRadius={70} paddingAngle={3} strokeWidth={0}>
                        {catDist.map((c) => (
                          <Cell key={c.name} fill={c.fill} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {catDist.map((c) => (
                    <li key={c.name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.fill }} />
                        {c.name}
                      </span>
                      <span className="text-muted-foreground">{c.value}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Upcoming events</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/app/events">View all <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <EmptyState title="No upcoming events" description="Publish an event to see it here." className="border-0 py-8" />
            ) : (
              <ul className="divide-y">
                {upcoming.map((e) => {
                  const regs = registrations.filter((r) => r.eventId === e.id && r.status !== 'cancelled').length;
                  const util = pct(regs, e.capacity);
                  return (
                    <li key={e.id}>
                      <Link to={`/app/events/${e.id}`} className="flex items-center gap-4 py-3 transition-colors hover:bg-muted/40 -mx-2 rounded-lg px-2">
                        <EventThumb imageKey={e.imageKey} className="h-12 w-12 shrink-0 rounded-lg" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{e.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(e.startDateTime)} · {CATEGORY_LABELS[e.category]} · {regs}/{e.capacity} registered
                          </p>
                          <div className="mt-1.5 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${util}%` }} />
                          </div>
                        </div>
                        <Badge variant={STATUS_BADGE[e.status]} className="hidden sm:inline-flex">{e.status}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deadline reminders</CardTitle>
            </CardHeader>
            <CardContent>
              {reminders.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No open registration deadlines.</p>
              ) : (
                <ul className="space-y-3">
                  {reminders.slice(0, 4).map((r) => (
                    <li key={r.event.id} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <Link to={`/app/events/${r.event.id}`} className="block truncate font-medium hover:text-primary">{r.event.title}</Link>
                        <p className="text-xs text-muted-foreground">{r.registered}/{r.event.capacity} registered</p>
                      </div>
                      <Badge variant={r.daysLeft <= 3 ? 'warning' : 'secondary'} className="shrink-0">
                        {r.daysLeft <= 0 ? 'Today' : `${r.daysLeft}d left`}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              {acts.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                <ul className="space-y-3">
                  {acts.map((a) => (
                    <li key={a.id} className="text-sm">
                      <p className="leading-snug">{a.message}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="ghost" size="sm" className="mt-3 w-full" asChild>
                <Link to="/app/activity">Open activity center <ArrowRight className="h-4 w-4" /></Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Event performance</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/app/analytics">Full analytics <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perf} margin={{ left: -18, right: 8, top: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="event.title" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                <Bar dataKey="registrations" name="Registrations" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
