import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { ToastViewport } from '@/components/ui/toast';
import { resetDBCache } from '@/storage/db';
import { clearAllData, listEvents, listRegistrations } from '@/storage/repo';
import { seedDemoData } from '@/storage/seed';
import { EventsPage } from './Events';
import { RegistrationsPage } from './Registrations';

function wrap(ui: React.ReactElement, route = '/app') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProvider>
        {ui}
        <ToastViewport />
      </AppProvider>
    </MemoryRouter>,
  );
}

describe('destructive actions with undo', () => {
  beforeEach(async () => {
    resetDBCache();
    await clearAllData();
    await seedDemoData();
  });

  it('deleting an event removes it and Undo restores it with registrations', async () => {
    const user = userEvent.setup();
    wrap(<EventsPage />);
    await waitFor(() => expect(screen.getByText('Events').closest('h1')).toBeInTheDocument(), { timeout: 5000 });

    // Pick an event that is actually visible on the first page of results.
    const actionButtons = await screen.findAllByRole('button', { name: /^Actions for / });
    const title = actionButtons[0].getAttribute('aria-label')!.replace('Actions for ', '');
    const event = (await listEvents()).find((e) => e.title === title)!;
    const regCountBefore = (await listRegistrations(event.id)).length;

    await user.click(actionButtons[0]);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete event' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: `Actions for ${event.title}` })).not.toBeInTheDocument(), { timeout: 5000 });
    expect(await listRegistrations(event.id)).toHaveLength(0);

    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    await waitFor(async () => {
      expect((await listEvents()).some((e) => e.id === event.id)).toBe(true);
      expect(await listRegistrations(event.id)).toHaveLength(regCountBefore);
    }, { timeout: 5000 });
    expect(await screen.findByRole('button', { name: `Actions for ${event.title}` })).toBeInTheDocument();
  });

  it('cancelling a registration frees the slot and Undo restores the original status', async () => {
    const user = userEvent.setup();
    const before = new Map((await listRegistrations()).map((r) => [r.id, r.status]));

    wrap(<RegistrationsPage />);
    await waitFor(() => expect(screen.getByText(/All registrations \(/)).toBeInTheDocument(), { timeout: 5000 });
    await user.click(screen.getByRole('tab', { name: /All registrations/ }));

    const cancelButtons = await screen.findAllByRole('button', { name: /^Cancel$/ });
    await user.click(cancelButtons[0]);
    await user.click(await screen.findByRole('button', { name: 'Cancel registration' }));

    let cancelledId = '';
    let originalStatus = '';
    await waitFor(async () => {
      for (const r of await listRegistrations()) {
        if (before.get(r.id) !== 'cancelled' && r.status === 'cancelled') {
          cancelledId = r.id;
          originalStatus = before.get(r.id) ?? '';
        }
      }
      expect(cancelledId).not.toBe('');
    }, { timeout: 5000 });

    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    await waitFor(async () => {
      const restored = (await listRegistrations()).find((r) => r.id === cancelledId);
      expect(restored?.status).toBe(originalStatus);
      expect(restored?.cancelledAt).toBeUndefined();
    }, { timeout: 5000 });
  });
});
