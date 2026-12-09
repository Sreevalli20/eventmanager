import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { APP_VERSION } from '@/types';

const FEATURES = [
  {
    icon: CalendarDays,
    title: 'Events that stay organized',
    body: 'Draft, publish, schedule and archive events with categories, venues, capacity limits and registration deadlines — all validated before saving.',
  },
  {
    icon: Users,
    title: 'Registrations with guardrails',
    body: 'Duplicate prevention, capacity checks, deadline enforcement and CSV import/export keep your participant lists clean and auditable.',
  },
  {
    icon: ClipboardList,
    title: 'Attendance, made simple',
    body: 'Mark participants present or absent individually or in bulk, then review per-event reports with accurate attendance rates.',
  },
  {
    icon: BarChart3,
    title: 'Analytics from real data',
    body: 'Every chart on the dashboard and analytics pages is computed from your actual events, registrations and attendance — nothing is fabricated.',
  },
  {
    icon: Zap,
    title: 'Local-first by design',
    body: 'Your data lives in IndexedDB inside this browser. No account, no cloud, no tracking. Export or reset anytime from Settings.',
  },
  {
    icon: ShieldCheck,
    title: 'Private and portable',
    body: 'Full JSON backup and restore, CSV exports, and printable reports mean your data is never locked in.',
  },
];

const STEPS = [
  { n: '01', title: 'Create your event', body: 'Set dates, venue, capacity and a registration deadline in a guided form.' },
  { n: '02', title: 'Collect registrations', body: 'Share the event, register participants manually or import a CSV list.' },
  { n: '03', title: 'Run the event', body: 'Check in attendees, mark no-shows and keep the schedule on the calendar.' },
  { n: '04', title: 'Review and improve', body: 'Export attendance reports and study trends to plan better events.' },
];

const FAQS = [
  {
    q: 'Do I need an account?',
    a: 'No. EventFlow is local-first: everything is stored in your browser’s IndexedDB. There is no sign-up, no server and no data leaves your device unless you export it.',
  },
  {
    q: 'Is my data safe?',
    a: 'Your data never leaves this browser. You can export a full JSON backup or CSV files at any time, and reset to demo data from Settings.',
  },
  {
    q: 'Can multiple people manage events together?',
    a: 'Not in this version. EventFlow is designed for a single organizer working locally. Multi-user sync and authentication are documented as future work.',
  },
  {
    q: 'What happens if I clear my browser data?',
    a: 'Browser storage may be cleared by the browser or user settings. Use Settings → Export data regularly to keep a backup you can re-import.',
  },
  {
    q: 'Can I use it offline?',
    a: 'The app itself is a static bundle; after the first load it can work offline with cached assets. IndexedDB persistence is handled by the browser.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold">EventFlow</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex" aria-label="Landing navigation">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link to="/app">Open app</Link>
            </Button>
            <Button asChild>
              <Link to="/app">Get started <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto max-w-3xl text-center">
            <Badge variant="info" className="mb-5">v{APP_VERSION} · Local-first event management</Badge>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
              Run every event from{' '}
              <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">one calm workspace</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              EventFlow helps organizers plan events, manage registrations, track attendance and understand
              performance — with real data, zero accounts, and total privacy.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link to="/app">Launch EventFlow <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#features">See how it works</a>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> No sign-up required</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Data stays on your device</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> CSV &amp; JSON export</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> For coordinators, student groups &amp; community organizers</span>
            </div>
          </motion.div>

          {/* Product preview mock */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mx-auto mt-16 max-w-5xl"
          >
            <div className="overflow-hidden rounded-2xl border bg-card shadow-pop">
              <div className="flex items-center gap-1.5 border-b bg-muted/40 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
                <span className="ml-3 rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">app.eventflow.local/app</span>
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-4 sm:p-6">
                {[
                  { label: 'Upcoming events', value: '5', icon: CalendarDays },
                  { label: 'Registrations', value: '214', icon: Users },
                  { label: 'Attendance rate', value: '78%', icon: ClipboardList },
                  { label: 'Capacity used', value: '61%', icon: BarChart3 },
                ].map((s) => (
                  <Card key={s.label} className="border-0 shadow-none">
                    <CardContent className="p-4">
                      <s.icon className="h-4 w-4 text-primary" />
                      <p className="mt-2 font-display text-2xl font-bold">{s.value}</p>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </CardContent>
                  </Card>
                ))}
                <div className="sm:col-span-4 mt-1 grid gap-3 sm:grid-cols-3">
                  {['React Summit 2026', 'UI Design Workshop', 'Founder Fireside'].map((t, i) => (
                    <div key={t} className="flex items-center gap-3 rounded-lg border p-3">
                      <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${['from-sky-500 to-indigo-600', 'from-emerald-500 to-teal-600', 'from-violet-500 to-purple-600'][i]}`} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{t}</p>
                        <p className="text-xs text-muted-foreground">{['Conference', 'Workshop', 'Webinar'][i]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">Illustrative preview — the real app computes every number from your data.</p>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t bg-muted/30 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight">Everything an organizer needs</h2>
            <p className="mt-3 text-muted-foreground">A complete toolkit for the event lifecycle — from first draft to post-event report.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title} className="transition-shadow hover:shadow-pop">
                <CardContent className="p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight">From idea to insight in four steps</h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-xl border bg-card p-6">
                <span aria-hidden="true" className="font-display text-3xl font-extrabold text-accent-foreground/60">{s.n}</span>
                <h3 className="mt-3 font-display text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison-ish strip */}
      <section className="border-t bg-muted/30 py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Card>
            <CardContent className="grid gap-6 p-8 sm:grid-cols-2">
              <div>
                <h3 className="font-display text-lg font-semibold">Spreadsheets &amp; chat threads</h3>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> Manual headcount and capacity math</li>
                  <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> Attendance tracked on paper or scattered forms</li>
                  <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> No unified view across events</li>
                </ul>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-primary dark:text-[hsl(243_80%_75%)]">EventFlow</h3>
                <ul className="mt-4 space-y-2 text-sm">
                  <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Automatic capacity, deadline and duplicate checks</li>
                  <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Digital attendance with bulk updates and reports</li>
                  <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Dashboards and analytics computed from real records</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-display text-3xl font-bold tracking-tight">Frequently asked questions</h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((f) => (
              <details key={f.q} className="group rounded-xl border bg-card p-5 open:shadow-card">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  {f.q}
                  <span className="float-right text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-muted/30 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Sparkles className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight">Ready to organize your next event?</h2>
          <p className="mt-3 text-muted-foreground">Open EventFlow and explore the included demo dataset — or start fresh from Settings.</p>
          <Button size="lg" className="mt-7" asChild>
            <Link to="/app">Open the app <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <span className="font-display font-semibold text-foreground">EventFlow</span>
            <span>· Local-first event management</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/app" className="hover:text-foreground">App</Link>
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
            <span className="flex items-center gap-1"><Download className="h-3.5 w-3.5" /> Your data, exportable anytime</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
