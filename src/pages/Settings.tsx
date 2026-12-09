import * as React from 'react';
import {
  Database,
  Download,
  HardDrive,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { APP_VERSION } from '@/types';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import * as repo from '@/storage/repo';
import { seedDemoData } from '@/storage/seed';
import { exportBackup, restoreBackup } from '@/storage/repo';
import { storageUsage } from '@/storage/db';
import { downloadText, formatBytes } from '@/lib/utils';
import type { DatabaseBackup } from '@/types';

export function SettingsPage() {
  const { pushToast, logActivity, refresh, events, registrations, participants, attendance, activities } = useApp();
  const { theme, setTheme } = useTheme();
  const [dateFormat, setDateFormat] = useLocalStorage<string>('eventflow-date-format', 'medium');
  const [weekStart, setWeekStart] = useLocalStorage<'sun' | 'mon'>('eventflow-week-start', 'sun');
  const [usage, setUsage] = React.useState<number | null>(null);
  const [resetOpen, setResetOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    void storageUsage().then(setUsage);
  }, [events, registrations, participants, attendance]);

  const recordCounts = {
    events: events.length,
    participants: participants.length,
    registrations: registrations.length,
    attendance: attendance.length,
    activities: activities.length,
  };

  const exportJSON = async () => {
    const backup = await exportBackup();
    downloadText(
      `eventflow-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
      'application/json',
    );
    pushToast({ title: 'Backup exported', description: 'Full JSON backup downloaded.', variant: 'success' });
  };

  const handleImportFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      pushToast({ title: 'File too large', description: 'Backup must be under 10 MB.', variant: 'destructive' });
      return;
    }
    try {
      const text = await file.text();
      const data = JSON.parse(text) as DatabaseBackup;
      if (!data || data.version !== 1 || !Array.isArray(data.events)) {
        throw new Error('Unrecognized backup format.');
      }
      setBusy(true);
      await restoreBackup(data);
      await logActivity('data-imported', `Restored backup exported at ${data.exportedAt}`);
      await refresh();
      pushToast({ title: 'Backup restored', description: 'Data imported successfully.', variant: 'success' });
    } catch (err) {
      pushToast({ title: 'Import failed', description: err instanceof Error ? err.message : 'Invalid file', variant: 'destructive' });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const resetDemo = async () => {
    setBusy(true);
    try {
      await seedDemoData();
      await logActivity('data-reset', 'Workspace reset to demo dataset');
      await refresh();
      pushToast({ title: 'Demo data restored', description: 'All data replaced with the demo dataset.', variant: 'success' });
    } finally {
      setBusy(false);
      setResetOpen(false);
    }
  };

  const clearAll = async () => {
    setBusy(true);
    try {
      await repo.clearAllData();
      await repo.setMeta('seeded', 'false');
      await refresh();
      pushToast({ title: 'All data cleared', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const themes: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings" description="Preferences, data management and application info." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>Choose how EventFlow looks on this device.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2" role="radiogroup" aria-label="Theme">
            {themes.map((t) => (
              <Button
                key={t.value}
                variant={theme === t.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTheme(t.value)}
                aria-pressed={theme === t.value}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferences</CardTitle>
          <CardDescription>Stored locally in your browser.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="date-format" className="text-sm font-medium">Date format preference</label>
            <select
              id="date-format"
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value)}
              className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            >
              <option value="medium">Medium (e.g. Dec 9, 2026)</option>
              <option value="short">Short (e.g. 12/9/2026)</option>
              <option value="long">Long (e.g. December 9, 2026)</option>
            </select>
          </div>
          <div>
            <label htmlFor="week-start" className="text-sm font-medium">Calendar week starts on</label>
            <select
              id="week-start"
              value={weekStart}
              onChange={(e) => setWeekStart(e.target.value as 'sun' | 'mon')}
              className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            >
              <option value="sun">Sunday</option>
              <option value="mon">Monday</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data &amp; storage</CardTitle>
          <CardDescription>Your data lives in this browser's IndexedDB — no server involved.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {Object.entries(recordCounts).map(([k, v]) => (
              <div key={k} className="rounded-lg border p-3 text-center">
                <p className="font-display text-xl font-bold">{v}</p>
                <p className="text-[11px] capitalize text-muted-foreground">{k}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <HardDrive className="h-4 w-4" />
            Estimated storage used: <span className="font-medium text-foreground">{usage !== null ? formatBytes(usage) : 'unavailable'}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportJSON}><Download className="h-4 w-4" /> Export full backup (JSON)</Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload className="h-4 w-4" /> Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportFile(f);
              }}
            />
            <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}><RotateCcw className="h-4 w-4" /> Reset demo data</Button>
            <Button variant="outline" size="sm" onClick={clearAll} className="text-destructive"><Database className="h-4 w-4" /> Clear all data</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Resetting demo data replaces <em>all</em> current data with the sample dataset. Export a backup first if you want to keep anything.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">About</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p className="flex items-center gap-2"><Badge variant="secondary">v{APP_VERSION}</Badge> EventFlow — Smart Event Management Platform</p>
          <p>Frontend-only, local-first application. Built with React, TypeScript, Vite, Tailwind CSS and IndexedDB.</p>
          <p className="text-xs">
            <strong>Privacy:</strong> No analytics, no tracking, no accounts. Participant data never leaves this device.
            Client-side validation is a convenience — there is no server-side enforcement in this architecture.
          </p>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemo}
        title="Reset to demo data?"
        description="This permanently replaces ALL current events, participants, registrations and activity with the built-in demo dataset. Export a backup first if needed."
        confirmLabel="Reset to demo data"
        destructive
        loading={busy}
      />
    </div>
  );
}
