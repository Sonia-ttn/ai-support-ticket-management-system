import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../src/api/endpoints.js', () => ({
  getTickets: vi.fn(),
  getUsers: vi.fn(),
}));

const { getTickets, getUsers } = await import('../../src/api/endpoints.js');
const { default: TicketListPage } = await import('../../src/features/tickets/TicketListPage.jsx');
const { renderRoutesWithProviders } = await import('../utils/renderWithProviders.jsx');
const { makeTicket } = await import('../utils/fixtures.js');

beforeEach(() => {
  getTickets.mockReset();
  getUsers.mockReset();
  getUsers.mockResolvedValue([]);
});

describe('TicketListPage — loading and data flow', () => {
  it('fetches tickets on mount and renders them once loaded', async () => {
    getTickets.mockResolvedValue([makeTicket({ id: 1, title: 'Login broken' })]);

    renderRoutesWithProviders({ '/tickets': <TicketListPage /> }, { route: '/tickets' });

    expect(screen.getByText(/loading tickets/i)).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText('Login broken')).toBeInTheDocument());
    expect(getTickets).toHaveBeenCalledWith({ status: undefined, priority: undefined, q: undefined });
  });

  it('shows an error message when the fetch fails', async () => {
    getTickets.mockRejectedValue({ response: { data: { error: { message: 'Server unavailable' } } } });

    renderRoutesWithProviders({ '/tickets': <TicketListPage /> }, { route: '/tickets' });

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Server unavailable'));
  });
});

describe('TicketListPage — filter-driven refetch', () => {
  it('re-fetches tickets when the status filter changes', async () => {
    const user = userEvent.setup();
    getTickets.mockResolvedValue([]);

    renderRoutesWithProviders({ '/tickets': <TicketListPage /> }, { route: '/tickets' });
    await waitFor(() => expect(getTickets).toHaveBeenCalledTimes(1));

    await user.selectOptions(screen.getByLabelText(/status/i), 'Open');

    await waitFor(() => expect(getTickets).toHaveBeenCalledTimes(2));
    expect(getTickets).toHaveBeenLastCalledWith({ status: 'Open', priority: undefined, q: undefined });
  });
});

describe('TicketListPage — navigation', () => {
  it('the "New ticket" link points to /tickets/new', async () => {
    getTickets.mockResolvedValue([]);
    renderRoutesWithProviders({ '/tickets': <TicketListPage /> }, { route: '/tickets' });

    await waitFor(() => expect(getTickets).toHaveBeenCalled());
    expect(screen.getByRole('link', { name: /new ticket/i })).toHaveAttribute('href', '/tickets/new');
  });
});
