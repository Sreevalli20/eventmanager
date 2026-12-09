import * as React from 'react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  CATEGORY_LABELS,
  categoryDistribution,
  computeEventStats,
  eventPerformance,
  registrationTrends,
} from '@/lib/analytics';
import { pct } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { downloadCSV, eventsToCSV } from '@/storage/export';
import { formatDate } from '@/lib/utils';
import { Link } from 'react-router-dom';

type Range = '7' | '30' | '90' | 'all';

export function AnalyticsPage() {
  const { events, registrations, attendance, pushToast } = useApp();
  const [range, setRange] = React.useState<Range>('30');

  const stats = React.useMemo(() => computeEventStats(events, registrations, attendance), [events, registrations, attendance]);
  const days = range === 'all' ? 365 : Number(range);
  const trends = React.useMemo(() => registrationTrends(events, registrations, days), [events, registrations, days]);
  const catDist = useMemo(() => categoryDistribution(events), [events]);
  const perf = useMemo(() => eventPerformance(events, registrations, attendance), [events, registrations, attendance]);

  const statusData = [
    { name: 'Draft', value: stats.draftEvents, fill: '#94a3b8' },
    { name: 'Published', value: events.filter((e) => e.status === 'published').length, fill: '#10b981' },
    { name: 'Completed', value: stats.completedEvents, fill: '#6366f1' },
    { name: 'Cancelled', value: stats.cancelledEvents, fill: '#ef4444' },
  ].filter((d) => d.value > 0);

  const totals = React.useMemo(() => {
    const totalRegs = registrations.filter((r) => r.status !== 'cancelled').length;
    const avgUtil =
      events.length === 0
        ? 0
        : Math.round(
            events.reduce((sum, e) => {
              const regs = registrations.filter((r) => r.eventId === e.id && r.status !== 'cancelled').length;
              return sum + pct(regs, e.capacity);
            }, 0) / events.length,
          );
    return { totalRegs, avgUtil };
  }, [events, registrations]);

  const exportReport = () => {
    downloadCSV(
      'eventflow-analytics.csv',
      eventsToCSV(
        perf.map((p) => ({
          title: p.event.title,
          category: CATEGORY_LABELS[p.event.category],
          status: p.event.status,
          start: formatDate(p.event.startDateTime),
          end: formatDate(p.event.endDateTime),
          venue: p.event.venue,
          capacity: p.capacity,
          registrations: p.registrations,
        })),
      ),
    );
    pushToast({ title: 'Report exported', description: 'Event performance data saved as CSV.', variant: 'success' });
  };

  if (stats.totalEvents === 0) {
    return (
      <div>
        <PageHeader title="Analytics & Reports" description="Insights computed from your real event data." />
        <EmptyState title="No data yet" description="Create events and registrations to see analytics." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Reports"
        description="Trends, distribution and performance — every number comes from your data."
        actions={
          <>
            <Select value={range} onChange={(e) => setRange(e.target.value as Range)} className="w-40" aria-label="Date range">
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All time</option>
            </Select>
            <Button variant="outline" onClick={exportReport}><Download className="h-4 w-4" /> Export CSV</Button>
            <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Events created" value={stats.totalEvents} sub={`${stats.upcomingEvents} upcoming · ${stats.completedEvents} completed`} />
        <SummaryCard label="Active registrations" value={totals.totalRegs} sub={`${stats.totalRegistrations} including cancelled`} />
        <SummaryCard label="Avg. capacity utilization" value={`${totals.avgUtil}%`} sub="Registrations ÷ capacity, all events" />
        <SummaryCard label="Attendance rate" value={`${stats.attendanceRate}%`} sub="Present ÷ marked, completed events" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Registration &amp; event-creation trends</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends} margin={{ left: -18, right: 8, top: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} interval={Math.floor(days / 6)} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }} />
                  <Line type="monotone" dataKey="registrations" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Registrations" />
                  <Line type="monotone" dataKey="events" stroke="#10b981" strokeWidth={2} dot={false} name="Events created" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Events by status</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={3} strokeWidth={0}>
                    {statusData.map((d) => <Cell key={d.name} fill={d.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 flex flex-wrap justify-center gap-4">
              {statusData.map((d) => (
                <li key={d.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.fill }} /> {d.name} ({d.value})
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Category distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catDist} margin={{ left: -18, right: 8, top: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                  <Bar dataKey="value" name="Events" radius={[6, 6, 0, 0]}>
                    {catDist.map((c) => <Cell key={c.name} fill={c.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Capacity utilization by event</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perf.slice(0, 8)} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} unit="%" />
                  <YAxis type="category" dataKey="event.title" width={110} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                  <Bar dataKey="utilization" name="Capacity used" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Event performance</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Registrations</TableHead>
                <TableHead className="text-right">Capacity used</TableHead>
                <TableHead className="text-right">Attendance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {perf.map((p) => (
                <TableRow key={p.event.id}>
                  <TableCell>
                    <Link to={`/app/events/${p.event.id}`} className="font-medium hover:text-primary">{p.event.title}</Link>
                    <p className="text-xs text-muted-foreground">{CATEGORY_LABELS[p.event.category]}</p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{formatDate(p.event.startDateTime)}</TableCell>
                  <TableCell><Badge variant={p.event.status === 'published' ? 'success' : p.event.status === 'completed' ? 'default' : p.event.status === 'cancelled' ? 'destructive' : 'secondary'}>{p.event.status}</Badge></TableCell>
                  <TableCell className="text-right font-medium">{p.registrations}<span className="text-muted-foreground">/{p.capacity}</span></TableCell>
                  <TableCell className="text-right">
                    <span className={`font-medium ${p.utilization >= 100 ? 'text-destructive' : ''}`}>{p.utilization}%</span>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{p.attendanceRate !== null ? `${p.attendanceRate}%` : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}
