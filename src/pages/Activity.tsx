import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  ClipboardCheck,
  Database,
  Pencil,
  Trash2,
  Undo2,
  Upload,
  UserMinus,
  UserPlus,
  Zap,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ActivityType } from '@/types';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/input';
import { formatDateTime } from '@/lib/utils';
import { cn } from '@/lib/utils';

const TYPE_META: Record<ActivityType, { icon: typeof Zap; label: string; color: string }> = {
  'event-created': { icon: CalendarPlus, label: 'Event created', color: 'text-emerald-500' },
  'event-updated': { icon: Pencil, label: 'Event updated', color: 'text-sky-500' },
  'event-deleted': { icon: Trash2, label: 'Event deleted', color: 'text-red-500' },
  'event-restored': { icon: Undo2, label: 'Event restored', color: 'text-emerald-500' },
  'event-duplicated': { icon: CalendarPlus, label: 'Event duplicated', color: 'text-violet-500' },
  'registration-added': { icon: UserPlus, label: 'Registration added', color: 'text-emerald-500' },
  'registration-cancelled': { icon: UserMinus, label: 'Registration cancelled', color: 'text-amber-500' },
  'attendance-updated': { icon: ClipboardCheck, label: 'Attendance updated', color: 'text-sky-500' },
  'data-reset': { icon: Database, label: 'Data reset', color: 'text-red-500' },
  'data-imported': { icon: Upload, label: 'Data imported', color: 'text-violet-500' },
};

export function ActivityPage() {
  const { activities } = useApp();
  const [typeFilter, setTypeFilter] = useState<'all' | ActivityType>('all');

  const filtered = useMemo(
    () => (typeFilter === 'all' ? activities : activities.filter((a) => a.type === typeFilter)),
    [activities, typeFilter],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const a of filtered) {
      const day = new Date(a.createdAt).toDateString();
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(a);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div>
      <PageHeader
        title="Activity Center"
        description="A chronological log of everything that happens in your workspace."
        actions={
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className="w-52" aria-label="Filter by activity type">
            <option value="all">All activity</option>
            {(Object.keys(TYPE_META) as ActivityType[]).map((t) => (
              <option key={t} value={t}>{TYPE_META[t].label}</option>
            ))}
          </Select>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Zap className="h-6 w-6" />}
          title="No activity yet"
          description="Actions like creating events or registering participants will appear here."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([day, items]) => (
            <div key={day}>
              <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                {new Date(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </h2>
              <Card>
                <CardContent className="p-0">
                  <ul className="divide-y">
                    {items.map((a) => {
                      const meta = TYPE_META[a.type];
                      const Icon = meta.icon;
                      return (
                        <li key={a.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                          <div className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted', meta.color)}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm leading-snug">{a.message}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <Badge variant="outline" className="text-[10px]">{meta.label}</Badge>
                              <span className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span>
                              {a.entityId && a.entityLabel && (
                                <Link
                                  to={a.type.startsWith('event') ? `/app/events/${a.entityId}` : '/app/registrations'}
                                  className="text-xs font-medium text-primary hover:underline"
                                >
                                  View →
                                </Link>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
