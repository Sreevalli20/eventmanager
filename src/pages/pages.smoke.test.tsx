import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { resetDBCache } from '@/storage/db';
import { clearAllData, listEvents } from '@/storage/repo';
import { seedDemoData } from '@/storage/seed';
import { EventsPage } from './Events';
import { EventDetailPage } from './EventDetail';
import { RegistrationsPage } from './Registrations';
import { CalendarPage } from './CalendarPage';
import { AttendancePage } from './Attendance';
import { AnalyticsPage } from './Analytics';
import { ActivityPage } from './Activity';
import { SettingsPage } from './Settings';
import { HelpPage } from './Help';
import { NotFoundPage } from './NotFound';

function wrap(ui: React.ReactElement, route = '/app') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProvider>{ui}</AppProvider>
    </MemoryRouter>,
  );
}

describe('page smoke tests', () => {
  let firstEventId = '';

  beforeEach(async () => {
    resetDBCache();
    await clearAllData();
    await seedDemoData();
    firstEventId = (await listEvents())[0].id;
  });

  it('Events page lists seeded events and search filters them', async () => {
    wrap(<EventsPage />);
    await waitFor(() => expect(screen.getByText('Events').closest('h1')).toBeInTheDocument(), { timeout: 5000 });
    // search narrows to a specific seeded event
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(screen.getByLabelText('Search events'), { target: { value: 'React Summit' } });
    expect(await screen.findByText('React Summit 2026')).toBeInTheDocument();
  });

  it('Event detail page renders event info', async () => {
    wrap(
      <Routes>
        <Route path="/app/events/:id" element={<EventDetailPage />} />
      </Routes>,
      `/app/events/${firstEventId}`,
    );
    await waitFor(() => expect(screen.getByText(/Participants \(/)).toBeInTheDocument(), { timeout: 5000 });
  });

  it('Registrations page renders both tabs', async () => {
    wrap(<RegistrationsPage />);
    await waitFor(() => expect(screen.getByText(/Participants \(/)).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.getByText(/All registrations \(/)).toBeInTheDocument();
  });

  it('Calendar page renders month grid', async () => {
    wrap(<CalendarPage />);
    await waitFor(() => expect(screen.getByRole('heading', { name: /20\d\d/ })).toBeInTheDocument(), { timeout: 5000 });
  });

  it('Attendance page renders roster for default event', async () => {
    wrap(<AttendancePage />);
    await waitFor(() => expect(screen.getByText(/Registered/)).toBeInTheDocument(), { timeout: 5000 });
  });

  it('Analytics page renders summary cards', async () => {
    wrap(<AnalyticsPage />);
    await waitFor(() => expect(screen.getByText('Events created')).toBeInTheDocument(), { timeout: 5000 });
  });

  it('Activity page lists seeded activities', async () => {
    wrap(<ActivityPage />);
    await waitFor(() => expect(screen.getByText('Activity Center')).toBeInTheDocument(), { timeout: 5000 });
    expect(await screen.findAllByText(/demo data|was created/i)).not.toHaveLength(0);
  });

  it('Settings page renders storage info', async () => {
    wrap(<SettingsPage />);
    await waitFor(() => expect(screen.getByText('Data & storage')).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.getAllByText(/IndexedDB/).length).toBeGreaterThan(0);
  });

  it('Help page renders topics', async () => {
    wrap(<HelpPage />);
    await waitFor(() => expect(screen.getByText('Getting started')).toBeInTheDocument(), { timeout: 5000 });
  });

  it('NotFound page renders', async () => {
    wrap(<NotFoundPage />);
    expect(screen.getByText('Page not found')).toBeInTheDocument();
  });
});
