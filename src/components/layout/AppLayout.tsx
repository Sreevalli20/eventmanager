import * as React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ClipboardList,
  BarChart3,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  Search,
  Settings,
  Ticket,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/utils';
import { CATEGORY_LABELS } from '@/lib/analytics';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';
import { APP_VERSION } from '@/types';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/events', label: 'Events', icon: CalendarDays },
  { to: '/app/registrations', label: 'Registrations', icon: Users },
  { to: '/app/attendance', label: 'Attendance', icon: ClipboardList },
  { to: '/app/calendar', label: 'Calendar', icon: Ticket },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/activity', label: 'Activity', icon: Zap },
  { to: '/app/help', label: 'Help', icon: LifeBuoy },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

function GlobalSearch() {
  const { events, participants } = useApp();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState('');
  const navigate = useNavigate();
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQ('');
        setOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  React.useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const openPalette = () => {
    setQ('');
    setOpen(true);
  };

  const query = q.trim().toLowerCase();
  const eventHits = query
    ? events
        .filter(
          (e) =>
            e.title.toLowerCase().includes(query) ||
            e.venue.toLowerCase().includes(query) ||
            CATEGORY_LABELS[e.category].toLowerCase().includes(query),
        )
        .slice(0, 6)
    : events.slice(0, 4);
  const peopleHits = query
    ? participants
        .filter(
          (p) =>
            p.name.toLowerCase().includes(query) ||
            p.email.toLowerCase().includes(query) ||
            (p.organization ?? '').toLowerCase().includes(query),
        )
        .slice(0, 5)
    : [];

  return (
    <>
      <button
        onClick={openPalette}
        className="flex h-9 w-full max-w-xs items-center gap-2 rounded-md border border-input bg-muted/50 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
        aria-label="Open global search"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Search events, people…</span>
        <kbd className="ml-auto hidden rounded border bg-background px-1.5 text-[10px] font-medium sm:inline">
          ⌘K
        </kbd>
      </button>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[90] flex items-start justify-center pt-[12vh]" role="dialog" aria-modal="true" aria-label="Global search">
            <motion.div
              className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border bg-card shadow-pop"
            >
              <div className="flex items-center gap-2 border-b px-4">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search events, venues, categories, people…"
                  className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  aria-label="Search query"
                />
                <button onClick={() => setOpen(false)} className="rounded p-1 text-muted-foreground hover:bg-muted" aria-label="Close search">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-[50vh] overflow-y-auto p-2">
                {eventHits.length > 0 && (
                  <>
                    <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Events</p>
                    {eventHits.map((e) => (
                      <button
                        key={e.id}
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => {
                          setOpen(false);
                          navigate(`/app/events/${e.id}`);
                        }}
                      >
                        <span className="truncate font-medium">{e.title}</span>
                        <Badge variant="secondary" className="shrink-0">{CATEGORY_LABELS[e.category]}</Badge>
                      </button>
                    ))}
                  </>
                )}
                {peopleHits.length > 0 && (
                  <>
                    <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">People</p>
                    {peopleHits.map((p) => (
                      <button
                        key={p.id}
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => {
                          setOpen(false);
                          navigate('/app/registrations');
                        }}
                      >
                        <span className="truncate">{p.name}</span>
                        <span className="truncate text-xs text-muted-foreground">{p.email}</span>
                      </button>
                    ))}
                  </>
                )}
                {query && eventHits.length === 0 && peopleHits.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">No results for “{q}”.</p>
                )}
                {!query && eventHits.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">Start typing to search.</p>
                )}
              </div>
              <div className="border-t px-4 py-2 text-[11px] text-muted-foreground">
                Press <kbd className="rounded border bg-muted px-1">Esc</kbd> to close ·{' '}
                <kbd className="rounded border bg-muted px-1">⌘K</kbd> to toggle
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function ThemeToggle() {
  const { theme, setTheme, resolved } = useTheme();
  const next = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(next)}
      aria-label={`Theme: ${theme} (resolved ${resolved}). Activate to change.`}
      title={`Theme: ${theme}`}
    >
      {resolved === 'dark' ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
      )}
    </Button>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { loading } = useApp();

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )
          }
          onClick={() => setMobileOpen(false)}
        >
          <item.icon className="h-[18px] w-[18px]" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-card/50 backdrop-blur lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold leading-none">EventFlow</p>
            <p className="text-[11px] text-muted-foreground">Smart Event Management</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{nav}</div>
        <div className="border-t p-4 text-[11px] text-muted-foreground">
          <p>Local-first · v{APP_VERSION}</p>
          <p className="mt-1">Data stays in this browser.</p>
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              className="absolute inset-0 bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.2 }}
              className="absolute inset-y-0 left-0 flex w-72 flex-col bg-card shadow-pop"
            >
              <div className="flex h-16 items-center justify-between border-b px-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Zap className="h-4 w-4" />
                  </div>
                  <span className="font-display font-bold">EventFlow</span>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">{nav}</div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <GlobalSearch />
          </div>
          <ThemeToggle />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8" id="main-content">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-sm">Loading your workspace…</p>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}

export function formatActivityTime(iso: string) {
  return formatDateTime(iso);
}
