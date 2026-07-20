import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../src/api/endpoints.js', () => ({
  createTicket: vi.fn(),
  getUsers: vi.fn(),
}));

const { createTicket, getUsers } = await import('../../src/api/endpoints.js');
const { default: CreateTicketPage } = await import('../../src/features/tickets/CreateTicketPage.jsx');
const { renderRoutesWithProviders, createTestStore } = await import(
  '../utils/renderWithProviders.jsx'
);
const { makeTicket } = await import('../utils/fixtures.js');

beforeEach(() => {
  createTicket.mockReset();
  getUsers.mockReset();
  getUsers.mockResolvedValue([]);
});

async function fillValidForm(user) {
  await user.type(screen.getByLabelText(/title/i), 'Login broken');
  await user.type(screen.getByLabelText(/description/i), 'Cannot log in');
  await user.selectOptions(screen.getByLabelText(/priority/i), 'High');
}

describe('CreateTicketPage — stale error clearing (bug-fix regression)', () => {
  it('clears a stale ticket error left over from a previous page on mount', () => {
    const store = createTestStore({
      tickets: {
        items: [],
        current: null,
        loading: false,
        error: { error: { code: 'NOT_FOUND', message: 'Ticket not found: 999' } },
      },
    });

    renderRoutesWithProviders({ '/tickets/new': <CreateTicketPage /> }, { route: '/tickets/new', store });

    expect(screen.queryByText(/ticket not found/i)).not.toBeInTheDocument();
  });
});

describe('CreateTicketPage — successful creation', () => {
  it('navigates to the new ticket detail page after a successful submit', async () => {
    const user = userEvent.setup();
    createTicket.mockResolvedValue(makeTicket({ id: 7, title: 'Login broken' }));

    renderRoutesWithProviders(
      {
        '/tickets/new': <CreateTicketPage />,
        '/tickets/:id': <p>Ticket detail page</p>,
      },
      { route: '/tickets/new' },
    );

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /create/i }));

    await waitFor(() => expect(screen.getByText('Ticket detail page')).toBeInTheDocument());
    expect(createTicket).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Login broken', description: 'Cannot log in', priority: 'High' }),
    );
  });
});

describe('CreateTicketPage — failed creation', () => {
  it('stays on the page and shows the server error when creation fails', async () => {
    const user = userEvent.setup();
    createTicket.mockRejectedValue({
      response: { data: { error: { code: 'VALIDATION_ERROR', message: 'title is required' } } },
    });

    renderRoutesWithProviders({ '/tickets/new': <CreateTicketPage /> }, { route: '/tickets/new' });

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /create/i }));

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('title is required'));
    expect(screen.getByRole('heading', { name: /create ticket/i })).toBeInTheDocument();
  });
});

describe('CreateTicketPage — duplicate-submission regression', () => {
  it('rapid double-click results in only one createTicket call', async () => {
    const user = userEvent.setup();
    let resolveCreate;
    createTicket.mockImplementation(
      () => new Promise((resolve) => { resolveCreate = resolve; }),
    );

    renderRoutesWithProviders(
      {
        '/tickets/new': <CreateTicketPage />,
        '/tickets/:id': <p>Ticket detail page</p>,
      },
      { route: '/tickets/new' },
    );

    await fillValidForm(user);
    const submitButton = screen.getByRole('button', { name: /create/i });
    await user.click(submitButton);
    // The button is now disabled ("Creating…"), so a second click is inert.
    await user.click(submitButton);

    expect(createTicket).toHaveBeenCalledTimes(1);
    resolveCreate(makeTicket({ id: 1 }));
  });

  it('shows "Creating…" on the submit button while the request is in flight', async () => {
    const user = userEvent.setup();
    let resolveCreate;
    createTicket.mockImplementation(
      () => new Promise((resolve) => { resolveCreate = resolve; }),
    );

    renderRoutesWithProviders({ '/tickets/new': <CreateTicketPage /> }, { route: '/tickets/new' });

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /create/i }));

    expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled();
    resolveCreate(makeTicket({ id: 1 }));
  });
});
