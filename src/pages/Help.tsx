import { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  LifeBuoy,
  Search,
  Users,
  BarChart3,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const SECTIONS = [
  {
    id: 'getting-started',
    title: 'Getting started',
    icon: LifeBuoy,
    content: [
      'EventFlow stores everything in your browser — no account needed. The first launch loads a realistic demo dataset so you can explore immediately.',
      'Use the sidebar to navigate. Press ⌘K (Ctrl+K on Windows) anywhere in the app to open global search.',
      'Your theme preference (light/dark/system) is remembered automatically.',
      'To start fresh, go to Settings → Reset demo data or Clear all data.',
    ],
  },
  {
    id: 'events',
    title: 'Creating and managing events',
    icon: CalendarDays,
    content: [
      'Open Events → New event. Fill in title, description, category, venue, capacity, dates and a registration deadline.',
      'Events start as drafts. Use the row menu (⋯) to publish, duplicate, mark completed or delete.',
      'Validation prevents impossible data: end time must be after start time, deadlines must precede the event, and capacity must be ≥ 1.',
      'Search and filter the list by category and status; results paginate automatically.',
    ],
  },
  {
    id: 'registrations',
    title: 'Managing registrations',
    icon: Users,
    content: [
      'Register participants from an event page (existing or new participant) or import a CSV on the Registrations page.',
      'The system blocks duplicate registrations, registrations after the deadline, and registrations beyond capacity.',
      'Cancel a registration from the Registrations page — this frees the capacity slot.',
      'CSV columns: name,email (required), phone, organization, event (optional exact title).',
    ],
  },
  {
    id: 'attendance',
    title: 'Recording attendance',
    icon: ClipboardList,
    content: [
      'Open Attendance and pick an event. The roster shows every non-cancelled registrant.',
      'Mark each person Present (P), Absent (A) or unmark (↺). Use the bulk controls to apply a status to the filtered list.',
      'The summary cards compute attendance rate as present ÷ marked — unmarked people are excluded.',
      'Export the roster with attendance status to CSV for offline records.',
    ],
  },
  {
    id: 'analytics',
    title: 'Reading analytics',
    icon: BarChart3,
    content: [
      'Dashboard charts update live from your data — there are no sample or hardcoded metrics.',
      'Registration trends bucket by day; category charts count events, not registrations.',
      'Capacity utilization = active registrations ÷ capacity per event.',
      'Use the range filter (7/30/90 days/all) on Analytics to change the trend window.',
    ],
  },
  {
    id: 'export',
    title: 'Exporting and backing up',
    icon: Download,
    content: [
      'Events, registrations, participants and attendance each export to CSV from their pages.',
      'Event pages offer .ics download for calendar apps and a print-friendly report.',
      'Settings → Export full backup produces a JSON snapshot you can re-import later.',
      'Imports are validated — malformed files are rejected with a clear error.',
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    icon: Search,
    content: [
      'Data missing after refresh? IndexedDB persists across reloads, but the browser may clear site data — restore from a JSON backup in Settings.',
      'Charts empty? You need at least one event (and registrations/attendance for the respective charts).',
      'Import skipped rows? Check that emails are valid and unique, and that the "event" column matches an event title exactly.',
      'Something looks wrong? Settings → Reset demo data restores the sample dataset (this replaces everything).',
    ],
  },
];

export function HelpPage() {
  const [open, setOpen] = useState<string | null>('getting-started');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const visible = q
    ? SECTIONS.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.content.some((c) => c.toLowerCase().includes(q)),
      )
    : SECTIONS;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Help & Documentation" description="Guides for every part of EventFlow, written for the features that actually exist." />

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help topics…"
          className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-4 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Search help"
        />
      </div>

      <div className="space-y-3">
        {visible.map((s) => {
          const isOpen = open === s.id;
          return (
            <Card key={s.id} className={cn(isOpen && 'shadow-pop')}>
              <button
                className="flex w-full items-center gap-3 px-5 py-4 text-left"
                onClick={() => setOpen(isOpen ? null : s.id)}
                aria-expanded={isOpen}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <s.icon className="h-[18px] w-[18px]" />
                </div>
                <span className="flex-1 font-display text-base font-semibold">{s.title}</span>
                <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <CardContent className="border-t px-5 pb-5 pt-4">
                  <ul className="space-y-2.5">
                    {s.content.map((c, i) => (
                      <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              )}
            </Card>
          );
        })}
        {visible.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No help topics match “{query}”. Try a different term.
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="mt-8 border-primary/20 bg-primary/5">
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <LifeBuoy className="h-6 w-6 text-primary" />
          <p className="text-sm font-medium">Still stuck?</p>
          <p className="max-w-md text-xs text-muted-foreground">
            EventFlow is local-first, so support is limited to this documentation. If data looks wrong,
            export a backup in Settings before resetting.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/app/settings">Open Settings</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
