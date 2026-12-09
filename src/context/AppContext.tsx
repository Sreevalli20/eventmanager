import * as React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ActivityItem,
  ActivityType,
  AttendanceRecord,
  EventItem,
  Participant,
  Registration,
} from '@/types';
import { nowISO, uid } from '@/lib/utils';
import * as repo from '@/storage/repo';
import { ensureSeeded } from '@/storage/seed';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'destructive';
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}

interface AppState {
  loading: boolean;
  error: string | null;
  events: EventItem[];
  participants: Participant[];
  registrations: Registration[];
  attendance: AttendanceRecord[];
  activities: ActivityItem[];
  toasts: Toast[];
  refresh: () => Promise<void>;
  logActivity: (type: ActivityType, message: string, entityId?: string, entityLabel?: string) => Promise<void>;
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = React.createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      await ensureSeeded();
      const [e, p, r, a, act] = await Promise.all([
        repo.listEvents(),
        repo.listParticipants(),
        repo.listRegistrations(),
        repo.listAttendance(),
        repo.listActivities(300),
      ]);
      if (!mounted.current) return;
      setEvents(e);
      setParticipants(p);
      setRegistrations(r);
      setAttendance(a);
      setActivities(act);
      setError(null);
    } catch (err) {
      if (mounted.current) setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Synchronizes React state with IndexedDB (external system) on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { ...t, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, t.durationMs ?? 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const logActivity = useCallback(
    async (type: ActivityType, message: string, entityId?: string, entityLabel?: string) => {
      const item: ActivityItem = {
        id: uid('act'),
        type,
        message,
        entityId,
        entityLabel,
        createdAt: nowISO(),
      };
      await repo.putActivity(item);
      setActivities((prev) => [item, ...prev].slice(0, 300));
    },
    [],
  );

  const value = useMemo<AppState>(
    () => ({
      loading,
      error,
      events,
      participants,
      registrations,
      attendance,
      activities,
      toasts,
      refresh,
      logActivity,
      pushToast,
      dismissToast,
    }),
    [
      loading,
      error,
      events,
      participants,
      registrations,
      attendance,
      activities,
      toasts,
      refresh,
      logActivity,
      pushToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = React.useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
