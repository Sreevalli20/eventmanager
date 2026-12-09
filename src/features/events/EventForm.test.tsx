import { describe, it, expect, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { EventFormDialog } from './EventForm';
import { resetDBCache } from '@/storage/db';
import { clearAllData, listEvents } from '@/storage/repo';
import { seedDemoData } from '@/storage/seed';

function renderForm(onClose = () => {}) {
  return render(
    <MemoryRouter>
      <AppProvider>
        <EventFormDialog open onClose={onClose} />
      </AppProvider>
    </MemoryRouter>,
  );
}

async function fillRequiredFields() {
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText('Title'));
  await user.type(screen.getByLabelText('Title'), 'Integration Test Event');
  await user.clear(screen.getByLabelText('Venue'));
  await user.type(screen.getByLabelText('Venue'), 'Test Hall');
  fireEvent.change(screen.getByLabelText('Description'), {
    target: { value: 'A long enough description for validation to pass.' },
  });
}

describe('EventFormDialog', () => {
  beforeEach(async () => {
    resetDBCache();
    await clearAllData();
    await seedDemoData();
  });

  it('renders the create form', async () => {
    renderForm();
    expect((await screen.findAllByText('Create event')).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Capacity')).toBeInTheDocument();
  });

  it('shows validation errors for invalid data', async () => {
    const user = userEvent.setup();
    renderForm();
    await screen.findAllByText('Create event');
    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'ab');
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '2020-01-01T10:00' } });
    await user.click(screen.getByRole('button', { name: /create event/i }));
    await waitFor(() => {
      expect(screen.getByText(/at least 3 characters/i)).toBeInTheDocument();
    });
  });

  it('creates an event and persists it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderForm(onClose);
    await screen.findAllByText('Create event');
    const before = (await listEvents()).length;

    await fillRequiredFields();
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => expect(onClose).toHaveBeenCalled(), { timeout: 8000 });
    const after = await listEvents();
    expect(after.length).toBe(before + 1);
    expect(after.find((e) => e.title === 'Integration Test Event')).toBeDefined();
  });
});
