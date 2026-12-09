import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastViewport } from '@/components/ui/toast';
import { Skeleton } from '@/components/ui/skeleton';
import { LandingPage } from '@/pages/Landing';

const DashboardPage = lazy(() => import('@/pages/Dashboard').then((m) => ({ default: m.DashboardPage })));
const EventsPage = lazy(() => import('@/pages/Events').then((m) => ({ default: m.EventsPage })));
const EventDetailPage = lazy(() => import('@/pages/EventDetail').then((m) => ({ default: m.EventDetailPage })));
const RegistrationsPage = lazy(() => import('@/pages/Registrations').then((m) => ({ default: m.RegistrationsPage })));
const CalendarPage = lazy(() => import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const AttendancePage = lazy(() => import('@/pages/Attendance').then((m) => ({ default: m.AttendancePage })));
const AnalyticsPage = lazy(() => import('@/pages/Analytics').then((m) => ({ default: m.AnalyticsPage })));
const ActivityPage = lazy(() => import('@/pages/Activity').then((m) => ({ default: m.ActivityPage })));
const SettingsPage = lazy(() => import('@/pages/Settings').then((m) => ({ default: m.SettingsPage })));
const HelpPage = lazy(() => import('@/pages/Help').then((m) => ({ default: m.HelpPage })));
const NotFoundPage = lazy(() => import('@/pages/NotFound').then((m) => ({ default: m.NotFoundPage })));

function PageLoader() {
  return (
    <div className="space-y-4 p-2">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

function Title({ children }: { children: string }) {
  useEffect(() => {
    document.title = `${children} · EventFlow`;
    return () => {
      document.title = 'EventFlow — Smart Event Management Platform';
    };
  }, [children]);
  return null;
}

function T({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Title>{title}</Title>
      {children}
    </>
  );
}

const CHUNK_RELOAD_KEY = 'eventflow-chunk-reload';

export function App() {
  // Vite emits `vite:preloadError` when a lazy chunk fails to load — typically
  // because a newer deployment replaced the hashed assets. Reload once to pick
  // up the fresh index.html; the session flag prevents reload loops.
  useEffect(() => {
    const onPreloadError = () => {
      try {
        if (!window.sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    };
    window.addEventListener('vite:preloadError', onPreloadError);
    return () => window.removeEventListener('vite:preloadError', onPreloadError);
  }, []);

  // Clear the guard once the app has mounted successfully so a *future*
  // deployment can trigger one fresh reload again.
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        /* ignore */
      }
    }, 5000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<T title="Home"><LandingPage /></T>} />
              <Route element={<AppLayout />}>
                <Route path="/app" element={<T title="Dashboard"><DashboardPage /></T>} />
                <Route path="/app/events" element={<T title="Events"><EventsPage /></T>} />
                <Route path="/app/events/:id" element={<T title="Event details"><EventDetailPage /></T>} />
                <Route path="/app/registrations" element={<T title="Registrations"><RegistrationsPage /></T>} />
                <Route path="/app/calendar" element={<T title="Calendar"><CalendarPage /></T>} />
                <Route path="/app/attendance" element={<T title="Attendance"><AttendancePage /></T>} />
                <Route path="/app/analytics" element={<T title="Analytics"><AnalyticsPage /></T>} />
                <Route path="/app/activity" element={<T title="Activity"><ActivityPage /></T>} />
                <Route path="/app/settings" element={<T title="Settings"><SettingsPage /></T>} />
                <Route path="/app/help" element={<T title="Help"><HelpPage /></T>} />
                <Route path="*" element={<T title="Not found"><NotFoundPage /></T>} />
              </Route>
            </Routes>
          </Suspense>
          <ToastViewport />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
